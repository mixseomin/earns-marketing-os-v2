#!/usr/bin/env python3
"""CANH TREO — bộ chống treo ĐỘC LẬP của máy chủ (box3).

Anh 11/12/2026: "cần có cơ chế chống treo như vậy một cách độc lập", sau khi spy quét lại cả kho 57 lượt
(704 phút trong 13 giờ) làm nặng cả máy tới mức phải tắt tay. Bộ này KHÔNG nằm trong app nào, không dùng node /
DB / mã của app: chỉ python3 có sẵn + psql (chỗ kết nối dành riêng cho quản trị, hết kết nối vẫn vào được) + systemd.
App nào sinh lỗi mới cũng bị chặn như nhau, không cần sửa app đó trước.

tra-repo-ok: đã tra 11/12/2026 — monit 5.35 (khởi động lại theo HTTP / CPU), earlyoom (4,4k sao, chỉ RAM, giết tiến trình), oomd (cần cấu hình cgroup riêng),
pghero (9k sao, chỉ là bảng xem, huỷ câu bằng tay). Không cái nào bắt được MỘT CÂU TRUY VẤN LẶP cộng dồn — đúng ca đã làm treo máy; ghép ba công cụ
+ phần tự viết này còn nhiều thứ phải nuôi hơn một tệp python3 không phụ thuộc.

Bốn lưới (mỗi nhịp 15 giây):
  1. CÂU TRUY VẤN: một câu chạy quá CAU_PHUT → huỷ. Cùng một câu (bỏ số / chuỗi) cộng dồn quá CONG_PHUT trong 60 phút
     → huỷ ngay mỗi lần nó hiện lại, tới khi cộng dồn 60 phút tụt xuống dưới mức (đúng ca vòng lặp 11/12).
  2. CPU: máy bận thật ≥ MAY_BAN % và một dịch vụ ăn ≥ CPU_NHAN nhân suốt CPU_PHUT phút → bóp còn 1 nhân trong BOP_PHUT phút, tự nhả.
  3. TREO: dịch vụ web đang chạy mà HONG_LAN lần liền không trả lời HTTP → khởi động lại (tối đa 2 lần / giờ).
     Dịch vụ đang TẮT thì để yên: người tắt có lý do.
  4. RAM: còn < RAM_PT % suốt RAM_GIAY giây → khởi động lại dịch vụ web ăn RAM nhiều nhất (cùng trần 2 lần / giờ).
Mỗi lần ra tay: ghi /var/lib/canh-treo/so.jsonl, báo Telegram (cùng một chuyện 6 giờ một lần), xếp việc cho Tài sửa gốc.
Huỷ câu dùng pg_cancel_backend (câu bị huỷ tự hoàn tác, không mất dữ liệu đã ghi).
Lớp dưới cùng, sống cả khi bộ này chết: statement_timeout đặt ngay trong Postgres cho từng user app (cai.sh).

  canh-treo.py chay        vòng canh (canh-treo.service)
  canh-treo.py xem [giờ]   các lần ra tay gần đây + số đo lúc này
  canh-treo.py tu-kiem     kiểm luật (không đụng máy)
"""
import collections, glob, hashlib, json, os, re, socket, subprocess, sys, threading, time, urllib.parse, urllib.request

E = os.environ.get
NHIP = 15
CAU_PHUT, CONG_PHUT = float(E('CAU_PHUT', 5)), float(E('CONG_PHUT', 20))
MAY_BAN, CPU_NHAN, CPU_PHUT, BOP_PHUT = float(E('MAY_BAN', 85)), float(E('CPU_NHAN', 2)), float(E('CPU_PHUT', 10)), float(E('BOP_PHUT', 30))
HONG_LAN, CHO_GIAY, RAM_PT, RAM_GIAY, KHOI_DONG_GIO = 8, 10, 4, 60, 2
DIR = E('CANH_TREO_DIR', '/var/lib/canh-treo')
# dịch vụ web của nhà được phép khởi động lại → cổng HTTP. Thêm app mới = thêm một dòng.
WEB = {'spy-web': 3850, 'mos2-web': 3821, 'mos2-studio': 3840, 'mos2-cty': 3860, 'mos2-etp2': 3880, 'mos2-store': 3830, 'outreach-web': 3905,
       'dantranh': 3841, 'dantranh2': 3842, 'earns-io': 3822, 'steamsolo': 3816, 'examweight': 3900, 'phim-ngan': 3870, 'anglebrief-web': 3890,
       'adfond-be': 3832, 'adfond-ai': 3831, 'yieldboard-web': 3895}
