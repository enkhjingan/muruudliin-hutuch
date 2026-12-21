"""
FastAPI Backend for Team 6: Мөрөөдлийн Хөтөч (Dream Guide AI)
Endpoints:
  - GET  /health    : Health check (and Render wake-up)
  - GET  /questions : 48 RIASEC questions in Mongolian
  - POST /predict   : Predict Top-3 career groups from 48 answers or RIASEC scores
  - POST /chat      : Hybrid RAG + Gemini chatbot with official university citations
"""

import json
import os
import re
from pathlib import Path
from typing import Dict, List, Optional

import joblib
import numpy as np
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

app = FastAPI(title="Мөрөөдлийн Хөтөч API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Load Questions ---
with open(BASE_DIR / "questions.json", "r", encoding="utf-8") as f:
    QUESTIONS_DATA = json.load(f)
QUESTIONS_BY_ID = {q["id"]: q for q in QUESTIONS_DATA["questions"]}

# --- Load ML Model ---
MODEL_DIR = BASE_DIR.parent / "ml" / "models"
ML_MODEL = joblib.load(MODEL_DIR / "best_model.joblib")
ML_META = joblib.load(MODEL_DIR / "meta.joblib")

CAREER_GROUP_MN = {
    "Architecture & Engineering": "Архитектур ба Инженерчлэл",
    "Arts, Media & Entertainment": "Урлаг, Дизайн ба Медиа",
    "Business & Financial": "Бизнес ба Санхүү",
    "Community & Social Service": "Нийгмийн ажил ба Үйлчилгээ",
    "Computer & Math": "IT, Програм хангамж ба Математик",
    "Construction": "Барилга ба Бүтээн байгуулалт",
    "Education": "Боловсрол ба Багшлах урлаг",
    "Farming & Fishing": "Хөдөө аж ахуй ба Байгаль орчин",
    "Food Service": "Зочлох үйлчилгээ ба Хоол үйлдвэрлэл",
    "Healthcare Practitioners": "Анагаах ухаан ба Эмч мэргэжил",
    "Healthcare Support": "Эрүүл мэндийн туслах үйлчилгээ",
    "Installation & Repair": "Техник, Тоног төхөөрөмжийн засвар",
    "Management": "Удирдлага ба Менежмент",
    "Office & Admin": "Албан хэрэг ба Захиргаа",
    "Other": "Бусад салбар",
    "Personal Care": "Гоо сайхан ба Хувь хүний үйлчилгээ",
    "Production": "Үйлдвэрлэл ба Технологи",
    "Protective Service": "Хууль сахиулах ба Аюулгүй байдал",
    "Sales": "Борлуулалт ба Маркетинг",
    "Science": "Шинжлэх ухаан ба Судалгаа",
    "Transportation": "Тээвэр ба Логистик",
}

# --- Load Programs Database (660 programs across 13+ schools) ---
PROGRAMS: List[dict] = []
programs_path = BASE_DIR / "programs.json"
if programs_path.exists():
    with open(programs_path, "r", encoding="utf-8") as f:
        PROGRAMS = json.load(f)

SUBMISSIONS_PATH = BASE_DIR / "submissions.json"
LEARNED_PATH = BASE_DIR / "learned_knowledge.json"

# --- Load RAG Index (if ingested) ---
RAG_EMBEDDINGS: Optional[np.ndarray] = None
RAG_EMBED_MODEL: str = "gemini-embedding-001"
RAG_CHUNKS: List[dict] = []

index_path = BASE_DIR / "rag_index.npz"
chunks_path = BASE_DIR / "rag_chunks.json"
if index_path.exists() and chunks_path.exists():
    npz = np.load(index_path, allow_pickle=False)
    RAG_EMBEDDINGS = npz["embeddings"]
    if "model" in npz:
        RAG_EMBED_MODEL = str(npz["model"][0])
    with open(chunks_path, "r", encoding="utf-8") as f:
        RAG_CHUNKS = json.load(f)


def get_genai_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY тохируулаагүй байна.")
    return genai.Client(api_key=api_key)


class PredictRequest(BaseModel):
    answers: Optional[Dict[int, int]] = Field(
        default=None, description="48 асуултын хариулт {1: 4, 2: 5, ...} (1-5 оноо)"
    )
    riasec_5: Optional[Dict[str, float]] = Field(
        default=None, description="R, I, A, S, E, C дундаж оноо (1.0-5.0)"
    )


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    riasec_scores: Optional[Dict[str, float]] = None
    top_careers: Optional[List[str]] = None
    history: Optional[List[ChatMessage]] = None
    top_k: int = 5
    use_live_search: bool = True


@app.get("/health")
def health():
    return {
        "status": "ok",
        "ml_model": ML_META.get("best_model", "Random Forest"),
        "rag_chunks": len(RAG_CHUNKS),
        "programs_count": len(PROGRAMS),
    }


@app.get("/questions")
def get_questions():
    return QUESTIONS_DATA


@app.post("/predict")
def predict(req: PredictRequest):
    dims = ["R", "I", "A", "S", "E", "C"]
    if req.answers:
        scores_5 = {}
        for d in dims:
            vals = [
                req.answers[qid]
                for qid, q in QUESTIONS_BY_ID.items()
                if q["dimension"] == d and qid in req.answers
            ]
            if not vals:
                raise HTTPException(status_code=400, detail=f"{d} төрлийн хариулт дутуу байна.")
            scores_5[d] = round(sum(vals) / len(vals), 3)
    elif req.riasec_5:
        scores_5 = {d: float(req.riasec_5[d]) for d in dims}
    else:
        raise HTTPException(status_code=400, detail="answers эсвэл riasec_5 өгөгдөл шаардлагатай.")

    # Scale 1-5 -> 1-7 to match O*NET training data
    scores_7 = {d: round(1.0 + (scores_5[d] - 1.0) * 1.5, 3) for d in dims}
    x = np.array([[scores_7[d] for d in dims]], dtype=np.float64)

    probs = ML_MODEL.predict_proba(x)[0]
    classes = ML_MODEL.classes_
    top_idx = np.argsort(probs)[::-1][:5]

    top_predictions = [
        {
            "career_group": str(classes[i]),
            "career_group_mn": CAREER_GROUP_MN.get(str(classes[i]), str(classes[i])),
            "probability": round(float(probs[i]) * 100, 1),
        }
        for i in top_idx
    ]

    sorted_dims = sorted(dims, key=lambda d: scores_5[d], reverse=True)
    top2_dims = sorted_dims[:2]
    dim_info = QUESTIONS_DATA["dimensions"]
    archetype = f"{dim_info[top2_dims[0]]['mn']} – {dim_info[top2_dims[1]]['mn']} ({''.join(top2_dims)})"

    return {
        "archetype": archetype,
        "holland_code": "".join(sorted_dims[:3]),
        "riasec_5": scores_5,
        "riasec_7": scores_7,
        "top_careers": top_predictions[:3],
        "all_top_5": top_predictions,
    }


def hybrid_retrieve(query: str, top_k: int = 5) -> List[dict]:
    if RAG_EMBEDDINGS is None or not RAG_CHUNKS:
        raise HTTPException(
            status_code=503,
            detail="RAG мэдлэгийн сан бэлэн биш байна. Эхлээд python ingest.py ажиллуулна уу.",
        )

    client = get_genai_client()
    emb_resp = client.models.embed_content(model=RAG_EMBED_MODEL, contents=[query])
    q_vec = np.array(emb_resp.embeddings[0].values, dtype=np.float32)
    q_norm = np.linalg.norm(q_vec)
    if q_norm > 0:
        q_vec = q_vec / q_norm

    sem_scores = RAG_EMBEDDINGS @ q_vec

    # Keyword boost for exact school/program names or codes
    tokens = [t for t in re.findall(r"[а-яА-ЯөүёӨҮЁa-zA-Z0-9]{2,}", query.lower())]
    kw_scores = np.zeros(len(RAG_CHUNKS), dtype=np.float32)
    if tokens:
        for i, ch in enumerate(RAG_CHUNKS):
            hay = (ch["school"] + " " + ch["title"] + " " + ch["text"]).lower()
            hits = sum(1 for t in tokens if t in hay)
            kw_scores[i] = hits / len(tokens)

    # Strongly prefer official university docs (num.edu.mn, must.edu.mn, mnums.edu.mn, ufe.edu.mn)
    official_boost = np.array(
        [0.15 if "official" in c.get("source_type", "") else 0.0 for c in RAG_CHUNKS],
        dtype=np.float32,
    )
    final_scores = 0.80 * sem_scores + 0.20 * kw_scores + official_boost
    top_indices = np.argsort(final_scores)[::-1][:top_k]

    results = []
    for idx in top_indices:
        ch = dict(RAG_CHUNKS[int(idx)])
        ch["score"] = round(float(final_scores[int(idx)]), 4)
        results.append(ch)
    # Ensure official sources appear first in context & citation order
    results.sort(key=lambda c: (0 if "official" in c.get("source_type", "") else 1, -c["score"]))
    return results


def find_relevant_programs(query: str, limit: int = 12) -> str:
    q = query.lower()
    # Expand common abbreviations/synonyms
    school_aliases = {
        "шутис": "ШУТИС", "must": "ШУТИС",
        "муис": "МУИС", "num": "МУИС",
        "ашуүис": "АШУҮИС", "mnums": "АШУҮИС",
        "сэзис": "СЭЗИС", "ufe": "СЭЗИС",
        "мубис": "МУБИС", "msue": "МУБИС",
        "хааис": "ХААИС", "muls": "ХААИС",
        "суис": "СУИС", "этүгэн": "Этүгэн",
        "мандах": "Мандах", "отис": "ОТИС",
        "мгтис": "МГТИС", "сити": "Сити",
        "их засаг": "Их Засаг",
    }
    matched_schools = {v for k, v in school_aliases.items() if k in q}

    tokens = set(re.findall(r"[а-яА-ЯөүёӨҮЁa-zA-Z0-9]{2,}", q))
    if "it" in tokens or "ит" in tokens:
        tokens.update(["програм", "программ", "мэдээлэл", "компьютер", "кибер", "сүлжээ", "өгөгдөл", "систем"])
    if "анагаах" in tokens or "эмч" in tokens:
        tokens.update(["анагаах", "эм", "сувилахуй", "шүд"])

    scored = []
    for p in PROGRAMS:
        if matched_schools and p["school"] not in matched_schools:
            continue
        text = f"{p['school']} {p['program_name']} {p.get('career_group_mn', '')} {' '.join(p.get('subjects') or [])}".lower()
        score = sum(2 if t in p["program_name"].lower() else 1 for t in tokens if t in text)
        if matched_schools:
            score += 2
        if score > 0:
            scored.append((score, p))

    scored.sort(key=lambda x: (-x[0], -(x[1].get("min_score") or 0)))
    seen = set()
    lines = []
    for _, p in scored:
        key = (p["school"], p["program_name"])
        if key in seen:
            continue
        seen.add(key)
        subs = ", ".join(p.get("subjects") or [])
        lines.append(f"- {p['school']} | {p['program_name']} | Босго оноо: {p.get('min_score') or 'Шалгах'} | ЭЕШ: {subs}")
        if len(lines) >= limit:
            break
    return "\n".join(lines)


@app.post("/chat")
def chat(req: ChatRequest):
    retrieved = hybrid_retrieve(req.message, top_k=req.top_k)
    programs_ctx = find_relevant_programs(req.message, limit=12)

    context_blocks = []
    seen_sources = {}
    for idx, ch in enumerate(retrieved, 1):
        context_blocks.append(
            f"[Эх сурвалж {idx}] Сургууль: {ch['school']} | Гарчиг: {ch['title']} | URL: {ch['source_url']}\n{ch['text']}"
        )
        key = ch["source_url"] or ch["title"]
        if key not in seen_sources:
            seen_sources[key] = {
                "school": ch["school"],
                "title": ch["title"],
                "source_url": ch["source_url"],
                "source_type": ch.get("source_type", ""),
            }

    profile_str = ""
    if req.riasec_scores or req.top_careers:
        profile_str = (
            f"\nХэрэглэгчийн сорилын профайл:\n"
            f"- RIASEC оноо: {req.riasec_scores}\n"
            f"- ML-ээр таамагласан тохирох чиглэлүүд: {req.top_careers}\n"
        )

    system_prompt = (
        "Чи бол Монголын сурагч, оюутнуудад мэргэжил болон их сургуулийн хөтөлбөр сонгоход "
        "тусалдаг 'Мөрөөдлийн Хөтөч' AI зөвлөх юм.\n"
        "ДҮРЭМ:\n"
        "1. Доор өгөгдсөн Мэдлэгийн сангийн баримтууд, 654 хөтөлбөрийн мэдээллийн сан, хэрэглэгчийн профайл болон Google Search-ийн үр дүнд тулгуурлан Монгол хэлээр ойлгомжтой, найрсаг хариул.\n"
        "2. Босго оноо, хөтөлбөрийн нэр, ЭЕШ-ын хичээлийг эхлээд доорх 'Хөтөлбөрийн сангийн тохирох бичлэгүүд' болон албан ёсны баримтаас авч тодорхой жагсааж өг.\n"
        "3. Хэрэв доорх баримт ба хөтөлбөрийн санд байхгүй бол Google Search (must.edu.mn, num.edu.mn, elselt.edu.mn г.м.)-ээр шалгаад хариул; огт олдоогүй тохиолдолд л 'Албан ёсны сайтаас шалгаарай' гэж хэл.\n"
        "4. ХЭЗЭЭ Ч Markdown тэмдэгт (#, ###, *, **) бүү ашигла! Жагсаалт бичих бол энгийн '• ' эсвэл '1.' ашигла.\n"
        "5. Хариултын төгсгөлд 'Ашигласан эх сурвалж:' гэж дахин жагсаах шаардлагагүй (UI автоматаар эх сурвалжийн линк харуулна).\n"
    )

    # Check previously self-learned knowledge
    learned_blocks = []
    if LEARNED_PATH.exists():
        try:
            with open(LEARNED_PATH, "r", encoding="utf-8") as f:
                learned_items = json.load(f)
            q_tokens = set(re.findall(r"[а-яА-ЯөүёӨҮЁa-zA-Z0-9]{3,}", req.message.lower()))
            for item in learned_items[-30:]:
                item_tokens = set(re.findall(r"[а-яА-ЯөүёӨҮЁa-zA-Z0-9]{3,}", item.get("question", "").lower()))
                if q_tokens and len(q_tokens & item_tokens) >= 2:
                    learned_blocks.append(f"[Өмнө сурсан мэдлэг] {item.get('answer', '')[:600]}")
        except Exception:
            pass

    learned_str = "\n".join(learned_blocks[:2])
    user_prompt = (
        f"{profile_str}\n"
        + (f"Хөтөлбөрийн сангийн тохирох бичлэгүүд (654 хөтөлбөрөөс):\n{programs_ctx}\n\n" if programs_ctx else "")
        + "Мэдлэгийн сангийн холбогдох хэсгүүд:\n" + "\n\n".join(context_blocks) + "\n"
        + (f"\n{learned_str}\n" if learned_str else "")
        + f"\nХэрэглэгчийн асуулт: {req.message}"
    )

    client = get_genai_client()
    live_sources = []
    resp = None

    if req.use_live_search:
        try:
            resp = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=[system_prompt, user_prompt],
                config=types.GenerateContentConfig(
                    tools=[types.Tool(google_search=types.GoogleSearch())]
                ),
            )
            gm = resp.candidates[0].grounding_metadata if resp.candidates else None
            g_chunks = getattr(gm, "grounding_chunks", None) or []
            for gc in g_chunks[:3]:
                web = getattr(gc, "web", None)
                if web and getattr(web, "uri", None):
                    live_sources.append({
                        "school": f"Live: {getattr(web, 'title', 'Web')[:28]}",
                        "title": getattr(web, "title", "Live Google Search"),
                        "source_url": web.uri,
                        "source_type": "live_web",
                    })
        except Exception:
            resp = None

    if resp is None:
        resp = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=[system_prompt, user_prompt],
        )

    all_sources = list(seen_sources.values())
    for ls in live_sources:
        if ls["source_url"] not in seen_sources:
            all_sources.append(ls)

    # Self-learn: save new live-grounded answer for future reuse
    if live_sources and resp.text:
        try:
            existing = []
            if LEARNED_PATH.exists():
                with open(LEARNED_PATH, "r", encoding="utf-8") as f:
                    existing = json.load(f)
            existing.append({
                "question": req.message,
                "answer": resp.text,
                "sources": live_sources,
            })
            with open(LEARNED_PATH, "w", encoding="utf-8") as f:
                json.dump(existing[-100:], f, ensure_ascii=False, indent=2)
        except Exception:
            pass

    return {
        "answer": resp.text,
        "sources": all_sources,
    }


