"""Extract the takeoff table (Bảng Bóc Tách) from the sample xlsx to JSON.

Usage: python frontend/scripts/extract-takeoff-table.py <xlsx> [out-json]
"""
import json
import sys
from pathlib import Path

try:
    from openpyxl import load_workbook
except ImportError:
    print("openpyxl not installed")
    sys.exit(1)

xlsx_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("docs/anh-va-file -mau-boc-tach/Bảng Bóc Tách Mẫu Dâng.xlsx")
out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("frontend/src/features/takeoff-drawing/sample/bom.json")

wb = load_workbook(xlsx_path, data_only=True)
sheet = wb["Bảng Bóc Tách"]

rows = []
for r in range(1, sheet.max_row + 1):
    stt = sheet["A" + str(r)].value
    name = sheet["B" + str(r)].value
    code = sheet["C" + str(r)].value
    door = sheet["D" + str(r)].value
    angle = sheet["E" + str(r)].value
    length = sheet["F" + str(r)].value
    qty = sheet["G" + str(r)].value
    note = sheet["K" + str(r)].value
    if all(v is None or str(v).strip() == "" for v in (name, code, door, angle, length, qty, note)):
        continue
    if r <= 2:  # header rows
        continue
    rows.append({
        "stt": stt,
        "name": str(name).strip() if name else "",
        "code": str(code).strip() if code else "",
        "doorCode": str(door).strip() if door else "",
        "angle": str(angle).strip() if angle else "",
        "length": length,
        "qty": qty,
        "note": str(note).strip() if note else "",
    })

qs = wb.sheetnames
output = {
    "sheet": "Bảng Bóc Tách",
    "source": xlsx_path.name,
    "rows": rows,
    "meta": {
        "sheetCount": len(qs),
        "sheets": qs,
        "rowCount": len(rows),
    },
}

out_path.parent.mkdir(parents=True, exist_ok=True)
with out_path.open("w", encoding="utf-8") as f:
    json.dump(output, f, ensure_ascii=False, indent=1)
print(f"rows: {len(rows)}")