# DIỄN TẬP trên máy thật mà không đụng app thật: CHI_CAU = chỉ xét câu chứa chữ này · CHI_WEB = '{"dich-vu-thu": 9999}' thay cả bảng WEB và chỉ đo CPU dịch vụ đó
CHI_CAU, THU = E('CHI_CAU'), bool(E('CHI_WEB'))
if THU:
    WEB = json.loads(E('CHI_WEB'))
# không bao giờ bóp CPU: bóp chúng là treo cả máy
KHONG_BOP = re.compile(r'^(system-postgresql|postgresql|nginx|ssh|cloudflared|systemd-|dbus|cron|mariadb|auditd|rsyslog|canh-treo)')
# việc quản trị được chạy lâu: sao lưu, dựng chỉ mục, dọn bảng
CAU_MIEN = re.compile(r'^\s*(/\*.*?\*/\s*)*(copy|create|alter|reindex|vacuum|analyze|cluster|refresh|drop)\b', re.I | re.S)


def khuon(q):
    """Khuôn câu: bỏ chuỗi, số, tham số, khoảng trắng → cùng câu khác giá trị ra cùng một mã."""
    q = re.sub(r"'(?:[^']|'')*'", '?', q)
    q = re.sub(r'\$\d+|\b\d+(\.\d+)?\b', '?', q)
    q = re.sub(r'\?(\s*,\s*\?)+', '?', q)
    return re.sub(r'\s+', ' ', q).strip().lower()


class CanhCau:
    """Luật câu truy vấn, thuần: nap(giờ, [(pid, user, db, câu, giây đã chạy)]) → [(pid, mã, lý do, mới)]"""

    def __init__(s):
        s.cong = collections.defaultdict(collections.deque)   # mã → (lúc, giây chạy thêm)

    def nap(s, gio, ds):
        ra = []
        for pid, user, db, q, giay in ds:
            if user == 'postgres' or CAU_MIEN.match(q):
                continue
            ma = hashlib.md5(f'{db}|{khuon(q)}'.encode()).hexdigest()[:10]
            d = s.cong[ma]
            d.append((gio, min(giay, NHIP)))
            while d and d[0][0] < gio - 3600:
                d.popleft()
            tong = sum(x for _, x in d) / 60
            if giay > CAU_PHUT * 60:
                ra.append((pid, ma, f'một câu chạy {giay / 60:.0f} phút (trần {CAU_PHUT:g})'))
            elif tong > CONG_PHUT:
                ra.append((pid, ma, f'cùng một câu chạy lặp, cộng dồn {tong:.0f} phút trong 1 giờ (trần {CONG_PHUT:g})'))
        for ma in [m for m, d in s.cong.items() if not d or d[-1][0] < gio - 3600]:
            del s.cong[ma]
        return ra


class CanhCpu:
    """Luật CPU, thuần: nap(giờ, % máy bận, {dịch vụ: giây CPU cộng dồn}) → [dịch vụ cần bóp]"""

    def __init__(s):
        s.mau = collections.deque()

    def nap(s, gio, ban, dung):
        s.mau.append((gio, ban, dung))
        while s.mau and s.mau[0][0] < gio - CPU_PHUT * 60:
            s.mau.popleft()
        t0, _, d0 = s.mau[0]
        if gio - t0 < CPU_PHUT * 60 - 2 * NHIP:
            return []
        if sum(b for _, b, _ in s.mau) / len(s.mau) < MAY_BAN:
            return []
        return [(u, (dung[u] - d0[u]) / (gio - t0)) for u in dung if u in d0 and not KHONG_BOP.match(u) and (dung[u] - d0[u]) / (gio - t0) >= CPU_NHAN]


class TranKhoiDong:
    """Tối đa KHOI_DONG_GIO lần / giờ / dịch vụ: khởi động lại mà vẫn treo thì lỗi nằm chỗ khác, lặp mãi chỉ làm nặng thêm."""

    def __init__(s):
        s.da = collections.defaultdict(list)

    def duoc(s, u, gio):
        s.da[u] = [t for t in s.da[u] if t > gio - 3600]
        if len(s.da[u]) >= KHOI_DONG_GIO:
            return False
        s.da[u].append(gio)
        return True


def lenh(a, vao=None, cho=20, **k):
    try:
        return subprocess.run(a, input=vao, capture_output=True, text=True, timeout=cho, **k)
    except Exception as e:
        return subprocess.CompletedProcess(a, 1, '', str(e))


