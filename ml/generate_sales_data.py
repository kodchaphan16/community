"""
สร้างข้อมูลยอดขายรายวันย้อนหลัง 365 วัน สำหรับกลุ่มวิสาหกิจชุมชนแปรรูปอาหารตำบลท่าเคย (organization_id = 11)
อ้างอิงสินค้า ราคา และต้นทุนจริงทั้ง 7 รายการจาก db_bi.sql

ผลลัพธ์ที่ได้:
1. ml/data/thakeoy_sales_365d.csv  -> สำหรับนำไปเทรนโมเดลใน Spyder / Python (365 วัน x 7 สินค้า = 2,555 แถว)
2. DB/03_simulated_sales_thakeoy_365d.sql -> สำหรับ Import เข้า MySQL (db_bi_local)
   โดยติดป้าย customer_name = 'SIMULATED' เพื่อแยกจากออเดอร์จริงและลบออกได้ง่าย
"""

from datetime import date, timedelta
from pathlib import Path
import numpy as np
import pandas as pd

RANDOM_SEED = 42
ORG_ID = 11
USER_ID = 7  # thakeoy
DAYS = 365

# สินค้าจริงทั้ง 7 ตัวของกลุ่มท่าเคย (จาก db_bi.sql)
PRODUCTS = [
    {"id": 39, "name": "น้ำพริกเผากุ้ง",       "price": 120.00, "cost": 79.13,  "unit": "ขวด",   "base_qty": 9.0,  "weekend_boost": 1.45, "phase": 0.2},
    {"id": 40, "name": "กะปิสวรรค์",          "price": 35.00,  "cost": 25.41,  "unit": "กระปุก", "base_qty": 22.0, "weekend_boost": 1.55, "phase": 0.5},
    {"id": 41, "name": "น้ำพริกเผาทะเลเดือด",  "price": 80.00,  "cost": 56.67,  "unit": "ขวด",   "base_qty": 11.0, "weekend_boost": 1.40, "phase": 1.0},
    {"id": 42, "name": "กะปิท่าเคย",          "price": 200.00, "cost": 144.00, "unit": "กระปุก", "base_qty": 5.5,  "weekend_boost": 1.35, "phase": 1.5},
    {"id": 43, "name": "ซอสกะปิลดโซเดียม",    "price": 150.00, "cost": 73.50,  "unit": "ขวด",   "base_qty": 7.5,  "weekend_boost": 1.30, "phase": 2.1},
    {"id": 44, "name": "ซอสกะปิปรุงรส",       "price": 120.00, "cost": 63.50,  "unit": "ขวด",   "base_qty": 10.0, "weekend_boost": 1.42, "phase": 2.6},
    {"id": 45, "name": "กะปิเคยหวาน",         "price": 80.00,  "cost": 53.67,  "unit": "ชิ้น",   "base_qty": 12.5, "weekend_boost": 1.50, "phase": 3.1},
]

PAYMENT_METHODS = ["เงินสด", "โอนเงิน"]
PAYMENT_WEIGHTS = [0.62, 0.38]
CHANNELS = ["หน้าร้าน", "ออนไลน์"]
CHANNEL_WEIGHTS = [0.72, 0.28]


def generate_daily_sales(end_date: date) -> pd.DataFrame:
    rng = np.random.default_rng(RANDOM_SEED)
    start_date = end_date - timedelta(days=DAYS - 1)
    dates = [start_date + timedelta(days=i) for i in range(DAYS)]

    rows = []
    for p in PRODUCTS:
        prev_effect = 0.0
        weekly_memory = np.zeros(7)

        for idx, d in enumerate(dates):
            dow = d.weekday()  # 0=Mon ... 6=Sun
            dom = d.day
            month = d.month

            # 1. แนวโน้มเติบโตเล็กน้อยตลอดปี (~10%)
            trend = 1.0 + 0.10 * (idx / DAYS)

            # 2. ฤดูกาลรายสัปดาห์ (ศุกร์เริ่มเพิ่ม, เสาร์-อาทิตย์ขายดี, อังคาร-พุธแผ่วลง)
            if dow == 4:      # ศุกร์
                dow_mult = 1.18
            elif dow == 5:    # เสาร์
                dow_mult = p["weekend_boost"]
            elif dow == 6:    # อาทิตย์
                dow_mult = p["weekend_boost"] * 0.94
            elif dow in (1, 2):  # อังคาร-พุธ
                dow_mult = 0.85
            else:
                dow_mult = 0.96

            # 3. วัฏจักรเงินเดือนออก (ปลายเดือน-ต้นเดือน)
            if dom >= 28 or dom <= 4:
                payday_mult = 1.24
            elif 14 <= dom <= 17:
                payday_mult = 1.08
            else:
                payday_mult = 0.95

            # 4. ฤดูกาลรายเดือน/เทศกาล (คลื่นไซน์นุ่มๆ + สงกรานต์ เม.ย. + ปีใหม่ ธ.ค.-ม.ค.)
            seasonal_wave = 1.0 + 0.12 * np.sin(2 * np.pi * (idx / 365.0) + p["phase"])
            festival_mult = 1.0
            if month == 4 and 10 <= dom <= 17:      # สงกรานต์
                festival_mult = 1.45
            elif (month == 12 and dom >= 24) or (month == 1 and dom <= 3):  # ปีใหม่
                festival_mult = 1.38
            elif month == 10 and 20 <= dom <= 24:   # หยุดยาว ต.ค.
                festival_mult = 1.20

            # 5. โมเมนตัมระยะสั้น (autocorrelation) เพื่อให้ lag_7 / rolling_mean_7 มีความหมายจริง
            ar_component = 0.22 * prev_effect + 0.18 * weekly_memory[dow]

            expected = p["base_qty"] * trend * dow_mult * payday_mult * seasonal_wave * festival_mult
            expected = max(1.0, expected + ar_component)

            # สุ่มจำนวนขายแบบ Poisson + noise เล็กน้อย
            qty = int(max(1, rng.poisson(lam=expected)))

            # อัปเดต state สำหรับวันถัดไป
            prev_effect = 0.5 * (qty - expected)
            weekly_memory[dow] = 0.6 * weekly_memory[dow] + 0.4 * (qty - p["base_qty"])

            revenue = round(qty * p["price"], 2)
            total_cost = round(qty * p["cost"], 2)
            profit = round(revenue - total_cost, 2)

            rows.append({
                "date": d.isoformat(),
                "product_id": p["id"],
                "product_name": p["name"],
                "unit": p["unit"],
                "unit_price": p["price"],
                "unit_cost": p["cost"],
                "quantity_sold": qty,
                "revenue": revenue,
                "cost": total_cost,
                "profit": profit,
            })

    return pd.DataFrame(rows)


