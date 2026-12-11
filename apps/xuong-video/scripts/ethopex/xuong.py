"""NHỊP XƯỞNG PHIM MỚI cho city.on.tc (anh 23/10/2026: "quá trình sản xuất phải nhìn được realtime trên city"). Mỗi bước dây chuyền gọi bao(...)
→ studio xv_khoa_ngoai['ethopex_xuong'] = {buoc, lo, phim, xong, tong, bat_dau, loi, luc, may:{tai, nhan, trong_gb, che_do}}; city đọc mỗi 5 giây
(mos2 /api/social/thanh-pho/xuong). Gửi tối đa 1 lần / 3 giây, đổi bước thì gửi ngay; lỗi gửi không bao giờ làm hỏng dây chuyền.
Bước: tai (tải tập) · cat (chọn khung + dựng đoạn) · soat (chờ Claude soát 18+) · day (đẩy creative + cổng chữ) · len (tạo camp) · sua (sửa CTA / góc mới) · nghi"""
import datetime as dt, json, os, shutil, subprocess, sys, time
B = "root@167.233.241.16"; ENV = "cd /opt/earns-marketing-os-v2 && set -a; . ./.env.production; set +a"
_cuoi = {"t": 0.0, "buoc": None, "bat_dau": None}

def phim_cam(ids, au_my=False):
    """PHIM CẤM cho xưởng (anh 19/11/2026 "ko cho mở camp mới, lên creative dưới mọi hình thức") → {content_id: lý do} của phim trong sổ ethopex_phim_cam.
    Đọc bằng MỘT hàm apps/etp/cong.py phim_cam: trên box3 (có DATABASE_URL) gọi thẳng, trên Mac qua ssh box3 'cong.py --phim-cam'. Không đọc được → ném lỗi (người gọi dừng).
    au_my=True (việc sẽ LÊN CAMP — phiếu lên camp): kèm luật Âu-Mỹ cong.ly_au_my, chặn trước khi tốn AI (góp ý #2008)."""
    ids = sorted({str(int(x)) for x in ids if str(x).strip().isdigit()})
    if not ids: return {}
    if os.environ.get("DATABASE_URL"):
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "etp")); import cong as CG
        ra = {c: CG.phim_cam(cts=[c]) or (CG.ly_au_my(c) if au_my else None) for c in ids}
        if au_my: ra = {c: v or CG.soat_truoc_dung(c) for c, v in ra.items()}   # phiếu: chưa soát poster thì soát ngay, trước bước tốn AI
        hong = next((v for v in ra.values() if v and "chặn cho an toàn" in v), None)
        if hong: raise RuntimeError(hong)
        return {int(c): v for c, v in ra.items() if v}
    # box3 sshd đóng kết nối khi nhiều dòng phim gọi cùng lúc (mã 255 "Connection closed by … port 22") → thử lại 4 lần cách 5/10/20 giây;
    # trước đây rớt một lần là dòng AD dừng hẳn (#7107 #7111, 26/11/2026). Lỗi khác 255 (sổ hỏng, python lỗi) vẫn dừng ngay.
    for lan in range(4):
        r = subprocess.run(["ssh", "-o", "ConnectTimeout=15", B, f"{ENV} && python3 apps/etp/cong.py --phim-cam {' '.join(ids)}{' --au-my' if au_my else ''}"], capture_output=True, text=True, timeout=420 if au_my else 120)
        if r.returncode != 255 or lan == 3: break
        time.sleep(5 * 2 ** lan)
    if r.returncode: raise RuntimeError(f"không đọc được sổ phim cấm qua box3 (mã {r.returncode}: {(r.stderr or r.stdout).strip()[-160:]}) — dừng, không làm creative")
    return {int(l.split("|", 1)[0]): l.split("|", 1)[1] for l in r.stdout.splitlines() if "|" in l and l.split("|", 1)[0].isdigit()}

def may():
    h = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=7)).hour
    try: tai = round(os.getloadavg()[0], 1)
    except Exception: tai = None
    return {"tai": tai, "nhan": os.cpu_count(), "trong_gb": round(shutil.disk_usage(os.path.expanduser("~")).free / 1e9), "che_do": "đêm (đủ lõi)" if (h >= 22 or h < 8) else "ngày (chế độ nền)",
            "ten": os.uname().nodename.split(".")[0]}

def bao(buoc, lo=None, phim=None, xong=None, tong=None, loi=None, ep=False):
    try:
        now = time.time()
        if buoc != _cuoi["buoc"]: _cuoi["bat_dau"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"); ep = True
        if not ep and now - _cuoi["t"] < 3: return
        _cuoi.update(t=now, buoc=buoc)
        v = {"buoc": buoc, "lo": lo, "phim": phim, "xong": xong, "tong": tong, "loi": (str(loi)[:160] if loi else None), "bat_dau": _cuoi["bat_dau"],
             "luc": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), "may": may()}
        s = json.dumps(v, ensure_ascii=False).replace("'", "''")
        cau = f"insert into xv_khoa_ngoai (ten, gia_tri) values ('ethopex_xuong', '{s}'::jsonb) on conflict (ten) do update set gia_tri = excluded.gia_tri"
        if os.path.exists("/opt/earns-marketing-os-v2"):   # chạy trên box3
            subprocess.run(["psql", os.environ.get("DATABASE_URL", ""), "-tAc", cau], capture_output=True, timeout=15)
        else:
            subprocess.Popen(["ssh", "-o", "ConnectTimeout=8", B, f'{ENV}; psql "$DATABASE_URL" -tA -f -'], stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, text=True).communicate(cau, timeout=20)
    except Exception as e:
        print("xuong.bao lỗi (bỏ qua):", e, file=sys.stderr)

if __name__ == "__main__":   # xuong.py <bước> [lô] — ghi tay một nhịp (thử / đặt 'nghi')
    a = sys.argv[1:]; bao(a[0] if a else "nghi", a[1] if len(a) > 1 else None, ep=True); print("đã ghi nhịp", a)
