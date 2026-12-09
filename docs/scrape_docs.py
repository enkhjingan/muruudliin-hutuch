"""Scrape university admission info from ihsurguuli.com and official university PDFs/pages.

Saves cleaned JSON documents (with metadata + text) into:
  - docs/ihsurguuli/<slug>.json
  - docs/official/<name>.json
  - docs/sources_manifest.json
"""

from __future__ import annotations

import io
import json
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

import requests
from bs4 import BeautifulSoup
from pypdf import PdfReader

DOCS_DIR = Path(__file__).resolve().parent
IHSURGUULI_DIR = DOCS_DIR / "ihsurguuli"
OFFICIAL_DIR = DOCS_DIR / "official"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
}

OFFICIAL_SOURCES = [
    {
        "filename": "num_elselt_flow_2026.json",
        "school": "МУИС",
        "title": "МУИС — Элсэлтийн үйл явцын урсгал диаграмм (NUM-EOMS-PFC-003)",
        "url": "https://www.num.edu.mn/wp-content/uploads/2026/11/"
        + quote("Элсэлтийн-үйл-явцын-урсгал-диаграмм-NUM-EOMS-PFC-003.pdf"),
        "type": "official_pdf",
        "year": "2026",
    },
    {
        "filename": "must_program_committee_2026.json",
        "school": "ШУТИС",
        "title": "ШУТИС — Хөтөлбөрийн ерөнхий хорооны 2026-05-28-ны хурлын тэмдэглэл",
        "url": "https://must.edu.mn/media/uploads/2026/11/16/820260528_-web.pdf",
        "type": "official_pdf",
        "year": "2026",
    },
    {
        "filename": "must_admission_page.json",
        "school": "ШУТИС",
        "title": "ШУТИС — Элсэлтийн мэдээллийн хуудас",
        "url": "https://must.edu.mn/mn/page/958",
        "type": "official_web",
        "year": "2026",
    },
    {
        "filename": "mnums_admission.json",
        "school": "АШУҮИС",
        "title": "АШУҮИС — Admission & Exam Requirements",
        "url": "https://gedu.mnums.edu.mn/en/admission",
        "type": "official_web",
        "year": "2026",
    },
    {
        "filename": "mnums_faq.json",
        "school": "АШУҮИС",
        "title": "АШУҮИС — Admission FAQ (2026-2027)",
        "url": "https://mnums.edu.mn/en/faq",
        "type": "official_web",
        "year": "2026",
    },
    {
        "filename": "mnums_scholarship.json",
        "school": "АШУҮИС",
        "title": "АШУҮИС — Scholarship & Admission Info",
        "url": "https://mnums.edu.mn/en/how-to-apply-for-scholarship/",
        "type": "official_web",
        "year": "2026",
    },
    {
        "filename": "ufe_admission_news.json",
        "school": "СЭЗИС",
        "title": "СЭЗИС — Элсэлтийн албан ёсны мэдээлэл (2026-2027)",
        "url": "https://admission.ufe.edu.mn/en/news",
        "type": "official_web",
        "year": "2026",
    },
]


def clean_html_text(html: str, strip_ihsurguuli_chrome: bool = False) -> tuple[str, str]:
    """Extract readable text and page title from HTML."""
    soup = BeautifulSoup(html, "lxml")
    title = soup.title.get_text(strip=True) if soup.title else ""

    for tag in soup(["script", "style", "noscript", "svg", "nav", "footer"]):
        tag.decompose()

    main = soup.find("main") or soup.body or soup
    lines = [line.strip() for line in main.get_text("\n").splitlines() if line.strip()]

    if strip_ihsurguuli_chrome:
        noise = {
            "Үндсэн хэсэг рүү алгасах",
            "Сургуулиа хадгалах",
            "Оноо оруулах",
            "Оноогоор шүүх",
            "Нэмэх",
        }
        lines = [ln for ln in lines if ln not in noise]

    return title, "\n".join(lines)


def get_ihsurguuli_urls() -> list[str]:
    """Read /surguuli/* URLs from ihsurguuli.com sitemap.xml."""
    resp = requests.get("https://www.ihsurguuli.com/sitemap.xml", headers=HEADERS, timeout=20)
    resp.raise_for_status()
    soup = BeautifulSoup(resp.text, "xml")
    urls = sorted(
        {
            loc.get_text(strip=True)
            for loc in soup.find_all("loc")
            if "/surguuli/" in loc.get_text(strip=True)
        }
    )
    return urls


def scrape_ihsurguuli(manifest: list[dict]) -> None:
    IHSURGUULI_DIR.mkdir(parents=True, exist_ok=True)
    urls = get_ihsurguuli_urls()
    print(f"Found {len(urls)} university pages on ihsurguuli.com")

    for url in urls:
        slug = url.rstrip("/").split("/")[-1]
        try:
            resp = requests.get(url, headers=HEADERS, timeout=20)
            resp.raise_for_status()
            title, text = clean_html_text(resp.text, strip_ihsurguuli_chrome=True)
            school_name = title.split("|")[0].strip() if "|" in title else slug.upper()

            record = {
                "school": school_name,
                "slug": slug,
                "title": title or school_name,
                "source_url": url,
                "source_type": "ihsurguuli_aggregator",
                "year": "2026",
                "fetched_at": datetime.now(timezone.utc).isoformat(),
                "content": text,
            }
            out_path = IHSURGUULI_DIR / f"{slug}.json"
            out_path.write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")

            manifest.append(
                {
                    "file": f"ihsurguuli/{slug}.json",
                    "school": school_name,
                    "title": record["title"],
                    "source_url": url,
                    "source_type": record["source_type"],
                    "chars": len(text),
                }
            )
            print(f"  [OK] {slug}: {len(text)} chars")
        except Exception as exc:
            print(f"  [ERR] {url}: {exc}")
        time.sleep(0.3)


def scrape_official(manifest: list[dict]) -> None:
    OFFICIAL_DIR.mkdir(parents=True, exist_ok=True)
    print(f"Fetching {len(OFFICIAL_SOURCES)} official university sources...")

    for src in OFFICIAL_SOURCES:
        try:
            resp = requests.get(src["url"], headers=HEADERS, timeout=25)
            resp.raise_for_status()

            if src["type"] == "official_pdf":
                reader = PdfReader(io.BytesIO(resp.content))
                pages = [(p.extract_text() or "").strip() for p in reader.pages]
                text = "\n\n".join(p for p in pages if p)
            else:
                _, text = clean_html_text(resp.text)

            record = {
                "school": src["school"],
                "title": src["title"],
                "source_url": src["url"],
                "source_type": src["type"],
                "year": src["year"],
                "fetched_at": datetime.now(timezone.utc).isoformat(),
                "content": text,
            }
            out_path = OFFICIAL_DIR / src["filename"]
            out_path.write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")

            manifest.append(
                {
                    "file": f"official/{src['filename']}",
                    "school": src["school"],
                    "title": src["title"],
                    "source_url": src["url"],
                    "source_type": src["type"],
                    "chars": len(text),
                }
            )
            print(f"  [OK] {src['filename']}: {len(text)} chars")
        except Exception as exc:
            print(f"  [ERR] {src['filename']}: {exc}")
        time.sleep(0.3)


def main() -> None:
    manifest: list[dict] = []
    scrape_ihsurguuli(manifest)
    scrape_official(manifest)

    manifest_path = DOCS_DIR / "sources_manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nDone! Saved {len(manifest)} documents. Manifest: {manifest_path}")


if __name__ == "__main__":
    main()
