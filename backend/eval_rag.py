"""
Evaluate RAG chatbot on 20 Mongolian test questions.
Measures answer generation and source citation coverage.
"""

import json
import time
from pathlib import Path
from main import ChatRequest, chat

TEST_QUESTIONS = [
    {"id": 1, "q": "МУИС-д элсэхэд тооцоолсон оноог хэрхэн боддог вэ?", "expected_school": "МУИС"},
    {"id": 2, "q": "МУИС-ийн Компьютерийн ухаан хөтөлбөрт ямар ЭЕШ өгөх вэ?", "expected_school": "МУИС"},
    {"id": 3, "q": "ШУТИС-д элсэх ерөнхий босго оноо хэд вэ?", "expected_school": "ШУТИС"},
    {"id": 4, "q": "ШУТИС-ийн Мэдээллийн технологи, програм хангамжийн чиглэлүүд юу вэ?", "expected_school": "ШУТИС"},
    {"id": 5, "q": "АШУҮИС-д элсэхэд ямар шалгалтууд шаардлагатай вэ?", "expected_school": "АШУҮИС"},
    {"id": 6, "q": "АШУҮИС-ийн тэтгэлэгт хэрхэн хамрагдах вэ?", "expected_school": "АШУҮИС"},
    {"id": 7, "q": "СЭЗИС-ийн бакалаврын элсэлтийн англи хэлний шаардлага юу вэ?", "expected_school": "СЭЗИС"},
    {"id": 8, "q": "СЭЗИС ямар санхүү, бизнесийн хөтөлбөрүүдтэй вэ?", "expected_school": "СЭЗИС"},
    {"id": 9, "q": "МУБИС-д багш мэргэжлээр элсэхэд ямар босго оноо байдаг вэ?", "expected_school": "МУБИС"},
    {"id": 10, "q": "ХААИС-ийн гол хөтөлбөрүүд юу вэ?", "expected_school": "ХААИС"},
    {"id": 11, "q": "СУИС-д урлаг, дизайны чиглэлээр элсэхэд ур чадварын шалгалт өгдөг үү?", "expected_school": "СУИС"},
    {"id": 12, "q": "МГТИС (GMIT) ямар инженерийн хөтөлбөрүүдтэй вэ?", "expected_school": "МГТИС"},
    {"id": 13, "q": "Мандах их сургуулийн нягтлан бодох бүртгэлийн хөтөлбөрийн мэдээлэл?", "expected_school": "Мандах"},
    {"id": 14, "q": "Этүгэн их сургууль ямар мэргэжлүүдээр элсэлт авдаг вэ?", "expected_school": "Этүгэн"},
    {"id": 15, "q": "СИТИ их сургуулийн дизайн, урлагийн хөтөлбөрүүд юу вэ?", "expected_school": "СИТИ"},
    {"id": 16, "q": "Их Засаг ОУИС хууль эрх зүйн чиглэлээр ямар элсэлт авдаг вэ?", "expected_school": "Их Засаг"},
    {"id": 17, "q": "Орон нутгийн салбар сургуульд элсэх босго оноо хэд байдаг вэ?", "expected_school": "МУИС"},
    {"id": 18, "q": "Миний RIASEC I (Судлаач) ба C (Цэгцтэй) өндөр бол аль сургуулийн ямар хөтөлбөр тохирох вэ?", "expected_school": ""},
    {"id": 19, "q": "Бизнес, санхүү сонирхдог сурагч ямар их сургуулиудаас сонгож болох вэ?", "expected_school": "СЭЗИС"},
    {"id": 20, "q": "Эмч, эрүүл мэндийн чиглэлээр сурах бол аль сургуульд ямар хичээлээр ЭЕШ өгөх вэ?", "expected_school": "АШУҮИС"},
]


def main():
    results = []
    source_hits = 0
    for item in TEST_QUESTIONS:
        for attempt in range(3):
            try:
                res = chat(ChatRequest(message=item["q"], top_k=5))
                break
            except Exception as e:
                if "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
                    print(f"[{item['id']}/20] Rate limit hit, waiting 45s...")
                    time.sleep(45)
                else:
                    raise
        time.sleep(4)
        sources = res["sources"]
        matched = (
            any(item["expected_school"].lower() in s["school"].lower() for s in sources)
            if item["expected_school"]
            else len(sources) > 0
        )
        if matched:
            source_hits += 1
        results.append(
            {
                "id": item["id"],
                "question": item["q"],
                "expected_school": item["expected_school"],
                "source_matched": matched,
                "sources": [s["school"] for s in sources],
                "answer_preview": res["answer"][:200],
            }
        )
        print(f"[{item['id']}/20] match={matched} | {item['q'][:50]}...")

    out_path = Path(__file__).resolve().parent / "eval_results.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    print(f"\nSource Retrieval Accuracy: {source_hits}/20 ({source_hits * 5}%)")


if __name__ == "__main__":
    main()