def psql(sql):
    r = lenh(['psql', '-X', '-qtAc', sql, 'postgres'], user='postgres', cwd='/')   # đổi user thẳng, không qua runuser: mỗi nhịp một phiên PAM là đầy nhật ký
    if r.returncode:
        print('psql hỏng:', r.stderr.strip()[:200], flush=True)
    return r.stdout.strip()


def doc_cau():
    ra = psql("""select coalesce(json_agg(json_build_array(pid, usename, datname, left(query, 4000), extract(epoch from now() - query_start))), '[]')
      from pg_stat_activity where backend_type = 'client backend' and state = 'active' and pid <> pg_backend_pid() and query_start < now() - interval '2 seconds'""")
    return [x for x in json.loads(ra or '[]') if not CHI_CAU or CHI_CAU in x[3]]


def doc_cpu():
    a = [int(x) for x in open('/proc/stat').readline().split()[1:9]]
    return sum(a), a[1] + a[3] + a[4]   # rỗi = nice + idle + chờ đĩa


def doc_dich_vu():
    ra = {}
    for f in glob.glob('/sys/fs/cgroup/system.slice/*.service/cpu.stat'):
        try:
            d = dict(l.split() for l in open(f))
            ra[f.split('/')[-2][:-8]] = (int(d['usage_usec']) - int(d.get('nice_usec', 0))) / 1e6
        except (OSError, KeyError, ValueError):
            pass
    return {u: x for u, x in ra.items() if u in WEB} if THU else ra


def ram(u):
    try:
        d = dict(l.split() for l in open(f'/sys/fs/cgroup/system.slice/{u}.service/memory.stat'))
        return int(d.get('anon', 0))
    except (OSError, ValueError):
        return 0


def ram_con():
    d = {l.split(':')[0]: int(l.split()[1]) for l in open('/proc/meminfo')}
    return 100 * d['MemAvailable'] / d['MemTotal']


def tra_loi(cong):
    """Còn sống = có BẤT KỲ phản hồi HTTP nào (kể cả 404 / 500 / chuyển trang)."""
    try:
        with socket.create_connection(('127.0.0.1', cong), timeout=CHO_GIAY) as s:
            s.settimeout(CHO_GIAY)
            s.sendall(b'GET /favicon.ico HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\nUser-Agent: canh-treo\r\n\r\n')
            return s.recv(5) == b'HTTP/'
    except OSError:
        return False


def dang_chay(u):
    """Đang chạy và đã lên hơn 3 phút (vừa lên bản thì chưa chấm)."""
    r = lenh(['systemctl', 'show', u, '-p', 'ActiveState', '-p', 'ActiveEnterTimestampMonotonic']).stdout
    d = dict(x.split('=', 1) for x in r.split() if '=' in x)
    return d.get('ActiveState') == 'active' and time.monotonic() - int(d.get('ActiveEnterTimestampMonotonic') or 0) / 1e6 > (0 if THU else 180)


da_bao = {}


