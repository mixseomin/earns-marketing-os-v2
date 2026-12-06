# Kiểm bảng kích thước có THEO HÌNH VẼ không (06/12/2026 17:05).
# Gốc: lượt dựng 3 đứng yên ở top 76 / rear 75 dù bảng ĐẠT 83/87 — vì 11 dòng ghi "N px / M px/m" mà giá trị ≠ N/M
# (than-loi-rong 172 px / 51,71 = 3,33 m nhưng bảng ghi 1,20; banh-duong-kinh 125 / 80,9 = 1,55 nhưng ghi 1,92),
# và các dòng bánh (banh-rong 0,42, banh-vet ±0,80 kèm chữ "nửa vệt 2,65") không có số px để ai soát được.
# Dựng khớp một bảng sai thì không bao giờ khớp bản vẽ — nên bảng phải qua cổng này trước khi Trường dựng.
# Luật:
#   1. Dòng nguồn top / rear phải ghi cach_do dạng "<N> px / <M> px/m" (N đo từ gốc: mũi xe x=0, mặt đất z=0, trục giữa y=0).
#   2. |giá trị| = N / M (sai ≤ 0,02 m).
#   3. M = px/m của thước hiện hành cho đúng hình (sai ≤ 0,5).
# Dùng: python3 kiem_bang.py <bang.json> <thuoc-top-rear.json>  → JSON {"dat": bool, "loi": [...], "ngoai_hinh": n}; exit 1 khi không đạt.
import json, re, sys
bang, thuoc = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
loi, ngoai = [], 0
for h in bang['hang']:
    nguon, c, v = str(h.get('nguon', '')), str(h.get('cach_do', '')), h.get('gia_tri')
    if nguon not in ('top', 'rear'):
        ngoai += nguon not in ('thong-so',)
        continue
    m = re.search(r'(\d+(?:[.,]\d+)?)\s*px\s*/\s*(\d+(?:[.,]\d+)?)\s*px/m', c)
    if not m:
        loi.append(f"{h['id']}: nguồn {nguon} nhưng cach_do không có 'N px / M px/m' — không soát được ({c!r})"); continue
    n, pm = float(m[1].replace(',', '.')), float(m[2].replace(',', '.'))
    if abs(pm - thuoc[f'{nguon}_px_m']) > 0.5:
        loi.append(f"{h['id']}: thước {pm} px/m ≠ thước hiện hành {thuoc[f'{nguon}_px_m']}")
    if not isinstance(v, (int, float)) or abs(abs(v) - n / pm) > 0.02:
        loi.append(f"{h['id']}: ghi {v} nhưng {n:g} px / {pm:g} = {n / pm:.3f} m")
print(json.dumps({'dat': not loi, 'so_loi': len(loi), 'loi': loi, 'ngoai_hinh': ngoai}, ensure_ascii=False))
sys.exit(0 if not loi else 1)