def write_sql_file(df: pd.DataFrame, sql_path: Path) -> tuple[int, int]:
    """แปลงยอดขายรายวันเป็นคำสั่ง INSERT ลงตาราง orders และ order_items"""
    rng = np.random.default_rng(RANDOM_SEED + 100)
    lines = [
        "-- ข้อมูลยอดขายจำลองย้อนหลัง 365 วัน สำหรับกลุ่มท่าเคย (organization_id = 11)",
        "-- ติดป้าย customer_name = 'SIMULATED' เพื่อให้แยกจากข้อมูลจริงและลบออกได้ง่าย",
        "-- รันซ้ำได้ปลอดภัย (ลบเฉพาะข้อมูล SIMULATED ของกลุ่ม 11 ก่อนแทรกใหม่)",
        "",
        "SET NAMES utf8mb4;",
        "START TRANSACTION;",
        f"DELETE FROM orders WHERE organization_id = {ORG_ID} AND customer_name = 'SIMULATED';",
        "",
    ]

    order_count = 0
    item_count = 0

    for sale_date, day_df in df.groupby("date", sort=True):
        # แบ่งยอดขายแต่ละวันออกเป็น 3 บิล (เช้า / บ่าย / เย็น) เพื่อความสมจริง
        buckets = [[], [], []]
        for row in day_df.itertuples(index=False):
            q = int(row.quantity_sold)
            if q <= 2:
                b_idx = int(rng.integers(0, 3))
                buckets[b_idx].append((row.product_id, q, row.unit_price, row.unit_cost))
            else:
                parts = rng.multinomial(q, [0.35, 0.40, 0.25])
                for b_idx, part_qty in enumerate(parts):
                    if part_qty > 0:
                        buckets[b_idx].append((row.product_id, int(part_qty), row.unit_price, row.unit_cost))

        order_times = ["10:15:00", "14:30:00", "17:45:00"]
        for b_idx, items in enumerate(buckets):
            if not items:
                continue
            total_amount = round(sum(qty * price for _, qty, price, _ in items), 2)
            pay_method = str(rng.choice(PAYMENT_METHODS, p=PAYMENT_WEIGHTS))
            channel = str(rng.choice(CHANNELS, p=CHANNEL_WEIGHTS))
            order_dt = f"{sale_date} {order_times[b_idx]}"

            lines.append(
                f"INSERT INTO orders (organization_id, user_id, customer_name, payment_method, channel, total_amount, order_date) "
                f"VALUES ({ORG_ID}, {USER_ID}, 'SIMULATED', '{pay_method}', '{channel}', {total_amount:.2f}, '{order_dt}');"
            )
            lines.append("SET @oid = LAST_INSERT_ID();")

            item_values = ", ".join(
                f"(@oid, {pid}, {qty}, {price:.2f}, {cost:.2f})"
                for pid, qty, price, cost in items
            )
            lines.append(
                f"INSERT INTO order_items (order_id, product_id, quantity, unit_price, unit_cost) VALUES {item_values};"
            )
            order_count += 1
            item_count += len(items)

    lines.append("")
    lines.append("COMMIT;")
    sql_path.parent.mkdir(parents=True, exist_ok=True)
    sql_path.write_text("\n".join(lines), encoding="utf-8")
    return order_count, item_count


def main():
    project_root = Path(__file__).resolve().parent.parent
    csv_path = project_root / "ml" / "data" / "thakeoy_sales_365d.csv"
    sql_path = project_root / "DB" / "03_simulated_sales_thakeoy_365d.sql"

    end_date = date.today() - timedelta(days=1)
    df = generate_daily_sales(end_date)

    csv_path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(csv_path, index=False, encoding="utf-8-sig")

    order_count, item_count = write_sql_file(df, sql_path)

    print(f"Date range : {df['date'].min()} -> {df['date'].max()} ({df['date'].nunique()} days)")
    print(f"CSV saved  : {csv_path} ({len(df)} rows)")
    print(f"SQL saved  : {sql_path} ({order_count} orders, {item_count} order_items)")
    print("\nSummary by product:")
    summary = (
        df.groupby(["product_id", "product_name"], as_index=False)
        .agg(
            days=("date", "count"),
            avg_daily_qty=("quantity_sold", "mean"),
            total_qty=("quantity_sold", "sum"),
            total_revenue=("revenue", "sum"),
        )
    )
    print(summary.to_string(index=False))


if __name__ == "__main__":
    main()
