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


@app.get("/health")
def health():
    return {
        "status": "ok",
        "ml_model": ML_META.get("best_model", "Random Forest"),
        "rag_chunks": len(RAG_CHUNKS),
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


@app.post("/chat")
def chat(req: ChatRequest):
    retrieved = hybrid_retrieve(req.message, top_k=req.top_k)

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
        "1. ЗӨВХӨН доор өгөгдсөн эх сурвалжууд болон хэрэглэгчийн профайлд тулгуурлан Монгол хэлээр "
        "ойлгомжтой, найрсаг хариул.\n"
        "2. Мэдээлэл авахдаа ЭХЛЭЭД албан ёсны их сургуулийн сайт/PDF (official_web, official_pdf)-ийг "
        "үндэслэж хариул. Зөвхөн албан ёсны баримтад байхгүй нарийвчилсан хөтөлбөр, босго оноог "
        "ihsurguuli.com эх сурвалжаас нөхөж ав.\n"
        "3. Тоо баримт, босго оноо, ЭЕШ-ын хичээлийг зохиож бүү хэл — эх сурвалжид байхгүй бол "
        "'Одоогийн мэдлэгийн санд энэ тодорхой мэдээлэл алга байна, албан ёсны сайтаас шалгаарай' гэж үнэнчээр хэл.\n"
        "4. ХЭЗЭЭ Ч Markdown тэмдэгт (#, ###, *, **) бүү ашигла! Жагсаалт бичих бол энгийн '• ' эсвэл '1.' ашигла.\n"
        "5. Хариултын төгсгөлд 'Ашигласан эх сурвалж:' гэж дахин жагсаах шаардлагагүй (UI автоматаар эх сурвалжийн линк харуулна).\n"
    )

    user_prompt = (
        f"{profile_str}\n"
        f"Мэдлэгийн сангийн холбогдох хэсгүүд:\n" + "\n\n".join(context_blocks) + "\n\n"
        f"Хэрэглэгчийн асуулт: {req.message}"
    )

    client = get_genai_client()
    resp = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=[system_prompt, user_prompt],
    )

    return {
        "answer": resp.text,
        "sources": list(seen_sources.values()),
    }
