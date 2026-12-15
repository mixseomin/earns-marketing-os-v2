#!/usr/bin/env python3
"""NHẠC KỊCH TÍNH (NK) — creative ghép cảnh thật, KHÔNG thoại, KHÔNG giọng kể, chỉ nhạc nền gốc của phim (anh 29/11/2026: "Cắt cảnh. Xem lấy từ film gốc"
→ "nhạc từ film gốc" → "Làm sao cho kịch tính hơn" → "Hãy tạo định dạng này"). Sổ dạng: apps/web/src/lib/etp-dang.json mục "nhạc kịch tính".
Khuôn: dồn ~8 cảnh nhanh (bị coi thường) → hụt tiếng 0,25 giây → chớp trắng đúng lúc nhạc vọt lên ở cảnh lật mặt → cận mặt phóng chậm → đứng hình
→ 4 giây thẻ logo + WATCH FREE (cắt từ bản AD mới nhất của phim trong thư viện). 0₫: ffmpeg + demucs trên iMac, chọn cảnh do Claude xem tờ cảnh trong phiên.
tra-repo-ok: dán keo nội bộ (tai-tap.py, thu-vien-them.mts, thu-vien-len.py) — không có thư viện ngoài cho khuôn này.

Chạy (iMac, python3 hệ thống — PIL + numpy; demucs gọi qua /Users/htuan/.venvs/tach-nhac):
  ghep-nhac.py chuan-bi <content_id>                 tải 3 tập, cắt cảnh (ds.txt), tách nhạc (demucs), vẽ tờ cảnh luoi.jpg để chọn cảnh
  ghep-nhac.py dung <content_id> --truoc 3:1.0,4:0.9,… --sau 26:2.0:flash,27:0.9,35:2.2:freeze [--nhac tap03:122.0]
                                                      dựng ~/.cache/ethopex/ghep-nhac/<cid>/nk.mp4 + tờ khung nk.jpg (không nạp)
  ghep-nhac.py nap <content_id>                       nạp nk.mp4 vào thư viện (dạng 'nhạc kịch tính', nguồn ghep_nhac) → thu-vien-len → creative"""
import importlib.util, json, os, re, subprocess, sys
import shlex
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = os.path.dirname(os.path.abspath(__file__))
def _nap(ten, tep):
    s = importlib.util.spec_from_file_location(ten, os.path.join(D, tep)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
AT = _nap("anh_tinh", "anh-tinh.py"); AT.cam_box3.cam("dựng creative nhạc kịch tính")
GOC = os.path.expanduser("~/.cache/ethopex/ghep-nhac"); THU_VIEN = os.path.expanduser("~/.cache/ethopex/thu-vien")
DANG, NGUON, CUOI = "nhạc kịch tính", "ghep_nhac", 4.0
NHAY_MIN, NHAY_MAX, NEN_MIN = 5.0, 9.0, -35.0   # nhạc vọt lên trong giây 5–9 của khúc; khúc không được lặng (p10 > -35 dB)
VENV = "/Users/htuan/.venvs/tach-nhac/bin/python"

def tm(cid): p = os.path.join(GOC, str(int(cid))); os.makedirs(p, exist_ok=True); return p
def chay(*a): subprocess.run(list(a), check=True)
def giay(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))