def ra_tay(loai, khoa, chu, them=None):
    """Ghi sổ mọi lần; báo người + xếp việc cho Tài một lần mỗi 6 giờ cho mỗi chuyện (chạy nhánh riêng, không chặn vòng canh)."""
    gio = time.time()
    os.makedirs(DIR, exist_ok=True)
    with open(f'{DIR}/so.jsonl', 'a') as f:
        f.write(json.dumps({'luc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(gio)), 'loai': loai, 'khoa': khoa, 'chu': chu, **(them or {})}, ensure_ascii=False) + '\n')
    print(f'{loai} {khoa}: {chu}', flush=True)
    if gio - da_bao.get((loai, khoa), 0) < 6 * 3600 or E('CANH_TREO_IM'):
        return
    da_bao[(loai, khoa)] = gio
    threading.Thread(target=bao, args=(loai, khoa, chu, them or {}), daemon=True).start()


def bao(loai, khoa, chu, them):
    ten = {'cau': '🛑 Đã huỷ truy vấn', 'cpu': '🐢 Đã bóp CPU', 'treo': '🔄 Đã khởi động lại', 'ram': '🔄 RAM cạn, đã khởi động lại', 'bo_tay': '🔴 Vẫn treo, cần người'}[loai]
    tin = f"{ten} trên {socket.gethostname()}\n{chu}" + (f"\n{them['cau'][:300]}" if them.get('cau') else '')
    try:
        k = dict(l.strip().removeprefix('export ').split('=', 1) for l in open('/root/.secrets/mine-tg.env') if '=' in l and not l.startswith('#'))
        k = {a: b.strip('"\'') for a, b in k.items()}
        than = {'chat_id': k['TG_CHAT'], 'text': tin, **({'message_thread_id': k['TG_TOPIC']} if k.get('TG_TOPIC') else {})}
        urllib.request.urlopen(f"https://api.telegram.org/bot{k['TG_BOT_TOKEN']}/sendMessage", urllib.parse.urlencode(than).encode(), timeout=20).read()
    except Exception as e:
        print('báo Telegram hỏng:', type(e).__name__, flush=True)   # không in e: có thể chứa token
    r = lenh(['env', 'CTY_DATA_DIR=/var/lib/cty', 'THO_MAY_TEP=tai-nguyen-sua.json', 'node', '/opt/cty/worker/tho-may-viec.mjs', '--them', f'box3:treo|{khoa}'],
             f"{tin}\n\nBộ canh treo chỉ CHẶN, chưa sửa. Việc: tìm vì sao {khoa} chạy tới mức này, sửa gốc trong mã app. Nhật ký: canh-treo xem 24", 60)
    if r.returncode:
        print('xếp việc cho Tài hỏng:', r.stderr.strip()[-200:], flush=True)


def bao_song():
    s = E('NOTIFY_SOCKET')
    if s:
        with socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM) as k:
            k.sendto(b'READY=1\nWATCHDOG=1', '\0' + s[1:] if s[0] == '@' else s)


def chay():
    cau, cpu, tran, hong, bop, ram_tu = CanhCau(), CanhCpu(), TranKhoiDong(), collections.Counter(), {}, None
    truoc = doc_cpu()
    # bộ canh khởi động lại giữa lúc đang bóp: nhả hết, đo lại từ đầu
    try:
        for u in json.load(open(f'{DIR}/bop.json')):
            lenh(['systemctl', 'set-property', '--runtime', u, 'CPUQuota='])
    except (OSError, ValueError):
        pass
    vong = 0
    while True:
        dau = time.monotonic()
        gio = time.time()
        bao_song()
        try:
            ds = doc_cau()
            theo = {x[0]: x for x in ds}
            for pid, ma, ly in cau.nap(gio, ds):
                _, user, db, q, _ = theo[pid]
                # hỏi lại đúng câu trước khi huỷ: kết nối có thể đã sang câu khác trong lúc tính
                ok = psql(f"select pg_cancel_backend(pid) from pg_stat_activity where pid = {int(pid)} and state = 'active' and md5(left(query, 4000)) = '{hashlib.md5(q.encode()).hexdigest()}'")
                if ok == 't':
                    ra_tay('cau', f'{db}:{ma}', f'DB {db}: {ly}', {'cau': re.sub(r'\s+', ' ', q)[:600]})
            nay = doc_cpu()
            ban = 100 - 100 * (nay[1] - truoc[1]) / max(1, nay[0] - truoc[0])
            truoc = nay
            for u, n in cpu.nap(gio, ban, doc_dich_vu()):
                if u not in bop:
                    lenh(['systemctl', 'set-property', '--runtime', u, 'CPUQuota=100%'])
                    bop[u] = gio + BOP_PHUT * 60
                    ra_tay('cpu', u, f'{u} ăn {n:.1f} nhân suốt {CPU_PHUT:g} phút lúc máy quá tải → còn 1 nhân trong {BOP_PHUT:g} phút')
            for u in [u for u, het in bop.items() if gio > het]:
                lenh(['systemctl', 'set-property', '--runtime', u, 'CPUQuota='])
                del bop[u]
                print(f'nhả CPU {u}', flush=True)
            json.dump(list(bop), open(f'{DIR}/bop.json', 'w'))
            if vong % 2 == 0:   # 30 giây một lần; 8 lần liền = 4 phút không trả lời
                kq = {}
                ds_luong = [threading.Thread(target=lambda u=u, c=c: kq.__setitem__(u, tra_loi(c)), daemon=True) for u, c in WEB.items()]
                [t.start() for t in ds_luong]
                [t.join(CHO_GIAY + 3) for t in ds_luong]
                for u in WEB:
                    if kq.get(u) or not dang_chay(u):
                        hong[u] = 0
                        continue
                    hong[u] += 1
                    if hong[u] == HONG_LAN:
                        hong[u] = 0
                        if tran.duoc(u, gio):
                            lenh(['systemctl', 'restart', '--no-block', u])
                            ra_tay('treo', u, f'{u} không trả lời {HONG_LAN // 2} phút liền → khởi động lại')
                        else:
                            ra_tay('bo_tay', u, f'{u} đã khởi động lại {KHOI_DONG_GIO} lần trong 1 giờ mà vẫn không trả lời')
            con = ram_con()
            ram_tu = (ram_tu or gio) if con < RAM_PT else None
            if ram_tu and gio - ram_tu >= RAM_GIAY:
                u = max(WEB, key=ram)
                if tran.duoc(u, gio):
                    mb = ram(u) // 2**20
                    lenh(['systemctl', 'restart', '--no-block', u])
                    ra_tay('ram', u, f'RAM còn {con:.0f}%, {u} giữ {mb} MB → khởi động lại')
                ram_tu = None
        except Exception as e:
            print('nhịp hỏng:', repr(e)[:300], flush=True)
        vong += 1
        time.sleep(max(1, NHIP - (time.monotonic() - dau)))


def xem(gio):
    moc = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() - gio * 3600))
    try:
        ds = [j for j in map(json.loads, open(f'{DIR}/so.jsonl')) if j['luc'] >= moc]
    except OSError:
        ds = []
    for (loai, khoa), n in collections.Counter((j['loai'], j['khoa']) for j in ds).items():
        c = [j for j in ds if (j['loai'], j['khoa']) == (loai, khoa)][-1]
        print(f"{loai:7} {khoa} ×{n} · gần nhất {c['luc']} · {c['chu']}\n        {c.get('cau', '')[:200]}".rstrip())
    print(f'{len(ds)} lần ra tay trong {gio:g} giờ · RAM còn {ram_con():.0f}% · tải {os.getloadavg()[0]:.1f}')
    print('web không trả lời:', [u for u, c in WEB.items() if not tra_loi(c)] or 'không có')
    for pid, user, db, q, g in doc_cau():
        print(f'đang chạy {g:.0f} giây · {db} · {" ".join(q.split())[:120]}')


