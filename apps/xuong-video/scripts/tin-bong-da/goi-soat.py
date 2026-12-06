#!/usr/bin/env python3
"""Gói soát phim đã dựng cho agent chấm (cham-kich-ban-hai, Phần B).

Anh 06/12/2026: phim MU 3-1 Coventry bản 2 lọt hai lỗi mà agent chấm không thấy vì nó chỉ đọc chữ
kịch bản: (1) tiếng cười đi trước miệng Bruno, (2) cảnh trước xe đông người, cảnh sau Bruno ngồi
một mình rồi cầm tay lái. Gói này biến phim thành ảnh để agent (chỉ có quyền Read) nhìn được:

  to-khung.jpg   lưới khung mỗi --buoc giây, có ghi giờ           → soát chung, giữ khung cuối
  noi-canh.jpg   mỗi chỗ cắt: khung cuối cảnh trước | khung đầu cảnh sau → soát nối cảnh
  tieng-<t>.jpg  quanh mỗi mốc tiếng: khung dày 0,1 s + đường âm lượng   → soát khớp miệng
  goi.md         danh sách tệp, giờ cắt, giờ tiếng nổi, thời lượng

Mốc tiếng: --moc 13.7,6.2 (giờ trong phim, lấy từ bảng ghép) và/hoặc tự dò chỗ âm lượng bật lên.

  python3 goi-soat.py phim.mp4 --ra <thư mục> [--moc 13.7] [--buoc 0.5] [--tu-kiem]
"""
import argparse, json, os, subprocess, sys
from array import array
from PIL import Image, ImageDraw, ImageFont

SR = 8000  # mẫu âm / giây khi đọc âm lượng


def chay(*a, out=False):
    r = subprocess.run(a, capture_output=True, check=True)
    return r.stdout if out else r


def thoi_luong(phim):
    return float(chay('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', phim, out=True))


def khung(phim, t, rong, lui=0):
    """Một khung tại giây t, thu về rộng `rong` px (sát cuối phim không ra khung thì lùi 0,05 s)."""
    b = chay('ffmpeg', '-v', 'error', '-ss', f'{max(t, 0):.3f}', '-i', phim, '-frames:v', '1',
             '-vf', f'scale={rong}:-2', '-f', 'image2pipe', '-vcodec', 'png', '-', out=True)
    if not b and lui < 6:
        return khung(phim, t - 0.05, rong, lui + 1)
    from io import BytesIO
    return Image.open(BytesIO(b)).convert('RGB')