def chuan_bi(cid):
    t = tm(cid)
    url = AT.sql(f"select url from etp.phim where content_id = {int(cid)}")
    if not url: raise SystemExit(f"✗ phim #{cid} không có url trong etp.phim")
    if not os.path.exists(os.path.join(t, "tap03.mp4")): chay("python3", os.path.join(D, "tai-tap.py"), url, t, "3")
    ds = []
    for n in (1, 2, 3):
        f = os.path.join(t, f"tap{n:02d}.mp4")
        if not os.path.exists(f): continue
        r = subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-vf", "select='gt(scene,0.3)',showinfo", "-an", "-f", "null", "-"], capture_output=True, text=True)
        moc = [0.0] + [float(x) for x in re.findall(r"pts_time:([\d.]+)", r.stderr)] + [giay(f)]
        ds += [(f"tap{n:02d}", a, b) for a, b in zip(moc, moc[1:]) if b - a >= 1.8]
    open(os.path.join(t, "ds.txt"), "w").write("".join(f"{i}\t{a}\t{s:.3f}\t{e:.3f}\n" for i, (a, s, e) in enumerate(ds)))
    for n in (1, 2, 3):
        f = os.path.join(t, f"tap{n:02d}.mp4")
        if os.path.exists(f) and not os.path.exists(os.path.join(t, "tach", "htdemucs", f"tap{n:02d}", "no_vocals.wav")):
            chay(VENV, "-m", "demucs", "-d", "cpu", "-j", "4", "--two-stems=vocals", "-o", os.path.join(t, "tach"), f)
    # tờ cảnh: mỗi cảnh một khung giữa cảnh, đánh số — Claude xem rồi chọn --truoc / --sau
    o = []; fo = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 34)
    for i, (a, s, e) in enumerate(ds):
        p = os.path.join(t, f"_k{i}.jpg")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{(s + e) / 2:.2f}", "-i", os.path.join(t, a + ".mp4"), "-frames:v", "1", "-vf", "scale=216:384", p], check=True)
        im = Image.open(p).convert("RGB"); d = ImageDraw.Draw(im); d.rectangle((0, 0, 120, 42), fill=(0, 0, 0)); d.text((6, 3), f"{i} {e - s:.1f}s", font=fo, fill=(255, 230, 0)); o.append(im); os.remove(p)
    cot = 10; L = Image.new("RGB", (216 * cot, 384 * ((len(o) + cot - 1) // cot)))
    for i, im in enumerate(o): L.paste(im, (216 * (i % cot), 384 * (i // cot)))
    L.save(os.path.join(t, "luoi.jpg"), quality=80)
    print(json.dumps({"canh": len(ds), "luoi": os.path.join(t, "luoi.jpg"), "khuc_nhac": tim_nhac(t)}, ensure_ascii=False))

def db_khuc(wav):
    sr = 16000; m = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32); h = sr // 4
    return 20 * np.log10(np.array([np.sqrt((m[i:i + h] ** 2).mean()) for i in range(0, len(m) - h, h)]) + 1e-9)   # mức tiếng mỗi 0,25 giây

def tim_nhac(t, dai=18.0):
    """khúc nhạc nền gốc tốt nhất: chỗ nhạc VỌT lên mạnh nhất nằm ở giây 5–9 của khúc, cả khúc không lặng"""
    tot = None
    for n in (1, 2, 3):
        w = os.path.join(t, "tach", "htdemucs", f"tap{n:02d}", "no_vocals.wav")
        if not os.path.exists(w): continue
        db = db_khuc(w); vot = np.r_[np.zeros(4), db[4:] - db[:-4]]; b = int(dai * 4)
        for j in range(int(NHAY_MAX * 4), len(db) - b):   # j = vị trí cú vọt; khúc bắt đầu ở j - k với k trong 5–9 giây
            for k in range(int(NHAY_MIN * 4), int(NHAY_MAX * 4) + 1, 2):
                s = j - k; khuc = db[s:s + b]
                if np.percentile(khuc, 10) <= NEN_MIN: continue
                if tot is None or vot[j] > tot[0]: tot = (float(vot[j]), f"tap{n:02d}", s / 4, k / 4)
    if not tot: raise SystemExit("✗ không có khúc nhạc nào có cú vọt ở giây 5–9 mà không lặng")
    return {"tap": tot[1], "bat_dau": tot[2], "vot_o": tot[3], "vot_db": round(tot[0], 1)}

def dung(cid, truoc, sau, nhac=None):
    t = tm(cid); L = {int(l.split("\t")[0]): l.split("\t") for l in open(os.path.join(t, "ds.txt")).read().splitlines()}
    if nhac: tap, m0 = nhac.split(":"); m0 = float(m0); db = db_khuc(os.path.join(t, "tach", "htdemucs", tap, "no_vocals.wav"))[int(m0 * 4):int((m0 + 19) * 4)]; tr = (np.argmax(db[4:] - db[:-4]) + 4) / 4
    else: k = tim_nhac(t); tap, m0, tr = k["tap"], k["bat_dau"], k["vot_o"]
    wav = os.path.join(t, "tach", "htdemucs", tap, "no_vocals.wav")
    hs = tr / sum(d for _, d in truoc); truoc = [(n, round(d * hs, 2)) for n, d in truoc]   # co giãn đoạn dồn để cảnh lật mặt rơi đúng cú vọt
    parts = []
    def cat(n, d, fx, o):
        _, a, s, e = L[n]; s = float(s) + 0.3; d = min(d, float(e) - s - 0.05); z = 0.10 if fx in ("flash", "freeze") else 0.06
        vf = f"scale=w='trunc(1080*(1+{z}*t/{d})/2)*2':h='trunc(1920*(1+{z}*t/{d})/2)*2':eval=frame,crop=1080:1920,fps=24,setsar=1,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709"
        if fx == "flash": vf += ",fade=t=in:st=0:d=0.3:color=white"
        if fx == "freeze": vf += ",tpad=stop_mode=clone:stop_duration=0.5"
        chay("ffmpeg", "-v", "error", "-y", "-ss", str(s), "-t", str(d), "-i", os.path.join(t, a + ".mp4"), "-an", "-vf", vf, "-c:v", "libx264", "-crf", "19", "-pix_fmt", "yuv420p", o); parts.append(o)
    for j, (n, d) in enumerate(truoc): cat(n, d, "", os.path.join(t, f"_k{j}.mp4"))
    for j, (n, d, fx) in enumerate(sau): cat(n, d, fx, os.path.join(t, f"_s{j}.mp4"))
    ad = AT.sql(f"select id from etp.thu_vien where content_id = {int(cid)} and dang = 'ảnh động' order by id desc limit 1")   # thẻ cuối = 4 giây cuối bản AD mới nhất (logo + WATCH FREE)
    fa = os.path.join(THU_VIEN, f"tv{ad}.mp4")
    if not ad or not os.path.exists(fa): raise SystemExit(f"✗ phim #{cid} chưa có bản AD trong {THU_VIEN} (cần thẻ logo + WATCH FREE)")
    end = os.path.join(t, "_end.mp4"); chay("ffmpeg", "-v", "error", "-y", "-ss", f"{giay(fa) - CUOI:.2f}", "-i", fa, "-an", "-vf", "scale=1080:1920,fps=24,setsar=1,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709", "-c:v", "libx264", "-crf", "19", "-pix_fmt", "yuv420p", end); parts.append(end)
    g = os.path.join(t, "_ghep.txt"); open(g, "w").write("".join(f"file '{p}'\n" for p in parts)); v = os.path.join(t, "_v.mp4")
    chay("ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", g, "-c", "copy", v); Dv = giay(v); tl = sum(d for _, d in truoc)
    af = (f"[1:a]atrim=0:{Dv},asetpts=PTS-STARTPTS,loudnorm=I=-15,volume=enable='between(t,{tl - 0.25},{tl})':volume=0.08,"   # hụt tiếng 0,25 s trước cảnh lật mặt
          f"afade=t=in:d=0.2,afade=t=out:st={Dv - 1.2}:d=1.2[a]")
    out = os.path.join(t, "nk.mp4")
    chay("ffmpeg", "-v", "error", "-y", "-i", v, "-ss", str(m0), "-i", wav, "-filter_complex", af, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", out)
    chay("ffmpeg", "-v", "error", "-y", "-i", out, "-vf", "fps=1,scale=180:-2,tile=10x2", "-frames:v", "1", os.path.join(t, "nk.jpg"))
    for p in parts + [g, v]: os.remove(p)
    json.dump({"truoc": truoc, "sau": sau, "nhac": [tap, m0, tr], "the_cuoi": f"tv{ad}"}, open(os.path.join(t, "nk.json"), "w"))
    print(json.dumps({"video": out, "giay": round(giay(out), 2), "lat_mat_o": tl, "nhac": f"{tap} từ {m0}s, vọt ở {tr}s", "the_cuoi": f"tv{ad}", "khung": os.path.join(t, "nk.jpg")}, ensure_ascii=False))

def nap(cid):
    t = tm(cid); f = os.path.join(t, "nk.mp4"); j = json.load(open(os.path.join(t, "nk.json")))
    lang = AT.sql(f"select coalesce(locale, 'en') from etp.phim where content_id = {int(cid)}") or "en"
    ghi = f"nhạc gốc {j['nhac'][0]} {j['nhac'][1]}s · {len(j['truoc'])} cảnh dồn + {len(j['sau'])} cảnh lật mặt · thẻ cuối {j['the_cuoi']}"
    xa = f"/var/tmp/anh-tinh/{int(cid)}"; B = AT.B; dich = f"{xa}/nk-{int(cid)}.mp4"
    AT.sh(*AT.cam_box3.SSH, B, f"mkdir -p {xa}"); r = AT.sh("rsync", "-a", *AT.cam_box3.RSYNC_E, f, f"{B}:{dich}", han=300)
    if r.returncode: raise SystemExit(f"✗ rsync: {r.stderr[-200:]}")
    r = AT.sh(*AT.cam_box3.SSH, B, f"{AT.XV} scripts/ethopex/thu-vien-them.mts 0 {dich} --content={int(cid)} --dang='{DANG}' --nguon={NGUON} --lang={lang} --chi-vnd=0 --ghi={shlex.quote(ghi)} --them --lop-free", han=600)
    if r.returncode: raise SystemExit(f"✗ thư viện: {(r.stderr or r.stdout)[-300:]}")
    tv = AT.sql(f"select id from etp.thu_vien where content_id = {int(cid)} and dang = '{DANG}' and nguon = '{NGUON}' and creative_id is null order by id desc limit 1")
    if not tv: raise SystemExit("✗ nạp thư viện không ra mã")
    r = subprocess.run(["python3", os.path.join(D, "thu-vien-len.py"), str(tv)], capture_output=True, text=True); sys.stdout.write(r.stdout); sys.stderr.write(r.stderr)
    cr = AT.sql(f"select coalesce(creative_id::text, '') from etp.thu_vien where id = {int(tv)}")
    print(json.dumps({"tv": int(tv), "creative": int(cr) if cr else None}, ensure_ascii=False))

if __name__ == "__main__":
    a = sys.argv[1:]
    def gia(k): return a[a.index(k) + 1] if k in a else None
    if len(a) < 2: raise SystemExit(__doc__)
    if a[0] == "chuan-bi": chuan_bi(a[1])
    elif a[0] == "dung":
        tr = [(int(x.split(":")[0]), float(x.split(":")[1])) for x in gia("--truoc").split(",")]
        sa = [(int(p[0]), float(p[1]), p[2] if len(p) > 2 else "") for p in (x.split(":") for x in gia("--sau").split(","))]
        dung(a[1], tr, sa, gia("--nhac"))
    elif a[0] == "nap": nap(a[1])
    else: raise SystemExit(__doc__)