def tu_kiem():
    q1 = "insert into goc_nguon (sp_id) select 11310 where chu ~ 'a''b' and id in (1, 2, 3)"
    assert khuon(q1) == khuon("insert into goc_nguon (sp_id)  select 9 where chu ~ 'xyz' and id in (7)") != khuon('select 1 from b')
    c = CanhCau()
    assert c.nap(0, [(1, 'spy', 'spy', q1, 200)]) == []
    assert c.nap(15, [(1, 'spy', 'spy', q1, 301)])[0][0] == 1, 'một câu quá trần phải huỷ'
    for x in ('COPY public.a to stdout', 'create index x on y(z)', '/* a */ vacuum full'):
        assert c.nap(30, [(2, 'spy', 'spy', x, 9999)]) == [], x
    assert c.nap(30, [(3, 'postgres', 'spy', q1, 9999)]) == [], 'quản trị không bị huỷ'
    # vòng lặp: mỗi lượt 2 phút (dưới trần một câu), lặp liên tục → cộng dồn phải bắt; giãn 1 giờ thì thả
    c, gio, bat = CanhCau(), 0, None
    while gio < 3000 and bat is None:
        bat = gio if c.nap(gio, [(4, 'spy', 'spy', q1, gio % 120)]) else None
        gio += NHIP
    assert bat and 20 * 60 < bat < 30 * 60, bat
    assert c.nap(bat + 7300, [(5, 'spy', 'spy', q1, 10)]) == [], 'hết 1 giờ yên thì được chạy lại'
    # câu nhanh chạy thường xuyên không bị đụng
    c = CanhCau()
    assert not any(c.nap(g, [(6, 'mos2', 'mos2_prod', 'select 1 from t', 3)]) for g in range(0, 7200, NHIP))
    p = CanhCpu()
    ra = [p.nap(g, 95, {'spy-web': g * 2.5, 'postgresql@18-main': g * 3, 'mos2-web': g * 0.3}) for g in range(0, 900, NHIP)]
    assert [u for u, _ in ra[-1]] == ['spy-web'] and not ra[20], 'chỉ bóp kẻ ăn CPU, sau đủ phút'
    p = CanhCpu()
    assert not any(p.nap(g, 40, {'spy-web': g * 2.5}) for g in range(0, 900, NHIP)), 'máy còn rảnh thì không bóp'
    t = TranKhoiDong()
    assert [t.duoc('a', x) for x in (0, 10, 20, 3700)] == [True, True, False, True]
    print('canh-treo: tự kiểm đạt')


if __name__ == '__main__':
    v = sys.argv[1] if len(sys.argv) > 1 else ''
    if v == 'chay':
        os.makedirs(DIR, exist_ok=True)
        chay()
    elif v == 'xem':
        xem(float(sys.argv[2]) if len(sys.argv) > 2 else 24)
    elif v == 'tu-kiem':
        tu_kiem()
    else:
        sys.exit(__doc__)
