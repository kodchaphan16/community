"""สร้างรูปสินค้าตัวอย่าง (placeholder) ให้สินค้าที่ไฟล์รูปหายไปจาก uploads/
เพราะโฟลเดอร์ uploads ไม่ได้อยู่บน Git จึงไม่มีรูปจริงของรุ่นพี่ในเครื่อง
ไม่ทับไฟล์ที่มีอยู่แล้ว และข้ามไฟล์ .heic (เบราว์เซอร์แสดงไม่ได้)"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import colorsys, zlib

root = Path(__file__).resolve().parent.parent
up = root / "community_bi_backend" / "uploads"
up.mkdir(exist_ok=True)
font_big = ImageFont.truetype(r"C:\Windows\Fonts\LeelawUI.ttf", 64)
font_small = ImageFont.truetype(r"C:\Windows\Fonts\LeelawUI.ttf", 30)

def wrap(draw, text, font, width):
    lines, cur = [], ""
    for ch in text:
        if draw.textlength(cur + ch, font=font) > width and cur:
            lines.append(cur); cur = ch
        else:
            cur += ch
    return lines + [cur]

made = 0
for row in (root / "ml" / "product_images.tsv").read_text(encoding="utf-8-sig").splitlines():
    if "\t" not in row:
        continue
    fn, name = row.split("\t", 1)
    path = up / fn
    if path.exists() or fn.lower().endswith(".heic"):
        continue
    h = (zlib.crc32(name.encode()) % 360) / 360
    r, g, b = [int(c * 255) for c in colorsys.hsv_to_rgb(h, 0.35, 0.92)]
    r2, g2, b2 = [int(c * 255) for c in colorsys.hsv_to_rgb(h, 0.55, 0.62)]
    img = Image.new("RGB", (800, 600), (r, g, b))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((40, 40, 760, 560), 36, outline=(r2, g2, b2), width=6)
    y = 210
    for ln in wrap(d, name, font_big, 640):
        w = d.textlength(ln, font=font_big)
        d.text(((800 - w) / 2, y), ln, font=font_big, fill=(r2 // 2, g2 // 2, b2 // 2))
        y += 84
    tag = "รูปตัวอย่าง"
    w = d.textlength(tag, font=font_small)
    d.text(((800 - w) / 2, 500), tag, font=font_small, fill=(r2, g2, b2))
    fmt = "PNG" if fn.lower().endswith(".png") else "JPEG"
    img.save(path, fmt)
    made += 1
print("created", made)
