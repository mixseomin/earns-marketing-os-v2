#!/usr/bin/env bash
# MÃ HOÁ KHOÁ CỦA DỊCH VỤ (tầng A+B, sau sự cố box3 03/12/2026).
#
# Trước: khoá nằm chữ thường trong EnvironmentFile (.env của app, /etc/khoa/*.env…) — ai copy được tệp
# (bản sao lưu, lỡ đẩy git, chép ổ đĩa) là đọc được.
# Sau: mỗi TỆP KHOÁ thành một bản mã hoá /etc/credstore.encrypted/<tên-tệp>.cred (systemd-creds, khoá máy
# /var/lib/systemd/credential.secret — chỉ root). Dịch vụ khởi động: systemd giải vào vùng nhớ riêng của
# ĐÚNG dịch vụ đó ($CREDENTIALS_DIRECTORY, user khác không thấy); bộ chạy chay-voi-khoa nạp vào môi trường
# rồi exec lệnh gốc. Nhiều dịch vụ chung một tệp (adfond-ai + adfond-be) dùng chung một bản .cred.
#
# Tệp chữ thường được THAY bằng một dòng tự giải mã:
#     eval "$(systemd-creds decrypt --name=<x> /etc/credstore.encrypted/<x>.cred -)"
# nên mọi script deploy / cron đang `set -a; . ./.env; set +a` (chạy root) vẫn chạy y nguyên, không sửa gì;
# còn người / tiến trình copy tệp đi thì chỉ thấy dòng đó. Không mất khoá: `mo` in lại bản đầy đủ.
#
#   ma-hoa-khoa.sh lam <unit> <cổng|->   mã hoá các EnvironmentFile của unit, drop-in, khởi động lại, tự kiểm
#   ma-hoa-khoa.sh mo <tệp-khoá>       in khoá đã giải (root) — tra / sửa: sửa xong `ghi <tệp> <bản-sửa>`
#   ma-hoa-khoa.sh ghi <tệp-khoá> <tệp-mới>  mã hoá lại từ bản chữ thường mới (rồi xoá bản mới đi)
#   ma-hoa-khoa.sh go <unit>           gỡ drop-in, trả các tệp về chữ thường
# Không mã hoá: /opt/earns-marketing-os-v2/.env.production và /root/.secrets/* — có script Node đọc
# thẳng nội dung (không qua shell), thay bằng dòng eval là gãy. Unit dùng chúng vẫn nhận khoá qua .cred.
set -euo pipefail
KHO=/etc/credstore.encrypted; BO=/usr/local/sbin/chay-voi-khoa
mkdir -p "$KHO"; chmod 700 "$KHO"
GIU_CHU=(/opt/earns-marketing-os-v2/.env.production /root/.secrets/)

ten_cred() { printf '%s' "$1" | sed -E 's#^/##; s#[^A-Za-z0-9._-]+#-#g'; }
la_snippet() { grep -q '^eval "\$(systemd-creds decrypt' "$1" 2>/dev/null; }
giu_chu() { local f="$1" g; for g in "${GIU_CHU[@]}"; do [[ "$f" == "$g"* ]] && return 0; done; return 1; }

