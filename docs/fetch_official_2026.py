"""
Fetch official 2026-2027 university admission PDFs and web pages into docs/official/.
"""

import io
import json
from datetime import datetime, timezone
from pathlib import Path

import requests
from bs4 import BeautifulSoup
from pypdf import PdfReader

OFFICIAL_DIR = Path(__file__).resolve().parent / "official"
OFFICIAL_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
}

TARGETS = [
    {
        "filename": "num_juram_2026_2027.json",
        "school": "МУИС",
        "title": "МУИС 2026–2027 Бакалаврын намрын элсэлтийн журам (PDF)",
        "url": "https://www.num.edu.mn/wp-content/uploads/2026/04/NUM2121-2026-2027-Бакалаврын-намрын-элсэлтийн-журам.pdf",
        "type": "official_pdf",
    },
    {
        "filename": "num_elselt_page12.json",
        "school": "МУИС",
        "title": "МУИС Элсэлтийн мэдээлэл (page_id=12)",
        "url": "https://elselt.num.edu.mn/?page_id=12",
        "type": "official_web",
    },
    {
        "filename": "num_elselt_page20.json",
        "school": "МУИС",
        "title": "МУИС Элсэлтийн хөтөлбөр, босго оноо (page_id=20)",
        "url": "https://elselt.num.edu.mn/?page_id=20",
        "type": "official_web",
    },
    {
        "filename": "elselt_edu_main.json",
        "school": "БҮТ / Нийтлэг элсэлт",
        "title": "Элсэлтийн нэгдсэн систем (elselt.edu.mn)",
        "url": "https://elselt.edu.mn",
        "type": "official_web",
    },
    {
        "filename": "elselt_edu_page3.json",
        "school": "БҮТ / Нийтлэг элсэлт",
        "title": "Элсэлтийн журам, заавар (elselt.edu.mn/page/3)",
        "url": "https://elselt.edu.mn/page/3",
        "type": "official_web",
    },
    {
        "filename": "ufe_juram_2026_pdf.json",
        "school": "СЭЗИС",
        "title": "СЭЗИС Элсэлтийн журам (PDF)",
        "url": "https://admission.ufe.edu.mn/docs/elseltiin-juram.pdf",
        "type": "official_pdf",
    },
    {
        "filename": "ufe_news_178.json",
        "school": "СЭЗИС",
        "title": "СЭЗИС Элсэлтийн мэдээ (newsDetail/178)",
        "url": "https://admission.ufe.edu.mn/mn/newsDetail/178",
        "type": "official_web",
    },
    {
        "filename": "mandakh_juram.json",
        "school": "Мандах",
        "title": "Мандах Их Сургууль Элсэлтийн журам",
        "url": "https://mandakh.edu.mn/elseltiin-juram",
        "type": "official_web",
    },
]


def extract_pdf(content: bytes) -> str:
    reader = PdfReader(io.BytesIO(content))
    pages = []
    for p in reader.pages:
        t = p.extract_text() or ""
        if t.strip():
            pages.append(t.strip())
    return "\n\n".join(pages)


def extract_html(html: str) -> str:
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "noscript", "nav", "footer"]):
        tag.decompose()
    lines = [ln.strip() for ln in soup.get_text("\n").splitlines() if ln.strip()]
    return "\n".join(lines)


def main():
    now = datetime.now(timezone.utc).isoformat()
    for t in TARGETS:
        try:
            resp = requests.get(t["url"], headers=HEADERS, timeout=20, verify=True)
            resp.raise_for_status()
            if t["type"] == "official_pdf" or t["url"].lower().endswith(".pdf"):
                text = extract_pdf(resp.content)
            else:
                text = extract_html(resp.text)

            if len(text) < 100:
                print(f"SKIP (too short {len(text)} chars): {t['filename']}")
                continue

            out = {
                "school": t["school"],
                "title": t["title"],
                "source_url": t["url"],
                "source_type": t["type"],
                "year": 2026,
                "fetched_at": now,
                "content": text,
            }
            with open(OFFICIAL_DIR / t["filename"], "w", encoding="utf-8") as f:
                json.dump(out, f, ensure_ascii=False, indent=2)
            print(f"OK ({len(text)} chars): {t['filename']}")
        except Exception as e:
            print(f"ERR {t['filename']}: {e}")


if __name__ == "__main__":
    main()
