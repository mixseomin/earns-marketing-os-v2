# NGUỒN CHUNG cho doi-mk-pg.sh + thay-bi-mat.sh (source, không chạy riêng) — card #2028.
# Thay MỘT chuỗi bí mật theo CHÍNH chuỗi: tệp khoá RAM (/run/khoa), bản .cred (/etc/credstore.encrypted, giải thử),
# tệp chữ thường liệt kê thêm; tìm dịch vụ có tiến trình mang chuỗi cũ trong môi trường. Không bao giờ in chuỗi.
# Người gọi đặt: CU, MOI (khi thay), TAM (thư mục tạm 700), TU (thư mục script), THEM=(tệp thường…) nếu có.
KHO=/etc/credstore.encrypted; RAM=/run/khoa

giai() { # giai <cred> → stdout; thử tên = tên tệp, rồi 'env' (ma-hoa-khoa dùng LoadCredentialEncrypted=env:…); tên dùng được ghi $TAM/ten
  local c="$1" n; n=$(basename "$c" .cred)
  systemd-creds decrypt --name="$n" "$c" - 2>/dev/null && { echo "$n" > "$TAM/ten"; return 0; }
  systemd-creds decrypt --name=env "$c" - 2>/dev/null && { echo env > "$TAM/ten"; return 0; }
  return 1
}

dv_mang() { # dv_mang <chuỗi> → các unit .service có tiến trình mang chuỗi trong môi trường (một dòng một unit)
  local p u
  for p in $(ls /proc | grep -E '^[0-9]+$'); do
    { tr '\0' '\n' < "/proc/$p/environ"; } 2>/dev/null | grep -qF -- "$1" || continue
    # tiến trình ngoài dịch vụ (phiên ssh, scope) không có .service → grep không khớp; pipefail + set -e sẽ GIẾT IM script → || true
    u=$(grep -oE '[^/]+\.service' "/proc/$p/cgroup" 2>/dev/null | tail -1 || true)
    [ -z "$u" ] || echo "$u"
  done | sort -u
}

tim_noi() { # → RAMF, CRED (tệp:tên), THUONG, DV theo $CU
  local f c
  RAMF=(); [ -d "$RAM" ] && for f in "$RAM"/*; do [ -f "$f" ] && grep -qF -- "$CU" "$f" && RAMF+=("$f"); done
  CRED=(); [ -d "$KHO" ] && for c in "$KHO"/*.cred; do [ -f "$c" ] || continue; giai "$c" > "$TAM/x" 2>/dev/null && grep -qF -- "$CU" "$TAM/x" && CRED+=("$c:$(cat "$TAM/ten")"); done; rm -f "$TAM/x"
  THUONG=(); for f in "${THEM[@]}"; do [ -f "$f" ] && [ ! -L "$f" ] && grep -qF -- "$CU" "$f" && THUONG+=("$f"); done
  DV=(); command -v systemctl >/dev/null && mapfile -t DV < <(dv_mang "$CU")
  return 0
}

thay_tep() { python3 -c 'import sys;p,a,b=sys.argv[1:4];s=open(p).read();open(p,"w").write(s.replace(a,b))' "$1" "$CU" "$MOI"; }

thay_het() { # thay trong RAMF + THUONG + CRED; .cred mã hoá lại + giải thử khớp rồi mới thay. Hỏng → exit 1 (chưa đụng thứ gì ngoài kho khoá)
  local f x c n
  for f in "${RAMF[@]}" "${THUONG[@]}"; do thay_tep "$f"; done
  [ ${#RAMF[@]} -eq 0 ] || "$TU/khoa-ram.sh" giu >/dev/null
  for x in "${CRED[@]}"; do c="${x%%:*}"; n="${x##*:}"
    systemd-creds decrypt --name="$n" "$c" "$TAM/c" 2>/dev/null
    grep -qF -- "$CU" "$TAM/c" || { rm -f "$TAM/c"; continue; }   # bản .cred của tệp RAM: khoa-ram giu vừa lưu lại rồi
    thay_tep "$TAM/c"; systemd-creds encrypt --name="$n" "$TAM/c" "$c.moi" 2>/dev/null
    systemd-creds decrypt --name="$n" "$c.moi" - 2>/dev/null | cmp -s - "$TAM/c" || { rm -f "$c.moi" "$TAM/c"; echo "HỎNG: mã hoá lại $c không khớp — dừng"; exit 1; }
    mv "$c.moi" "$c"; rm -f "$TAM/c"
  done
}

khoi_dong_lai() { # DV: dịch vụ oneshot (việc theo lịch, vd etp-dong-bo) KHÔNG restart — restart = chạy lại cả việc và đứng chờ tới 15 phút (04/12/2026); lần chạy kế tự đọc kho khoá
  local u
  for u in "${DV[@]}"; do
    if [ "$(systemctl show -p Type --value "$u")" = oneshot ]; then echo "  bỏ qua $u (oneshot — lần chạy kế tự nhận chuỗi mới)"; continue; fi
    systemctl restart "$u" && echo "  khởi động lại $u: $(sleep 3; systemctl is-active "$u")"
  done
}

con_cu() { # số tệp + tiến trình (mọi tiến trình, kể cả ngoài dịch vụ) còn mang chuỗi cũ
  local f p n=0 t=0
  for f in "${RAMF[@]}" "${THUONG[@]}"; do grep -qF -- "$CU" "$f" && n=$((n+1)); done
  for p in $(ls /proc | grep -E '^[0-9]+$'); do { tr '\0' '\n' < "/proc/$p/environ"; } 2>/dev/null | grep -qF -- "$CU" && t=$((t+1)); done
  echo "tệp còn chuỗi cũ: $n · tiến trình còn mang chuỗi cũ: $t"
}