# --- 1. Program Filtering & EESH Eligibility ---
class ProgramFilterRequest(BaseModel):
    career_groups: Optional[List[str]] = None
    eesh_scores: Optional[Dict[str, int]] = None
    ownership: Optional[str] = "Бүгд"
    city: Optional[str] = "Бүгд"
    search: Optional[str] = ""
    limit: int = 18
    offset: int = 0


@app.post("/programs/filter")
def filter_programs(req: ProgramFilterRequest):
    results = []
    target_groups = set(req.career_groups or [])
    user_eesh = {k: v for k, v in (req.eesh_scores or {}).items() if v is not None and v > 0}
    q_search = (req.search or "").strip().lower()

    for p in PROGRAMS:
        if req.ownership and req.ownership != "Бүгд" and p["ownership"] != req.ownership:
            continue
        if req.city and req.city != "Бүгд" and p["city"] != req.city:
            continue
        if q_search and q_search not in p["program_name"].lower() and q_search not in p["school"].lower():
            continue

        group_match = p["career_group"] in target_groups if target_groups else True
        # Check EESH eligibility if user entered scores
        eligible = None
        missing_subjects = []
        if user_eesh:
            req_subs = p.get("subjects") or []
            min_sc = p.get("min_score") or 400
            matched_subs = [s for s in req_subs if s in user_eesh]
            if req_subs:
                best_user_score = max([user_eesh[s] for s in matched_subs], default=0)
                if matched_subs and best_user_score >= min_sc:
                    eligible = True
                else:
                    eligible = False
                    if not matched_subs:
                        missing_subjects = req_subs[:2]
            else:
                eligible = max(user_eesh.values()) >= min_sc

        rank_score = (2 if group_match else 0) + (2 if eligible is True else (0 if eligible is None else -1))
        results.append({
            **p,
            "career_group_mn": CAREER_GROUP_MN.get(p["career_group"], p["career_group"]),
            "group_match": group_match,
            "eligible": eligible,
            "missing_subjects": missing_subjects,
            "_rank": rank_score,
        })

    results.sort(key=lambda x: (-x["_rank"], x.get("min_score") or 999, x["school"]))
    # When browsing all without search/score filter, diversify schools so users see МУИС, ШУТИС, СЭЗИС, АШУҮИС, etc.
    if not q_search and not user_eesh and not target_groups:
        diversified = []
        by_school: Dict[str, List[dict]] = {}
        for r in results:
            by_school.setdefault(r["school"], []).append(r)
        idx = 0
        total_len = len(results)
        while len(diversified) < total_len:
            added = False
            for sc in sorted(by_school.keys()):
                if idx < len(by_school[sc]):
                    diversified.append(by_school[sc][idx])
                    added = True
            if not added:
                break
            idx += 1
        results = diversified

    for r in results:
        r.pop("_rank", None)
    total_count = len(results)
    start = max(0, req.offset)
    end = start + max(1, req.limit)
    return {"total": total_count, "programs": results[start:end]}


