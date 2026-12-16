"""CẤT TOKEN ETHOPEX NHÀ (tài khoản htuan82) vào xv_khoa_ngoai ten='ethopex' — 18/11/2026: token 30 ngày hết hạn 13:47 VN, cả refresh_token hết cùng lúc
→ mọi lượt đồng bộ / máy luật 401, mà repo không có đường nào cất token nhà (sua-ngoai.py ket chỉ cho người team và CHẶN phiên nhà).
Dùng (box3, token đi STDIN — không qua tham số dòng lệnh, không in ra):
  <lấy Token ở app.ethopex.dev/profile (nút Copy)> | ssh root@167.233.241.16 'cd /opt/earns-marketing-os-v2 && set -a && . ./.env.production && set +a && python3 apps/etp/ket-nha.py'
Nhận chuỗi token trần hoặc JSON {access_token, refresh_token}. Kiểm: là JWT phiên Ethopex, còn hạn > 1 giờ, cùng user_id với token nhà cũ, đọc được camp
tài khoản nhà bằng chính token mới — đạt hết mới cất. In một dòng JSON {ok, het, so_camp, loi} (không bao giờ in token)."""
import datetime, json, os, subprocess, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def ra(**k):
    print(json.dumps(k, ensure_ascii=False)); sys.exit(0 if k.get("ok") else 1)

def _psql(cau):   # câu chứa token → STDIN (ps không thấy)
    r = subprocess.run(["psql", os.environ["DATABASE_URL"], "-qtA", "-v", "ON_ERROR_STOP=1", "-f", "-"], input=cau, capture_output=True, text=True, timeout=30)
    if r.returncode: raise RuntimeError(r.stderr.strip()[-150:])
    return r.stdout.strip()

