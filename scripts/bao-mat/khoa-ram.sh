#!/usr/bin/env bash
# KHOÁ CHỈ NẰM TRONG RAM — tầng A cho các tệp khoá có quá nhiều chỗ đọc thẳng (sự cố box3 03/12/2026).
#
# /opt/earns-marketing-os-v2/.env.production và /root/.secrets/* bị hàng chục script ở nhiều repo / nhiều máy
# đọc thẳng (sed -n 's/^X=//p', grep, readFileSync, open()) — đổi tệp thành bản mã hoá là gãy hết, sửa từng
# chỗ thì sót. Cách ở đây giữ NGUYÊN đường dẫn và định dạng:
#   · trên ổ đĩa chỉ còn bản mã hoá /etc/credstore.encrypted/ram-<tên>.cred (systemd-creds, khoá máy chỉ root)
#   · bản chữ thường nằm ở /run/khoa/<tên> (tmpfs = RAM, mất khi tắt máy), quyền như tệp gốc
#   · đường dẫn cũ là symlink → /run/khoa/<tên>: mọi chỗ đọc vẫn chạy y nguyên
#   · khởi động máy: unit khoa-ram (chạy trước mọi dịch vụ) giải lại vào RAM
# Copy ổ đĩa / bản sao lưu / lỡ rsync thư mục app đi đâu → chỉ được bản mã hoá + một symlink trỏ vào RAM.
# (Kẻ có root trên máy ĐANG CHẠY vẫn đọc được — đó là giới hạn của mọi cách, xem tầng B/D.)
#
#   khoa-ram.sh dua <tệp>   đưa một tệp vào chế độ RAM (mã hoá, thử giải ngược khớp rồi mới thay)
#   khoa-ram.sh mo-het      (unit khi khởi động) giải mọi tệp trong danh sách vào RAM, dựng lại symlink
#   khoa-ram.sh giu         (timer 5 phút) ai sửa khoá thì lưu bản mã hoá theo; ai `sed -i` làm mất symlink
#                           (sed -i ghi tệp mới thay symlink → khoá chữ thường nằm lại trên ổ) thì thu về RAM
#   khoa-ram.sh tra <tệp>   trả tệp về chữ thường trên ổ như cũ
#   khoa-ram.sh ds          danh sách + trạng thái
#   khoa-ram.sh --tu-kiem   phá thử trên tệp giả: dua → sed -i → giu → mo-het (như khởi động lại) → tra
set -euo pipefail
KHO=/etc/credstore.encrypted; RAM=/run/khoa; DS=/etc/khoa-ram.list
mkdir -p "$KHO"; chmod 700 "$KHO"
ten() { printf 'ram-%s' "$(printf '%s' "$1" | sed -E 's#^/##; s#[^A-Za-z0-9._-]+#-#g')"; }
ram_dir() { mkdir -p "$RAM"; chmod 711 "$RAM"; mountpoint -q /run || { echo "/run không phải tmpfs — dừng" >&2; exit 1; }; }

ma_hoa() { # ma_hoa <nguồn chữ thường> <tên> → ghi .cred (ghi .moi, thử giải khớp rồi mới thay)
  local src="$1" n="$2" c="$KHO/$2.cred"
  systemd-creds encrypt --name="$n" "$src" "$c.moi" 2>/dev/null
  systemd-creds decrypt --name="$n" "$c.moi" - 2>/dev/null | cmp -s - "$src" || { rm -f "$c.moi"; echo "giải thử $n KHÔNG khớp" >&2; return 1; }
  mv "$c.moi" "$c"
}
nap_ram() { # nap_ram <tệp gốc> : giải .cred → /run/khoa/<tên> (giữ quyền/chủ đã ghi trong danh sách)
  local f="$1" n; n=$(ten "$f"); local m u
  read -r m u < <(awk -v f="$f" '$1==f {print $2, $3}' "$DS")
  systemd-creds decrypt --name="$n" "$KHO/$n.cred" "$RAM/$n.tam" 2>/dev/null
  chmod "${m:-600}" "$RAM/$n.tam"; chown "${u:-root:root}" "$RAM/$n.tam"; mv "$RAM/$n.tam" "$RAM/$n"
  [ -L "$f" ] && [ "$(readlink "$f")" = "$RAM/$n" ] || ln -sfn "$RAM/$n" "$f"
}

case "${1:-}" in
dua)
  f=$(realpath -s "${2:?thiếu tệp}"); [ -f "$f" ] && [ ! -L "$f" ] || { echo "$f không phải tệp thường (đã ở RAM?)"; exit 1; }
  ram_dir; n=$(ten "$f")
  # Tệp có ACL (quyền đọc riêng cho user web, vd khoá DKIM earns-io) — chép sang RAM mất ACL → dịch vụ mất quyền đọc.
  getfacl -cs "$f" 2>/dev/null | grep -q . && { echo "BỎ QUA $f: có ACL riêng (cấp quyền bằng chay-user-rieng) — giữ trên ổ"; exit 0; }
  ma_hoa "$f" "$n"
  grep -q "^$f " "$DS" 2>/dev/null || echo "$f $(stat -c '%a %U:%G' "$f")" >> "$DS"; chmod 600 "$DS"
  cp -p "$f" "$RAM/$n"
  ln -sfn "$RAM/$n" "$f.ram-tam" && mv -T "$f.ram-tam" "$f"     # thay tệp bằng symlink một nhịp (rename nguyên tử)
  cmp -s "$f" "$RAM/$n" && echo "OK $f → RAM ($RAM/$n), trên ổ chỉ còn $KHO/$n.cred"
  ;;