@app.get("/programs/grouped")
def get_grouped_programs(career_group: str, limit: int = 12):
    """Group programs in a career_group by program name, listing all universities that teach each."""
    grouped: Dict[str, dict] = {}
    for p in PROGRAMS:
        if p["career_group"] != career_group:
            continue
        raw_name = p["program_name"].strip()
        # Normalize minor spelling variations like Программ -> Програм
        norm_key = raw_name.lower().replace("программ", "програм")
        if norm_key not in grouped:
            grouped[norm_key] = {
                "program_name": raw_name.replace("Программ", "Програм").replace("программ", "програм"),
                "schools": [],
                "_seen_schools": set(),
            }
        if p["school"] not in grouped[norm_key]["_seen_schools"]:
            grouped[norm_key]["_seen_schools"].add(p["school"])
            grouped[norm_key]["schools"].append(
                {
                    "school": p["school"],
                    "min_score": p.get("min_score"),
                    "subjects": p.get("subjects", []),
                    "ownership": p.get("ownership"),
                }
            )

    items = list(grouped.values())
    for it in items:
        it.pop("_seen_schools", None)
        it["schools"].sort(key=lambda s: s["school"])
    items.sort(key=lambda x: (-len(x["schools"]), x["program_name"]))
    return {"career_group": career_group, "total_programs": len(items), "items": items[:limit]}