def phong(c):
    for f in ('/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/System/Library/Fonts/Helvetica.ttc',
              '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, c)
    return ImageFont.load_default()


def nhan(im, chu, c=22):
    d = ImageDraw.Draw(im)
    f = phong(c)
    w = d.textlength(chu, font=f)
    d.rectangle([0, 0, w + 12, c + 10], fill=(0, 0, 0))
    d.text((6, 4), chu, font=f, fill=(255, 230, 0))
    return im


def luoi(anh, cot, nen=(30, 30, 30)):
    w, h = anh[0].size
    hang = (len(anh) + cot - 1) // cot
    g = Image.new('RGB', (cot * w + (cot - 1) * 4, hang * h + (hang - 1) * 4), nen)
    for i, a in enumerate(anh):
        g.paste(a, ((i % cot) * (w + 4), (i // cot) * (h + 4)))
    return g


def am_luong(phim):
    """Âm lượng RMS mỗi 0,02 s (danh sách float 0..1)."""
    raw = chay('ffmpeg', '-v', 'error', '-i', phim, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-', out=True)
    s = array('h', raw)
    n = SR // 50
    return [((sum(x * x for x in s[i:i + n]) / n) ** .5) / 32768 for i in range(0, len(s) - n, n)]


def tieng_noi(env, nguong=2.2, san=0.02):
    """Giờ âm lượng bật lên: mức 0,1 s tới gấp `nguong` lần mức 0,3 s trước đó."""
    moc, cuoi = [], -9
    for i in range(15, len(env) - 5):
        truoc = sum(env[i - 15:i]) / 15
        sau = sum(env[i:i + 5]) / 5
        if sau > san and sau > nguong * max(truoc, 1e-4) and i - cuoi > 25:
            moc.append(round(i / 50, 2)); cuoi = i
    return moc


def cho_cat(phim, nguong=0.3):
    out = subprocess.run(['ffmpeg', '-v', 'info', '-i', phim, '-vf', f"select='gt(scene,{nguong})',showinfo", '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    return [round(float(l.split('pts_time:')[1].split()[0]), 2) for l in out.splitlines() if 'pts_time:' in l]


def ve_song(env, t0, t1, rong, cao, moc):
    im = Image.new('RGB', (rong, cao), (15, 15, 15))
    d = ImageDraw.Draw(im)
    a, b = int(t0 * 50), int(t1 * 50)
    doan = [env[i] if 0 <= i < len(env) else 0 for i in range(a, b)] or [0]  # trước đầu / sau cuối phim = im, giữ đúng trục giờ
    m = max(doan) or 1
    for i, v in enumerate(doan):
        x = int(i / len(doan) * rong)
        d.line([x, cao, x, cao - int(v / m * (cao - 6))], fill=(80, 200, 255), width=max(1, rong // len(doan)))
    x = int((moc - t0) / (t1 - t0) * rong)
    d.line([x, 0, x, cao], fill=(255, 60, 60), width=3)
    return im


def goi(phim, ra, moc_tay, buoc):
    os.makedirs(ra, exist_ok=True)
    T = thoi_luong(phim)
    # 1. tờ khung
    ts = [round(i * buoc, 2) for i in range(int(T / buoc) + 1)] + [round(T - 0.05, 2)]
    luoi([nhan(khung(phim, t, 216), f'{t:.2f}s') for t in ts], 8).save(f'{ra}/to-khung.jpg', quality=82)
    # 2. nối cảnh
    cat = cho_cat(phim)
    if cat:
        cap = [luoi([nhan(khung(phim, c - 0.08, 270), f'trước {c:.2f}s'), nhan(khung(phim, c + 0.04, 270), f'sau {c:.2f}s')], 2) for c in cat]
        luoi(cap, 2, (200, 0, 0)).save(f'{ra}/noi-canh.jpg', quality=82)
    # 3. khớp tiếng
    env = am_luong(phim)
    tu_do = tieng_noi(env)
    tep_tieng = []
    for m in sorted(set(moc_tay)):
        t0, t1 = m - 0.3, m + 0.6
        dai = luoi([nhan(khung(phim, m + d / 10, 240), f'{m + d / 10:+.1f}s'.lstrip('+')) for d in range(-3, 7)], 10)
        song = ve_song(env, t0, t1, dai.width, 120, m)
        g = Image.new('RGB', (dai.width, dai.height + 124), (0, 0, 0)); g.paste(dai, (0, 0)); g.paste(song, (0, dai.height + 4))
        p = f'{ra}/tieng-{m:.2f}.jpg'; g.save(p, quality=82); tep_tieng.append(p)
    with open(f'{ra}/goi.md', 'w') as f:
        f.write(f'# Gói soát phim\n\nPhim: {phim}\nThời lượng: {T:.2f} s\n\n'
                f'- Tờ khung (mỗi {buoc} s): {ra}/to-khung.jpg\n'
                f'- Chỗ cắt máy dò được ({len(cat)}): {", ".join(f"{c:.2f}" for c in cat) or "không có"} → {ra}/noi-canh.jpg\n'
                f'- Giờ âm lượng bật lên (máy dò): {", ".join(map(str, tu_do)) or "không có"}\n'
                + ''.join(f'- Khớp tiếng quanh {os.path.basename(p)[6:-4]} s (khung mỗi 0,1 s, vạch đỏ = mốc, đường xanh = âm lượng): {p}\n' for p in tep_tieng))
    return {'T': T, 'cat': cat, 'tu_do': tu_do, 'tieng': tep_tieng}


def tu_kiem():
    import tempfile
    d = tempfile.mkdtemp()
    p = f'{d}/thu.mp4'
    # 4 s: 2 s đỏ rồi 2 s xanh (một chỗ cắt ở 2,0), tiếng bíp bật lên ở 1,0 s
    chay('ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'color=red:s=320x568:d=2', '-f', 'lavfi', '-i', 'color=blue:s=320x568:d=2',
         '-f', 'lavfi', '-i', 'anullsrc=r=8000:cl=mono:d=1', '-f', 'lavfi', '-i', 'sine=f=600:r=8000:d=3',
         '-filter_complex', '[0][1]concat=n=2:v=1[v];[2][3]concat=n=2:v=0:a=1[a]', '-map', '[v]', '-map', '[a]', '-t', '4', p)
    k = goi(p, f'{d}/ra', [1.0], 0.5)
    assert any(abs(c - 2.0) < 0.1 for c in k['cat']), f'phải thấy chỗ cắt 2,0 s: {k["cat"]}'
    assert any(abs(t - 1.0) < 0.1 for t in k['tu_do']), f'phải thấy tiếng bật lên 1,0 s: {k["tu_do"]}'
    for f in ('to-khung.jpg', 'noi-canh.jpg', 'tieng-1.00.jpg', 'goi.md'):
        assert os.path.exists(f'{d}/ra/{f}'), f'thiếu {f}'
    print('goi-soat: tự kiểm đạt', json.dumps({'cat': k['cat'], 'tu_do': k['tu_do']}))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('phim', nargs='?')
    ap.add_argument('--ra')
    ap.add_argument('--moc', default='')
    ap.add_argument('--buoc', type=float, default=0.5)
    ap.add_argument('--tu-kiem', action='store_true')
    a = ap.parse_args()
    if a.tu_kiem:
        tu_kiem(); sys.exit(0)
    if not a.phim or not a.ra:
        ap.error('cần <phim> và --ra')
    moc = [float(x) for x in a.moc.split(',') if x.strip()]
    k = goi(a.phim, a.ra, moc, a.buoc)
    print(open(f'{a.ra}/goi.md').read())
