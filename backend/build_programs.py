"""
Parse docs/ihsurguuli/*.json into a structured programs.json database
for personalized EESH eligibility filtering & side-by-side program comparison.
"""

import glob
import json
import re
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DOCS_DIR = BASE_DIR.parent / "docs" / "ihsurguuli"

SUBJECT_KEYWORDS = [
    "Математик",
    "Физик",
    "Хими",
    "Биологи",
    "Англи хэл",
    "Орос хэл",
    "Монгол хэл",
    "Нийгэм судлал",
    "Газар зүй",
    "Түүх",
    "Ур чадвар",
]

GROUP_KEYWORDS = {
    "Computer & Math": [
        "програм", "мэдээллийн технологи", "мэдээллийн систем", "компьютер", "хиймэл оюун",
        "өгөгдөл", "кибер", "сүлжээ", "математик", "статистик", "робот",
    ],
    "Architecture & Engineering": [
        "инженер", "архитектур", "механик", "цахилгаан", "эрчим хүч", "барилга",
        "автоматжуулалт", "уул уурхай", "металлурги", "геологи", "газрын тос",
    ],
    "Business & Financial": [
        "санхүү", "нягтлан", "эдийн засаг", "банк", "даатгал", "аудит", "бизнес",
    ],
    "Management": [
        "менежмент", "удирдлага", "хүний нөөц", "төрийн удирдлага", "аялал жуулчлал",
    ],
    "Sales": [
        "маркетинг", "худалдаа", "реклам", "борлуулалт", "олон нийтийн харилцаа",
    ],
    "Arts, Media & Entertainment": [
        "дизайн", "урлаг", "хөгжим", "бүжиг", "жүжиг", "кино", "зураг", "сэтгүүл",
        "медиа", "хувцас", "интерьер", "график", "анимац",
    ],
    "Healthcare Practitioners": [
        "анагаах", "их эмч", "шүд", "нүүр ам", "эм зүй", "уламжлалт анагаах", "нийгмийн эрүүл мэнд",
    ],
    "Healthcare Support": [
        "сувилахуй", "сувилагч", "эм найруулагч", "эх барих", "физиотерапи", "сэргээн засах",
    ],
    "Education": [
        "багш", "боловсрол", "сурган", "сургуулийн өмнөх",
    ],
    "Community & Social Service": [
        "нийгмийн ажил", "сэтгэл судлал", "социологи", "улс төр", "олон улсын харилцаа", "орчуулга", "хэл шинжлэл",
    ],
    "Protective Service": [
        "хууль", "эрх зүй", "цагдаа", "аюулгүй байдал", "батлан хамгаалах", "онцгой байдал",
    ],
    "Science": [
        "биологи", "хими", "физик", "биотехнологи", "газар зүй", "экологи", "байгаль орчин", "хүрээлэн буй",
    ],
    "Farming & Fishing": [
        "хөдөө аж ахуй", "мал", "агро", "газар тариалан", "ой", "зоотехник", "малын эмч",
    ],
    "Transportation": [
        "логистик", "тээвэр", "нисэх", "төмөр зам", "авто зам",
    ],
    "Food Service": [
        "хоол", "хүнс", "зочид буудал", "зочлох",
    ],
}


def infer_career_group(name: str) -> str:
    low = name.lower()
    for group, kws in GROUP_KEYWORDS.items():
        if any(kw in low for kw in kws):
            return group
    return "Other"


def parse_school(fp: Path) -> list[dict]:
    with open(fp, "r", encoding="utf-8") as f:
        doc = json.load(f)

    school = doc.get("school", fp.stem)
    source_url = doc.get("source_url", "")
    lines = [ln.strip() for ln in doc.get("content", "").splitlines() if ln.strip()]

    ownership = "Хувийн" if "Хувийн" in lines[:12] else ("Төрийн өмчит" if any("Төрийн" in l for l in lines[:12]) else "Тодорхойгүй")
    city = "Улаанбаатар" if any("Улаанбаатар" in l for l in lines[:12]) else "Орон нутаг"

    # Find where program list begins
    start_idx = 0
    for i, ln in enumerate(lines):
        if ln == "Хөтөлбөрүүд":
            start_idx = i + 1
            break

    if start_idx == 0:
        return []

    programs = []
    i = start_idx
    n = len(lines)

    def is_subject_or_meta(line: str) -> bool:
        if line in ("/", "+", "—", "Мат", "Физ", "Хим", "Био", "Анг", "Орос", "Монг", "Нийг", "Газ", "Түүх"):
            return True
        if re.fullmatch(r"\d{1,4}", line):
            return True
        if any(line == s for s in SUBJECT_KEYWORDS):
            return True
        if "/" in line and len(line) < 40:
            return True
        return False

    while i < n:
        ln = lines[i]
        # Stop at footer/next UI section
        if ln.startswith("Оноогоо оруулбал") or ln.startswith("Элсэлтийн мэдээлэл") or ln.startswith("Төлбөр ба томъёо"):
            break

        # Skip pure numbers (category counts) or subject tokens
        if is_subject_or_meta(ln) or len(ln) < 4:
            i += 1
            continue

        # Candidate program line: check if followed within next 12 lines by a score (350-800) or subject
        block_lines = []
        j = i + 1
        while j < n and j < i + 16:
            nxt = lines[j]
            if not is_subject_or_meta(nxt) and len(nxt) >= 4 and not nxt.startswith("http"):
                # Likely next program name if we already collected subjects/scores
                if block_lines:
                    break
            block_lines.append(nxt)
            j += 1

        block_text = " ".join(block_lines)
        found_subjects = [s for s in SUBJECT_KEYWORDS if s in block_text]
        scores = [int(x) for x in re.findall(r"\b([3-7]\d{2}|800)\b", block_text)]

        if found_subjects or scores:
            programs.append(
                {
                    "id": f"{fp.stem}_{len(programs) + 1}",
                    "school": school,
                    "ownership": ownership,
                    "city": city,
                    "program_name": ln,
                    "subjects": found_subjects,
                    "min_score": min(scores) if scores else None,
                    "max_threshold": max(scores) if scores else None,
                    "career_group": infer_career_group(ln),
                    "source_url": source_url,
                }
            )
            i = j
        else:
            i += 1

    return programs


def main():
    all_programs = []
    for fp in sorted(DOCS_DIR.glob("*.json")):
        progs = parse_school(fp)
        all_programs.extend(progs)

    out_path = BASE_DIR / "programs.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(all_programs, f, ensure_ascii=False, indent=2)

    schools = sorted({p["school"] for p in all_programs})
    print(f"Extracted {len(all_programs)} programs across {len(schools)} schools -> {out_path}")
    for s in schools:
        cnt = sum(1 for p in all_programs if p["school"] == s)
        print(f"  {s}: {cnt} programs")


if __name__ == "__main__":
    main()