# --- 2. AI Career Roadmap ---
class RoadmapRequest(BaseModel):
    career_group_mn: str
    program_name: Optional[str] = None
    school: Optional[str] = None
    riasec_scores: Optional[Dict[str, float]] = None


@app.post("/roadmap")
def generate_roadmap(req: RoadmapRequest):
    client = get_genai_client()
    target_desc = f"{req.school} — {req.program_name}" if req.program_name and req.school else req.career_group_mn
    prompt = (
        f"Чи бол Монголын сурагч, оюутнуудад карьер төлөвлөж өгдөг зөвлөх.\n"
        f"Хэрэглэгчийн сонирхсон чиглэл/хөтөлбөр: {target_desc}\n"
        f"RIASEC оноо: {req.riasec_scores}\n\n"
        f"Яг 4 алхамтай (1. Одоо / ЭЕШ бэлтгэл, 2. Их сургуулийн 1-2 курс, 3. Дадлага ба Төсөл 3-4 курс, 4. Төгсөөд ажиллах мэргэжил) "
        f"Монгол хэлээр маш товч, практик замын зураг зохио. "
        f"ЗӨВХӨН доорх JSON форматаар буцаа, өөр илүү тайлбар ба ```json тэмдэглэгээ бүү бич:\n"
        f'[{{"step": "1. Одоо (ЭЕШ ба Суурь)", "title": "...", "items": ["...", "..."]}}, '
        f'{{"step": "2. Их сургууль (1–2 курс)", "title": "...", "items": ["...", "..."]}}, '
        f'{{"step": "3. Дадлага ба Төсөл (3–4 курс)", "title": "...", "items": ["...", "..."]}}, '
        f'{{"step": "4. Карьер ба Ажлын байр", "title": "...", "items": ["...", "..."]}}]'
    )
    resp = client.models.generate_content(model="gemini-3.5-flash-lite", contents=[prompt])
    raw = (resp.text or "").strip()
    raw = re.sub(r"^```json\s*|\s*```$", "", raw, flags=re.MULTILINE).strip()
    try:
        steps = json.loads(raw)
    except Exception:
        steps = [
            {"step": "1. Одоо", "title": "ЭЕШ ба Суурь бэлтгэл", "items": [raw[:300]]}
        ]
    return {"target": target_desc, "steps": steps}


