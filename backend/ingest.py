"""
RAG Knowledge Base Ingestion Script.
Reads all JSON documents from ../docs/ihsurguuli/ and ../docs/official/,
chunks them into ~350-450 word segments with metadata, embeds them using
Google Gemini Embedding API, and saves a lightweight numpy index for Render.
"""

import json
import glob
import os
import time
from pathlib import Path
import numpy as np
from dotenv import load_dotenv
from google import genai

BASE_DIR = Path(__file__).resolve().parent
DOCS_DIR = BASE_DIR.parent / "docs"
load_dotenv(BASE_DIR / ".env")

EMBED_MODEL_CANDIDATES = ["gemini-embedding-001", "text-embedding-004"]


def chunk_text(text: str, max_words: int = 350, overlap_words: int = 50) -> list[str]:
    """Split text into overlapping chunks by paragraph/word count."""
    paragraphs = [p.strip() for p in text.split("\n") if p.strip()]
    chunks: list[str] = []
    current_words: list[str] = []

    for para in paragraphs:
        words = para.split()
        if len(current_words) + len(words) > max_words and current_words:
            chunks.append(" ".join(current_words))
            current_words = current_words[-overlap_words:] if overlap_words > 0 else []
        current_words.extend(words)
        while len(current_words) >= max_words:
            chunks.append(" ".join(current_words[:max_words]))
            current_words = current_words[max_words - overlap_words :]

    if current_words:
        chunks.append(" ".join(current_words))

    return [c for c in chunks if len(c.split()) >= 15]


def load_documents() -> list[dict]:
    """Load and chunk all JSON documents from docs/official and docs/ihsurguuli."""
    files = sorted(glob.glob(str(DOCS_DIR / "official" / "*.json"))) + sorted(
        glob.glob(str(DOCS_DIR / "ihsurguuli" / "*.json"))
    )
    all_chunks: list[dict] = []

    for fp in files:
        with open(fp, "r", encoding="utf-8") as f:
            doc = json.load(f)

        school = doc.get("school", "Unknown")
        title = doc.get("title", Path(fp).stem)
        source_url = doc.get("source_url", "")
        source_type = doc.get("source_type", "document")
        year = doc.get("year", 2026)
        content = doc.get("content", "")

        for idx, text_chunk in enumerate(chunk_text(content)):
            all_chunks.append(
                {
                    "id": f"{Path(fp).stem}_{idx}",
                    "school": school,
                    "title": title,
                    "source_url": source_url,
                    "source_type": source_type,
                    "year": year,
                    "text": f"[{school} — {title}]\n{text_chunk}",
                }
            )
    return all_chunks


def embed_batch(client: genai.Client, texts: list[str], model_name: str, max_retries: int = 4) -> list[list[float]]:
    """Embed a batch of texts using Gemini Embedding API with 429 rate-limit retry."""
    for attempt in range(max_retries):
        try:
            resp = client.models.embed_content(model=model_name, contents=texts)
            return [e.values for e in resp.embeddings]
        except Exception as e:
            if "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
                wait_sec = 60
                print(f"Rate limit (429) hit. Waiting {wait_sec}s before retry ({attempt + 1}/{max_retries})...")
                time.sleep(wait_sec)
            else:
                raise
    raise RuntimeError("Exceeded max retries for Gemini Embedding API.")


def main() -> None:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is missing in backend/.env")

    client = genai.Client(api_key=api_key)
    chunks = load_documents()
    print(f"Loaded {len(chunks)} chunks from {DOCS_DIR}")

    # Pick working embedding model
    chosen_model = None
    for candidate in EMBED_MODEL_CANDIDATES:
        try:
            _ = embed_batch(client, ["test"], candidate)
            chosen_model = candidate
            break
        except Exception as e:
            print(f"Model {candidate} unavailable: {e}")

    if not chosen_model:
        raise RuntimeError("No Gemini embedding model available.")
    print(f"Using embedding model: {chosen_model}")

    vectors: list[list[float]] = []
    batch_size = 15
    for i in range(0, len(chunks), batch_size):
        batch_texts = [c["text"] for c in chunks[i : i + batch_size]]
        vecs = embed_batch(client, batch_texts, chosen_model)
        vectors.extend(vecs)
        done = min(i + batch_size, len(chunks))
        print(f"Embedded {done}/{len(chunks)}")
        if done < len(chunks):
            time.sleep(15)

    mat = np.array(vectors, dtype=np.float32)
    norms = np.linalg.norm(mat, axis=1, keepdims=True)
    norms[norms == 0] = 1.0
    mat = mat / norms

    np.savez_compressed(BASE_DIR / "rag_index.npz", embeddings=mat, model=np.array([chosen_model]))
    with open(BASE_DIR / "rag_chunks.json", "w", encoding="utf-8") as f:
        json.dump(chunks, f, ensure_ascii=False, indent=2)

    print(f"Saved rag_index.npz ({mat.shape}) and rag_chunks.json ({len(chunks)} chunks)")


if __name__ == "__main__":
    main()
