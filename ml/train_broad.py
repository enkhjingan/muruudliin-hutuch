"""
Train and evaluate 5 ML models on 6 broad O*NET career domains with Feature Engineering.
Outputs:
  - ml/models/broad_model_comparison.csv
  - ml/models/broad_best_model.joblib
  - ml/figures/05_broad_model_comparison.png
"""

from pathlib import Path
import joblib
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.ensemble import ExtraTreesClassifier, GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, StandardScaler

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "Dataset" / "clean_riasec.csv"
MODELS_DIR = BASE_DIR / "models"
FIGURES_DIR = BASE_DIR / "figures"

FEATS = ["Realistic", "Investigative", "Artistic", "Social", "Enterprising", "Conventional"]

BROAD_MAP = {
    "Computer & Math": "IT, Инженер ба Шинжлэх ухаан",
    "Architecture & Engineering": "IT, Инженер ба Шинжлэх ухаан",
    "Science": "IT, Инженер ба Шинжлэх ухаан",
    "Business & Financial": "Бизнес, Санхүү ба Удирдлага",
    "Management": "Бизнес, Санхүү ба Удирдлага",
    "Sales": "Бизнес, Санхүү ба Удирдлага",
    "Office & Admin": "Бизнес, Санхүү ба Удирдлага",
    "Healthcare Practitioners": "Анагаах ба Эрүүл мэнд",
    "Healthcare Support": "Анагаах ба Эрүүл мэнд",
    "Arts, Media & Entertainment": "Урлаг, Дизайн ба Медиа",
    "Education": "Боловсрол ба Нийгэм",
    "Community & Social Service": "Боловсрол ба Нийгэм",
    "Protective Service": "Боловсрол ба Нийгэм",
    "Personal Care": "Боловсрол ба Нийгэм",
    "Food Service": "Боловсрол ба Нийгэм",
    "Construction": "Үйлдвэрлэл, ХАА ба Техник",
    "Installation & Repair": "Үйлдвэрлэл, ХАА ба Техник",
    "Production": "Үйлдвэрлэл, ХАА ба Техник",
    "Transportation": "Үйлдвэрлэл, ХАА ба Техник",
    "Farming & Fishing": "Үйлдвэрлэл, ХАА ба Техник",
    "Other": "Үйлдвэрлэл, ХАА ба Техник",
}


def add_features(X):
    X = np.asarray(X, dtype=np.float64)
    row_mean = X.mean(axis=1, keepdims=True)
    row_std = X.std(axis=1, keepdims=True) + 1e-6
    sorted_x = np.sort(X, axis=1)
    top1_top2_gap = sorted_x[:, -1:] - sorted_x[:, -2:-1]
    z_scores = (X - row_mean) / row_std
    tech = ((X[:, 0] + X[:, 1]) / 2.0)[:, None]
    biz = ((X[:, 4] + X[:, 5]) / 2.0)[:, None]
    cre = ((X[:, 1] + X[:, 2]) / 2.0)[:, None]
    soc = ((X[:, 2] + X[:, 3]) / 2.0)[:, None]
    return np.hstack([X, z_scores, row_mean, row_std, top1_top2_gap, tech, biz, cre, soc])


def main():
    df = pd.read_csv(DATA_PATH)
    X = df[FEATS].values
    y_broad = df["career_group"].map(BROAD_MAP).values

    X_tr, X_te, y_tr, y_te = train_test_split(
        X, y_broad, test_size=0.2, random_state=42, stratify=y_broad
    )

    models = {
        "Extra Trees (+ FE)": Pipeline([
            ("fe", FunctionTransformer(add_features)),
            ("clf", ExtraTreesClassifier(n_estimators=400, max_depth=16, min_samples_leaf=2, class_weight="balanced", random_state=42)),
        ]),
        "Random Forest (+ FE)": Pipeline([
            ("fe", FunctionTransformer(add_features)),
            ("clf", RandomForestClassifier(n_estimators=400, max_depth=14, min_samples_leaf=2, class_weight="balanced_subsample", random_state=42)),
        ]),
        "Gradient Boosting (+ FE)": Pipeline([
            ("fe", FunctionTransformer(add_features)),
            ("clf", GradientBoostingClassifier(n_estimators=150, learning_rate=0.05, max_depth=3, random_state=42)),
        ]),
        "Logistic Regression (+ FE)": Pipeline([
            ("fe", FunctionTransformer(add_features)),
            ("sc", StandardScaler()),
            ("clf", LogisticRegression(max_iter=2000, C=2.0, random_state=42)),
        ]),
        "MLP (Neural Net + FE)": Pipeline([
            ("fe", FunctionTransformer(add_features)),
            ("sc", StandardScaler()),
            ("clf", MLPClassifier(hidden_layer_sizes=(64, 32), alpha=0.5, max_iter=800, early_stopping=True, random_state=42)),
        ]),
    }

    rows = []
    best_name, best_acc, best_pipe = None, -1.0, None
    for name, pipe in models.items():
        pipe.fit(X_tr, y_tr)
        pred = pipe.predict(X_te)
        acc = round(float(accuracy_score(y_te, pred)), 3)
        f1_m = round(float(f1_score(y_te, pred, average="macro", zero_division=0)), 3)
        f1_w = round(float(f1_score(y_te, pred, average="weighted", zero_division=0)), 3)
        rows.append({"Загвар": name, "Accuracy": acc, "F1 (weighted)": f1_w, "F1 (macro)": f1_m})
        if acc > best_acc:
            best_name, best_acc, best_pipe = name, acc, pipe

    res_df = pd.DataFrame(rows)
    res_df.to_csv(MODELS_DIR / "broad_model_comparison.csv", index=False)
    joblib.dump(best_pipe, MODELS_DIR / "broad_best_model.joblib")

    fig, ax = plt.subplots(figsize=(8, 4.4))
    y_pos = np.arange(len(res_df))
    ax.barh(y_pos - 0.18, res_df["Accuracy"] * 100, height=0.34, label="Accuracy (%)", color="#4767DB")
    ax.barh(y_pos + 0.18, res_df["F1 (weighted)"] * 100, height=0.34, label="F1-weighted (%)", color="#A3B1E4")
    ax.set_yticks(y_pos)
    ax.set_yticklabels(res_df["Загвар"])
    ax.invert_yaxis()
    ax.set_xlim(0, 100)
    ax.set_xlabel("Үзүүлэлт (%)")
    ax.set_title("6 том чиглэл дээрх ML загваруудын харьцуулалт (O*NET 923 мөр)")
    ax.legend(loc="lower right")
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "05_broad_model_comparison.png", dpi=160)
    print(res_df.to_string(index=False))
    print("Saved best model:", best_name, best_acc)


if __name__ == "__main__":
    main()