# --- 3. Submissions & Live Stats (Supabase optional + local JSON persistence) ---
class SubmissionRequest(BaseModel):
    riasec_5: Dict[str, float]
    holland_code: str
    predicted_group: str
    actual_major_or_interest: Optional[str] = None
    is_adult_18_plus: bool = True


@app.post("/submissions")
def save_submission(req: SubmissionRequest):
    if not req.is_adult_18_plus:
        raise HTTPException(status_code=400, detail="Зөвхөн 18+ насны оролцогчийн хариултыг нэр хаяггүй хадгална.")
    entry = {
        "riasec_5": req.riasec_5,
        "holland_code": req.holland_code,
        "predicted_group": req.predicted_group,
        "actual_major_or_interest": req.actual_major_or_interest,
    }
    existing = []
    if SUBMISSIONS_PATH.exists():
        with open(SUBMISSIONS_PATH, "r", encoding="utf-8") as f:
            existing = json.load(f)
    existing.append(entry)
    with open(SUBMISSIONS_PATH, "w", encoding="utf-8") as f:
        json.dump(existing, f, ensure_ascii=False, indent=2)
    return {"status": "saved", "total_submissions": len(existing)}


@app.get("/stats")
def get_stats():
    existing = []
    if SUBMISSIONS_PATH.exists():
        with open(SUBMISSIONS_PATH, "r", encoding="utf-8") as f:
            existing = json.load(f)
    counts: Dict[str, int] = {}
    for item in existing:
        g = item.get("predicted_group", "Other")
        counts[g] = counts.get(g, 0) + 1
    return {
        "total_submissions": len(existing),
        "programs_count": len(PROGRAMS),
        "schools_count": len({p["school"] for p in PROGRAMS}),
        "top_groups": sorted(counts.items(), key=lambda x: -x[1])[:5],
    }

