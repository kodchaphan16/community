"""
สร้างไฟล์ CSV พร้อมเทรนสำหรับเปิดใน Spyder (ml/data/thakeoy_sales_features_for_spyder.csv)
จาก ml/data/thakeoy_sales_365d.csv

ฟีเจอร์ที่สร้าง (คำนวณแยกตาม product_id และเรียงตามเวลา ป้องกัน data leakage):
- day_of_week (0=จันทร์ ... 6=อาทิตย์), is_weekend, day_of_month, month, is_payday_period
- lag_1, lag_7, lag_14
- rolling_mean_7, rolling_mean_14, rolling_std_7 (ใช้ shift(1) เพื่อไม่เอาค่าวันปัจจุบันมาคำนวณ)
- split: 'train' (70% แรกตามเวลา) / 'test' (30% หลังตามเวลา)
"""

from pathlib import Path
import pandas as pd

TRAIN_RATIO = 0.70


def main():
    root = Path(__file__).resolve().parent.parent
    src = root / "ml" / "data" / "thakeoy_sales_365d.csv"
    dst = root / "ml" / "data" / "thakeoy_sales_features_for_spyder.csv"

    df = pd.read_csv(src)
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values(["product_id", "date"]).reset_index(drop=True)

    # Time features
    df["day_of_week"] = df["date"].dt.dayofweek
    df["is_weekend"] = (df["day_of_week"] >= 5).astype(int)
    df["day_of_month"] = df["date"].dt.day
    df["month"] = df["date"].dt.month
    df["is_payday_period"] = ((df["day_of_month"] >= 28) | (df["day_of_month"] <= 4)).astype(int)

    # Lag & rolling features per product (shift(1) เพื่อไม่ให้ข้อมูลวันปัจจุบันรั่ว)
    grp = df.groupby("product_id")["quantity_sold"]
    df["lag_1"] = grp.shift(1)
    df["lag_7"] = grp.shift(7)
    df["lag_14"] = grp.shift(14)
    df["rolling_mean_7"] = grp.transform(lambda s: s.shift(1).rolling(7).mean()).round(2)
    df["rolling_mean_14"] = grp.transform(lambda s: s.shift(1).rolling(14).mean()).round(2)
    df["rolling_std_7"] = grp.transform(lambda s: s.shift(1).rolling(7).std()).round(2)

    # ตัดแถวช่วงต้นที่มี NaN ออก เพื่อให้เข้าโมเดล LinearRegression / XGBoost ได้ทันที
    df = df.dropna().reset_index(drop=True)

    # แบ่ง Train 70% / Test 30% เรียงตามวันที่ (ห้ามสุ่มสลับ)
    unique_dates = sorted(df["date"].unique())
    split_idx = int(len(unique_dates) * TRAIN_RATIO)
    cutoff_date = unique_dates[split_idx - 1]
    df["split"] = df["date"].apply(lambda d: "train" if d <= cutoff_date else "test")

    df["date"] = df["date"].dt.strftime("%Y-%m-%d")

    cols = [
        "date",
        "product_id",
        "product_name",
        "unit_price",
        "unit_cost",
        "day_of_week",
        "is_weekend",
        "day_of_month",
        "month",
        "is_payday_period",
        "lag_1",
        "lag_7",
        "lag_14",
        "rolling_mean_7",
        "rolling_mean_14",
        "rolling_std_7",
        "quantity_sold",
        "split",
    ]
    df = df[cols]
    df.to_csv(dst, index=False, encoding="utf-8-sig")

    n_train = (df["split"] == "train").sum()
    n_test = (df["split"] == "test").sum()
    print(f"Saved: {dst}")
    print(f"Total rows: {len(df)} | train: {n_train} ({n_train/len(df)*100:.1f}%) | test: {n_test} ({n_test/len(df)*100:.1f}%)")
    print(f"Train dates: {df[df['split']=='train']['date'].min()} -> {df[df['split']=='train']['date'].max()}")
    print(f"Test  dates: {df[df['split']=='test']['date'].min()} -> {df[df['split']=='test']['date'].max()}")


if __name__ == "__main__":
    main()
