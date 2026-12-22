"""
เพิ่มข้อมูลจำลอง (SIMULATED) ให้หน้าอื่นๆ ดูง่ายขึ้น สำหรับกลุ่มท่าเคย (org 11):
- production_batches : ประวัติล็อตผลิตที่เสร็จสิ้นย้อนหลัง ~120 วัน + ล็อตที่กำลังผลิตอยู่
- stock_logs         : บันทึกรับเข้าจากการผลิตที่เสร็จสิ้น
- ledger             : รายรับขายรายสัปดาห์ + ค่าวัตถุดิบ/ผลิตต่อล็อต
ไม่แก้ products.stock (สต็อกคงเหลือใช้ค่าจริงจากไฟล์เดิม)
รันซ้ำได้: ลบข้อมูลที่ note/reference ขึ้นต้นด้วย SIM ก่อนแทรกใหม่
"""
from datetime import datetime, timedelta
from pathlib import Path
import numpy as np
import pandas as pd

ORG = 11
rng = np.random.default_rng(7)
root = Path(__file__).resolve().parent.parent
df = pd.read_csv(root / "ml" / "data" / "thakeoy_sales_365d.csv")
df["date"] = pd.to_datetime(df["date"])
end = df["date"].max()

lines = [
    "SET NAMES utf8mb4;",
    "START TRANSACTION;",
    f"DELETE FROM production_batches WHERE organization_id={ORG} AND note LIKE 'SIM%';",
    f"DELETE FROM stock_logs WHERE organization_id={ORG} AND note LIKE 'SIM%';",
    f"DELETE FROM ledger WHERE organization_id={ORG} AND reference_no LIKE 'SIM-%';",
]

# 1) ล็อตผลิตที่เสร็จสิ้น
n_batch = 0
for pid, g in df.groupby("product_id"):
    avg = g["quantity_sold"].tail(60).mean()
    cost = float(g["unit_cost"].iloc[0])
    name = g["product_name"].iloc[0]
    day = end - timedelta(days=120)
    while day < end - timedelta(days=9):
        qty = int(round(avg * rng.integers(10, 15) / 5) * 5) or 5
        start = datetime.combine(day.date(), datetime.min.time()) + timedelta(hours=8)
        fin = start + timedelta(days=int(rng.integers(2, 5)), hours=6)
        n_batch += 1
        tag = f"SIM-B{n_batch}"
        lines.append(
            "INSERT INTO production_batches (organization_id, product_id, quantity, status, note, started_at, finished_at) "
            f"VALUES ({ORG}, {pid}, {qty}, 'completed', 'SIMULATED ล็อตผลิต', '{start:%Y-%m-%d %H:%M:%S}', '{fin:%Y-%m-%d %H:%M:%S}');"
        )
        lines.append(
            "INSERT INTO stock_logs (organization_id, product_id, type, quantity, note, transaction_date) "
            f"VALUES ({ORG}, {pid}, 'ผลิตเพิ่ม', {qty}, 'SIMULATED ผลิตเสร็จสิ้น ({name})', '{fin:%Y-%m-%d %H:%M:%S}');"
        )
        lines.append(
            "INSERT INTO ledger (organization_id, transaction_date, description, category, reference_no, debit, credit) "
            f"VALUES ({ORG}, '{fin:%Y-%m-%d %H:%M:%S}', 'ผลิตเพิ่ม: {name} {qty} หน่วย', 'ค่าวัตถุดิบ/ผลิต', '{tag}', 0.00, {qty * cost * 0.6:.2f});"
        )
        day += timedelta(days=int(rng.integers(11, 17)))

# 2) ล็อตที่กำลังผลิตอยู่ (ให้ตารางแนะนำการผลิตมีตัวหักลบ)
inprog = {39: 60, 41: 40, 44: 50, 45: 30}
for pid, qty in inprog.items():
    start = datetime.combine(end.date(), datetime.min.time()) - timedelta(days=int(rng.integers(0, 3))) + timedelta(hours=9)
    lines.append(
        "INSERT INTO production_batches (organization_id, product_id, quantity, status, note, started_at) "
        f"VALUES ({ORG}, {pid}, {qty}, 'in_progress', 'SIMULATED กำลังผลิต', '{start:%Y-%m-%d %H:%M:%S}');"
    )
    n_batch += 1

# 3) รายรับขายรายสัปดาห์
wk = df.set_index("date").resample("W-SUN")["revenue"].sum()
for d, rev in wk.items():
    lines.append(
        "INSERT INTO ledger (organization_id, transaction_date, description, category, reference_no, debit, credit) "
        f"VALUES ({ORG}, '{d:%Y-%m-%d} 18:00:00', 'รายรับจากการขายประจำสัปดาห์', 'รายรับ (ขายสินค้า)', 'SIM-W{d:%Y%m%d}', {rev:.2f}, 0.00);"
    )

lines.append("COMMIT;")
out = root / "DB" / "04_simulated_extra_thakeoy.sql"
out.write_text("\n".join(lines), encoding="utf-8")
print(f"saved {out} | batches={n_batch} weeks={len(wk)}")