cai_bo_chay() {
  cat > "$BO" <<'EOF'
#!/bin/sh
# Nạp mọi khoá đã giải ($CREDENTIALS_DIRECTORY/*, systemd LoadCredentialEncrypted) vào môi trường rồi chạy lệnh gốc.
# Sinh bởi mos2 scripts/bao-mat/ma-hoa-khoa.sh.
[ -d "$CREDENTIALS_DIRECTORY" ] || { echo "chay-voi-khoa: thiếu khoá đã giải" >&2; exit 1; }
# Tệp PEM (khoá DKIM… nạp bằng LoadCredential=, dịch vụ đọc theo đường dẫn %d/<tên>) không phải KEY=giá-trị → bỏ qua.
set -a; for f in "$CREDENTIALS_DIRECTORY"/*; do [ -r "$f" ] || continue; case "$(head -c 5 "$f")" in -----) continue;; esac; . "$f"; done; set +a
exec "$@"
EOF
  chmod 755 "$BO"
  # khoa-lay <tệp> <BIẾN>: lấy MỘT khoá từ tệp env, chạy được cả khi tệp là chữ thường lẫn khi đã thành dòng
  # eval tự giải mã. Script nào đang `grep '^X=' tệp | cut -d= -f2-` phải đổi sang lệnh này (grep không
  # giải mã được).
  cat > /usr/local/sbin/khoa-lay <<'EOF2'
#!/bin/bash
# khoa-lay <tệp-env> <BIẾN> — in giá trị một khoá (chữ thường hoặc đã mã hoá). Sinh bởi mos2 scripts/bao-mat/ma-hoa-khoa.sh.
[ -r "$1" ] && [ -n "$2" ] || { echo "dùng: khoa-lay <tệp-env> <BIẾN>" >&2; exit 2; }
set -a; . "$1" >/dev/null 2>&1; set +a
v="${!2-}"; [ -n "$v" ] || { echo "khoa-lay: không có $2 trong $1" >&2; exit 1; }
printf '%s' "$v"
EOF2
  chmod 755 /usr/local/sbin/khoa-lay
}

# Mã hoá MỘT tệp chữ thường → .cred (giá trị bọc nháy đơn để `.` của sh đọc đúng như systemd). In tên .cred.
ma_hoa_tep() {
  local f="$1" c n; n="${2:-$(ten_cred "$f")}"; c="$KHO/$n.cred"   # $2: tên .cred đích (lệnh ghi)
  if la_snippet "$f"; then echo "$c"; return 0; fi        # đã mã hoá từ trước (unit khác dùng chung)
  local tam; tam=$(mktemp); chmod 600 "$tam"
  python3 - "$f" "$tam" <<'PY'
import sys,shlex
out=[]
for l in open(sys.argv[1]):
    l=l.rstrip('\n')
    if not l or l.lstrip().startswith('#') or '=' not in l: continue
    k,v=l.split('=',1); k=k.strip()
    if k.startswith('export '): k=k[7:].strip()
    if not k.replace('_','').isalnum(): continue
    if len(v)>=2 and v[0]==v[-1] and v[0] in '"\'': v=v[1:-1]
    out.append(f"{k}={shlex.quote(v)}")
open(sys.argv[2],'w').write('\n'.join(out)+'\n')
PY
  # --name PHẢI trùng tên nạp ở LoadCredentialEncrypted=<tên>:… — lệch là systemd từ chối giải
  # ("Failed at step CREDENTIALS … Destination address required", yieldboard sập 1 phút 03/12/2026).
  # Ghi ra .moi, giải thử khớp rồi mới thay — hỏng thì bản .cred cũ còn nguyên.
  systemd-creds encrypt --name="$n" "$tam" "$c.moi" 2>/dev/null
  systemd-creds decrypt --name="$n" "$c.moi" - 2>/dev/null | cmp -s - "$tam" || { rm -f "$tam" "$c.moi"; echo "giải thử $f KHÔNG khớp" >&2; return 1; }
  rm -f "$tam"; mv "$c.moi" "$c"; echo "$c"
}

case "${1:-}" in
lam)
  U="${2:?thiếu unit}"; U="${U%.service}.service"; CONG="${3:?thiếu cổng}"
  DI="/etc/systemd/system/$U.d"; mkdir -p "$DI"
  cai_bo_chay
  [ -f "$DI/ma-hoa.conf" ] && { echo "$U đã mã hoá rồi"; exit 0; }
  NGUON=$(systemctl show "$U" -p EnvironmentFiles --value | sed -E 's/ \(ignore_errors=[a-z]+\)//g')
  [ -n "$NGUON" ] || { echo "$U không có EnvironmentFile"; exit 1; }
  cai_bo_chay
  NAP=""; for f in $NGUON; do c=$(ma_hoa_tep "$f") || exit 1; NAP="${NAP}LoadCredentialEncrypted=$(basename "$c" .cred):$c"$'\n'; done
  GOC=$(systemctl show "$U" -p ExecStart --value | sed -nE 's/.*argv\[\]=([^;]*);.*/\1/p' | head -1)
  [ -n "$GOC" ] || { echo "không đọc được ExecStart"; exit 1; }
  printf '%s\n' "$NGUON" > "$KHO/${U%.service}.nguon"
  { echo "# Sinh bởi mos2 scripts/bao-mat/ma-hoa-khoa.sh — khoá mã hoá trong $KHO (sự cố 03/12/2026)"
    echo "[Service]"; echo "EnvironmentFile="; printf '%s' "$NAP"; echo "ExecStart="; echo "ExecStart=$BO $GOC"; } > "$DI/ma-hoa.conf"
  systemctl daemon-reload
  # systemd phải THẤY drop-in vừa ghi — sai thư mục thì dịch vụ không đổi gì mà các bước kiểm sau vẫn đạt (03/12/2026).
  systemctl show -p DropInPaths --value "$U" | grep -q ma-hoa.conf || { echo "HỎNG: systemd không nhận drop-in ma-hoa.conf của $U"; exit 1; }
  if [ "$(systemctl show "$U" -p Type --value)" = oneshot ]; then
    # Việc chạy-một-lần (tắt QC, kéo số…): KHÔNG chạy thử thật — có thể đụng tiền / camp. Thử đúng phần
    # mới: một tiến trình tạm cùng các dòng LoadCredentialEncrypted giải được khoá và nạp ra biến.
    PROP=(); while IFS= read -r l; do [ -n "$l" ] && PROP+=(-p "${l}"); done <<< "$NAP"
    N=$(systemd-run --wait --pipe --quiet "${PROP[@]}" "$BO" /usr/bin/env 2>/dev/null | wc -l || true)
    [ "${N:-0}" -gt 5 ] && MA=200 || MA=000
  else
  systemctl restart "$U" || true   # hỏng thì xuống nhánh gỡ, không để set -e thoát giữa chừng
  # cổng "-" = dịch vụ không phải web (worker): chỉ kiểm còn chạy sau 15 giây.
  if [ "$CONG" = "-" ]; then sleep 15; systemctl is-active -q "$U" && MA=200 || MA=000; else
  MA=""; for i in $(seq 1 40); do MA=$(curl -s -o /dev/null -m 3 -w '%{http_code}' "http://127.0.0.1:$CONG/" 2>/dev/null || true); [[ "$MA" =~ ^[1-4][0-9][0-9]$ ]] && break; sleep 2; done; fi; fi
  if { [ "$(systemctl show "$U" -p Type --value)" = oneshot ] || systemctl is-active -q "$U"; } && [[ "$MA" =~ ^[1-4][0-9][0-9]$ ]]; then
    :
  else MA=000; fi
  if [[ "$MA" =~ ^[1-4][0-9][0-9]$ ]]; then
    for f in $NGUON; do
      giu_chu "$f" && continue; la_snippet "$f" && continue
      c="$KHO/$(ten_cred "$f").cred"
      printf '# Khoá đã mã hoá (sự cố 03/12/2026) — xem / sửa: ma-hoa-khoa.sh mo %s\neval "$(systemd-creds decrypt --name=%s %s - 2>/dev/null)"\n' "$f" "$(ten_cred "$f")" "$c" > "$f.tam"
      chmod --reference="$f" "$f.tam"; chown --reference="$f" "$f.tam"; mv "$f.tam" "$f"
      # Kiểm: source dòng eval (như script deploy) ra đủ số khoá như bản .cred
      n1=$(bash -c "set -a; . '$f'; env" | wc -l); n0=$(env -i bash -c "env" | wc -l)
      [ "$n1" -gt "$n0" ] || echo "  CẢNH BÁO: source $f không ra khoá"
    done
    echo "OK $U: khoá mã hoá ($(printf '%s' "$NAP" | wc -l) tệp) · HTTP $MA"
  else
    echo "HỎNG $U (HTTP ${MA:-không trả}) — gỡ, trả như cũ"; journalctl -u "$U" -n 12 --no-pager
    rm -f "$DI/ma-hoa.conf"; systemctl daemon-reload; systemctl reset-failed "$U" 2>/dev/null; systemctl restart "$U"; exit 1
  fi
  ;;
mo) f="${2:?thiếu tệp}"; n=$(ten_cred "$f"); systemd-creds decrypt --name="$n" "$KHO/$n.cred" - ;;
ghi)
  f="${2:?thiếu tệp khoá}"; moi="${3:?thiếu bản mới}"; c="$KHO/$(ten_cred "$f").cred"
  ma_hoa_tep "$moi" "$(ten_cred "$f")" >/dev/null && rm -f "$moi"
  echo "đã mã hoá lại $c — khởi động lại các dịch vụ dùng nó"
  ;;
go)
  U="${2:?thiếu unit}"; U="${U%.service}.service"
  for f in $(cat "$KHO/${U%.service}.nguon"); do la_snippet "$f" || continue
    n=$(ten_cred "$f"); systemd-creds decrypt --name="$n" "$KHO/$n.cred" "$f.tam" && chmod --reference="$f" "$f.tam" && chown --reference="$f" "$f.tam" && mv "$f.tam" "$f"; done
  rm -f "/etc/systemd/system/$U.d/ma-hoa.conf"; systemctl daemon-reload; systemctl restart "$U"; echo "đã trả $U về EnvironmentFile chữ thường"
  ;;
cai) cai_bo_chay; echo "đã cài $BO + /usr/local/sbin/khoa-lay";;
*) sed -n 2,22p "$0"; exit 2;;
esac
