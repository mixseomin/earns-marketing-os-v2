#!/usr/bin/env bash
# Thay Cloudflare GLOBAL API KEY trên box bằng một API TOKEN chỉ có 3 quyền: đọc zone, sửa DNS, xoá cache.
#
# VÌ SAO: Global Key = toàn quyền cả tài khoản Cloudflare (xoá zone, đổi NS, đọc mọi thứ, tạo token mới).
# Trên box nó chỉ cần cho certbot (DNS-01) và lệnh purge cache sau deploy. Lộ Global Key (sự cố box3
# 03/12/2026) = mất cả tài khoản; lộ token này = tệ nhất là sửa DNS / xoá cache.
#
#   cf-token-gioi-han.sh xem              in tài khoản + số zone + quyền tìm được (không đổi gì)
#   cf-token-gioi-han.sh tao <tệp.ini>    tạo token, ghi tệp ini MỚI dạng token (cất bản Global cũ sang
#                                          <tệp>.global-<ngày>, 600), thử token đọc zone + DNS
# Global Key cũ vẫn còn hiệu lực trên Cloudflare cho tới khi người giữ tài khoản tự đổi (Roll) —
# script không đụng tới, vì đổi Global Key làm gãy mọi chỗ khác đang dùng nó.
set -euo pipefail
INI=/etc/letsencrypt/cloudflare.ini
E=$(sed -nE 's/^dns_cloudflare_email *= *//p' "$INI"); K=$(sed -nE 's/^dns_cloudflare_api_key *= *//p' "$INI")
[ -n "$K" ] || { echo "$INI không còn Global Key (đã đổi sang token?)"; exit 1; }
API=https://api.cloudflare.com/client/v4
cf() { curl -sS -H "X-Auth-Email: $E" -H "X-Auth-Key: $K" -H 'content-type: application/json' "$@"; }

ACC=$(cf "$API/accounts?per_page=50" | python3 -c 'import json,sys;print(" ".join(a["id"] for a in json.load(sys.stdin)["result"]))')
NHOM=$(cf "$API/user/tokens/permission_groups" | python3 -c '
import json,sys
want={"DNS Write","Zone Read","Cache Purge"}
print(json.dumps([{"id":p["id"],"name":p["name"]} for p in json.load(sys.stdin)["result"] if p["name"] in want and "com.cloudflare.api.account.zone" in p["scopes"]]))')
SO_ZONE=$(cf "$API/zones?per_page=50" | python3 -c 'import json,sys;print(json.load(sys.stdin)["result_info"]["total_count"])')

case "${1:-xem}" in
xem) echo "tài khoản: $ACC"; echo "zone: $SO_ZONE"; echo "quyền: $NHOM";;
tao)
  OUT="${2:?thiếu tệp ini đích}"
  [ "$(echo "$NHOM" | python3 -c 'import json,sys;print(len(json.load(sys.stdin)))')" = 3 ] || { echo "không tìm đủ 3 quyền: $NHOM"; exit 1; }
  BODY=$(python3 - "$ACC" "$NHOM" "$(hostname)" <<'PY'
import json,sys
accs=sys.argv[1].split(); nhom=json.loads(sys.argv[2])
res={f"com.cloudflare.api.account.{a}": {"com.cloudflare.api.account.zone.*": "*"} for a in accs}
print(json.dumps({"name": f"{sys.argv[3]} certbot+purge (thay Global Key, 03/12/2026)",
  "policies":[{"effect":"allow","resources":res,"permission_groups":[{"id":p["id"]} for p in nhom]}]}))
PY
)
  TK=$(cf -X POST "$API/user/tokens" --data "$BODY" | python3 -c 'import json,sys;j=json.load(sys.stdin);print(j["result"]["value"] if j.get("success") else "LOI:"+json.dumps(j.get("errors")))')
  case "$TK" in LOI:*) echo "tạo token hỏng: $TK"; exit 1;; esac
  # thử token: đọc zone + đọc DNS của zone đầu
  Z=$(curl -sS -H "Authorization: Bearer $TK" "$API/zones?per_page=1" | python3 -c 'import json,sys;j=json.load(sys.stdin);print(j["result"][0]["id"] if j.get("success") and j["result"] else "")')
  [ -n "$Z" ] || { echo "token mới không đọc được zone — KHÔNG thay tệp"; exit 1; }
  curl -sS -H "Authorization: Bearer $TK" "$API/zones/$Z/dns_records?per_page=1" | grep -q '"success":true' || { echo "token mới không đọc được DNS — KHÔNG thay tệp"; exit 1; }
  [ -f "$OUT" ] && cp -p "$OUT" "$OUT.global-$(date +%Y%m%d)" && chmod 600 "$OUT.global-$(date +%Y%m%d)"
  umask 077; printf 'dns_cloudflare_api_token = %s\n' "$TK" > "$OUT.tam" && mv "$OUT.tam" "$OUT"
  echo "OK: $OUT giờ là token giới hạn (đọc zone, sửa DNS, xoá cache) · bản Global cũ: $OUT.global-$(date +%Y%m%d)"
  ;;
*) sed -n 2,14p "$0"; exit 2;;
esac