mo-het)
  ram_dir; [ -f "$DS" ] || exit 0
  while read -r f _; do [ -n "$f" ] && nap_ram "$f" && echo "giải $f"; done < "$DS"
  ;;
giu)
  [ -f "$DS" ] || exit 0
  while read -r f m u; do [ -n "$f" ] || continue; n=$(ten "$f")
    if [ -f "$f" ] && [ ! -L "$f" ]; then          # ai đó ghi đè symlink (sed -i, cp, cat > mới) → bản mới là sự thật
      cp -p "$f" "$RAM/$n.tam" && mv "$RAM/$n.tam" "$RAM/$n"; ln -sfn "$RAM/$n" "$f.ram-tam" && mv -T "$f.ram-tam" "$f"
      echo "thu về RAM: $f (bị ghi đè thành tệp thường)"
    fi
    [ -f "$RAM/$n" ] || { [ -f "$KHO/$n.cred" ] && nap_ram "$f"; continue; }
    systemd-creds decrypt --name="$n" "$KHO/$n.cred" - 2>/dev/null | cmp -s - "$RAM/$n" || { ma_hoa "$RAM/$n" "$n" && echo "lưu bản sửa: $f"; }
  done < "$DS"
  ;;
tra)
  f=$(realpath -s "${2:?thiếu tệp}"); n=$(ten "$f"); [ -L "$f" ] || { echo "$f không ở chế độ RAM"; exit 1; }
  cp -p "$RAM/$n" "$f.tra-tam" 2>/dev/null || systemd-creds decrypt --name="$n" "$KHO/$n.cred" "$f.tra-tam"
  read -r m u < <(awk -v f="$f" '$1==f {print $2, $3}' "$DS"); chmod "${m:-600}" "$f.tra-tam"; chown "${u:-root:root}" "$f.tra-tam"
  mv -T "$f.tra-tam" "$f"; sed -i "\#^$f #d" "$DS"; echo "đã trả $f về chữ thường trên ổ"
  ;;
ds) [ -f "$DS" ] && while read -r f m u; do n=$(ten "$f"); printf '%s  %s  ram:%s  cred:%s\n' "$f" "$([ -L "$f" ] && echo symlink || echo TỆP-THƯỜNG)" "$([ -f "$RAM/$n" ] && echo có || echo THIẾU)" "$([ -f "$KHO/$n.cred" ] && echo có || echo THIẾU)"; done < "$DS";;
cai)
  cat > /etc/systemd/system/khoa-ram.service <<EOF
[Unit]
Description=Khoa RAM - giai tep khoa vao /run/khoa truoc moi dich vu (mos2 scripts/bao-mat/khoa-ram.sh)
DefaultDependencies=no
After=local-fs.target
Before=sysinit.target network-pre.target
[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=$(realpath "$0") mo-het
[Install]
WantedBy=sysinit.target
EOF
  systemctl daemon-reload; systemctl enable khoa-ram.service >/dev/null 2>&1; echo "đã cài unit khoa-ram (chạy lúc khởi động)"
  ;;
--tu-kiem)
  T=/root/.khoa-ram-thu-$$; printf 'A=1\nB=hai\n' > "$T"; chmod 640 "$T"
  bak=$(mktemp); cp -p "$DS" "$bak" 2>/dev/null || : > "$bak"
  "$0" dua "$T" >/dev/null; [ -L "$T" ] && grep -q '^B=hai' "$T" || { echo "HỎNG: dua"; exit 1; }
  sed -i 's/^A=1/A=2/' "$T"; [ -L "$T" ] && { echo "HỎNG: sed -i không phá symlink như dự tính?"; exit 1; }
  "$0" giu >/dev/null; [ -L "$T" ] && grep -q '^A=2' "$T" || { echo "HỎNG: giu không thu về RAM"; exit 1; }
  rm -f "$RAM/$(ten "$T")"; "$0" mo-het >/dev/null; grep -q '^A=2' "$T" || { echo "HỎNG: mo-het (như khởi động lại) mất bản sửa"; exit 1; }
  [ "$(stat -L -c %a "$T")" = 640 ] || { echo "HỎNG: mất quyền tệp"; exit 1; }
  "$0" tra "$T" >/dev/null; [ ! -L "$T" ] && grep -q '^A=2' "$T" || { echo "HỎNG: tra"; exit 1; }
  rm -f "$T" "$KHO/$(ten "$T").cred" "$RAM/$(ten "$T")"; cp -p "$bak" "$DS"; rm -f "$bak"
  echo "TỰ KIỂM ĐẠT: dua → sed -i → giu → khởi động lại → tra"
  ;;
*) sed -n 2,22p "$0"; exit 2;;
esac