# TỰ GIA HẠN (anh 17/12/2026 "tự gia hạn token ethopex đi"): --gia-han → token Nhà còn < GIA_HAN_NGAY ngày thì gọi cổng làm mới của chính web Ethopex
# (POST api.ethopex.dev/api/v1/auth/refresh {refresh_token} → cặp mới 30 ngày, refresh_token XOAY VÒNG — bản cũ chết ngay) rồi đi tiếp đúng đường kiểm + cất bên dưới.
# dong-bo.py gọi mỗi lượt 10 phút (không tiến trình riêng). Kết quả ghi xv_khoa_ngoai['ethopex'].gia_han {luc, ok, het, loi}; không bao giờ in token.
GIA_HAN = "--gia-han" in sys.argv
GIA_HAN_NGAY = 5
def ghi_gh(**k):
    k["luc"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    try: _psql(f"update xv_khoa_ngoai set gia_tri = gia_tri || jsonb_build_object('gia_han', $J${json.dumps(k, ensure_ascii=False).replace('$', '')}$J$::jsonb) where ten = 'ethopex';")
    except Exception as e: print(f"ghi gia_han lỗi: {e}", file=sys.stderr)

if GIA_HAN:
    import base64, urllib.error, urllib.request
    g = json.loads(_psql("select gia_tri::text from xv_khoa_ngoai where ten = 'ethopex'") or "{}")
    def _exp(tok):
        try: b = tok.split(".")[1]; return int(json.loads(base64.urlsafe_b64decode(b + "=" * (-len(b) % 4))).get("exp") or 0)
        except Exception: return 0
    con = _exp(g.get("nha_token") or g.get("access_token") or "")
    if con > time.time() + GIA_HAN_NGAY * 86400:
        print(json.dumps({"ok": True, "bo_qua": f"token Nhà còn {(con - time.time()) / 86400:.1f} ngày (gia hạn khi < {GIA_HAN_NGAY} ngày)"}, ensure_ascii=False)); sys.exit(0)
    if not g.get("refresh_token"):
        ghi_gh(ok=False, loi="kho chưa có refresh_token — cất lại token từ app.ethopex.dev"); ra(ok=False, loi="kho chưa có refresh_token")
    try:
        rq = urllib.request.Request("https://api.ethopex.dev/api/v1/auth/refresh", data=json.dumps({"refresh_token": g["refresh_token"]}).encode(), method="POST",
                                    headers={"content-type": "application/json", "user-agent": "mos2-ethopex"})
        j = json.load(urllib.request.urlopen(rq, timeout=60)); d = j.get("data") if isinstance(j.get("data"), dict) else j
    except urllib.error.HTTPError as e:
        than = e.read().decode("utf-8", "replace")[:200]; ghi_gh(ok=False, loi=f"Ethopex trả {e.code}: {than}"); ra(ok=False, loi=f"làm mới bị từ chối ({e.code}): {than}")
    except Exception as e:
        ghi_gh(ok=False, loi=str(e)[:200]); ra(ok=False, loi=f"không gọi được cổng làm mới: {str(e)[:200]}")
    vao, ref = (d.get("access_token") or "").strip(), (d.get("refresh_token") or "").strip() or None
    # refresh_token mới cất NGAY — bản cũ vừa chết, bước kiểm bên dưới có lỗi thì lượt sau vẫn gia hạn được
    if ref: _psql(f"update xv_khoa_ngoai set gia_tri = gia_tri || jsonb_build_object('refresh_token', $T${ref.replace('$', '')}$T$) where ten = 'ethopex';")
    ghi_gh(ok=bool(vao), het=datetime.datetime.fromtimestamp(_exp(vao), datetime.timezone.utc).isoformat() if vao else None, loi=None if vao else "Ethopex không trả access_token")
else:
    vao = sys.stdin.read().strip().strip('"').strip("'")
    ref = None
    if vao.startswith("{"):
        j = json.loads(vao); vao = (j.get("access_token") or "").strip(); ref = (j.get("refresh_token") or "").strip() or None
import ethopex_api as EA
t = EA.jwt_tai(vao)
if not t or not t.get("exp"): ra(ok=False, loi="chuỗi dán vào không phải phiên Ethopex (access_token)")
if t["exp"] < time.time() + 3600: ra(ok=False, loi="token này đã / sắp hết hạn — đăng nhập lại app.ethopex.dev rồi chép lại")
cu = EA.jwt_tai(EA.T_NHA) or {}
if cu.get("user_id") is not None and t.get("user_id") != cu.get("user_id"): ra(ok=False, loi=f"token của user #{t.get('user_id')}, không phải tài khoản Nhà (#{cu.get('user_id')}) — đăng nhập đúng htuan82")
EA.T = vao; EA._NHA = None
try: n = EA.camp_nha()
except Exception as e: ra(ok=False, loi=f"token mới không đọc được Ethopex: {str(e)[:200]}")
if not n: ra(ok=False, loi="token mới không thấy camp nào của tài khoản nhà — kiểm lại tài khoản đăng nhập")
het = datetime.datetime.fromtimestamp(t["exp"], datetime.timezone.utc).isoformat()
sach = lambda s: s.replace("$", "")
# nha_token + access_token cùng lúc (#1667): máy đang chạy bằng phiên dự phòng của Sơn thì quay về Nhà NGAY, không chờ lượt đồng bộ kế (chon_token)
cau = (f"update xv_khoa_ngoai set gia_tri = gia_tri || jsonb_build_object('access_token', $T${sach(vao)}$T$, 'nha_token', $T${sach(vao)}$T$, 'het', '{het}', 'nha_het', '{het}',"
       f" 'nguon', 'nha', 'nguon_ten', 'Nhà', 'nguon_het', '{het}', 'loi_token', null, 'luc', now())"
       + (f" || jsonb_build_object('refresh_token', $T${sach(ref)}$T$)" if ref else "") + ", cap_nhat = now() where ten = 'ethopex';")
r = subprocess.run(["psql", os.environ["DATABASE_URL"], "-qtA", "-v", "ON_ERROR_STOP=1", "-f", "-"], input=cau, capture_output=True, text=True, timeout=30)   # câu chứa token → STDIN
if r.returncode: ra(ok=False, loi="không cất được token: " + r.stderr.strip()[-150:])
ra(ok=True, het=het, so_camp=len(n), loi=None)
