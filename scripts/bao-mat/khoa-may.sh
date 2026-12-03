#!/usr/bin/env bash
# KHOÁ MÁY CỦA BOX3 KHÔNG NẰM TRÊN Ổ BOX3 (anh chốt 03/12/2026: box1 chính, box2 rồi iMac dự phòng).
#
# Mọi khoá trên box3 mã hoá bằng systemd-creds với một khoá máy (/var/lib/systemd/credential.secret).
# Khoá máy nằm trên ổ thì ai lấy được trọn ổ box3 vẫn giải được. Ở đây:
#   · trên ổ box3 chỉ còn một tệp RỖNG giữ chỗ; khoá thật nằm trong RAM /run/khoa-may/ và được gắn
#     (mount --bind) đè lên đúng đường dẫn — systemd không đọc khoá qua symlink (thử 03/12: pid1 trả 0 dòng),
#     nhưng đọc qua bind mount được (khoá sai gắn đè → 0 dòng, khoá đúng → 16 dòng).
#   · box1, box2, iMac giữ bản sao (box1/box2: mã hoá bằng khoá máy CỦA CHÍNH NÓ; iMac: tệp 600).
#     Mỗi máy chạy `gui` theo lịch: box3 thiếu khoá thì gửi vào RAM của box3. box1 gửi ngay; box2 chỉ gửi
#     khi box3 đã lên quá 3 phút mà vẫn thiếu; iMac khi quá 6 phút → box1 là chính, hai máy kia đỡ.
#   · box3 khởi động: unit khoa-may đứng CHỜ khoá tới (ssh vẫn lên để nhận), gắn khoá, giải các tệp khoá
#     vào RAM (khoa-ram mo-het) — các dịch vụ dùng khoá được xếp chạy SAU unit này.
#   · Cả ba máy cùng sập lúc box3 khởi động lại → box3 đứng chờ (dịch vụ chưa lên, heartbeat im →
#     box-monitor báo). Gỡ tay: chép khoá từ một bản sao vào /run/khoa-may/credential.secret.
#
# Trên box3:   khoa-may.sh doi <sha>      dời khoá máy khỏi ổ (sha = đã so khớp ở cả 3 bản sao)
#              khoa-may.sh cho            (unit lúc khởi động) chờ khoá → gắn → giải tệp khoá
#              khoa-may.sh cai            cài unit khoa-may + xếp các dịch vụ dùng khoá chạy sau nó
#              khoa-may.sh tinh-trang
# Trên máy đỡ: khoa-may.sh gui <giây-chờ> gửi khoá nếu box3 thiếu (lịch chạy mỗi 1–3 phút)
#              khoa-may.sh giu-ban <tệp-khoá>   cất bản sao (box1/box2 mã hoá bằng khoá máy của nó)
#              khoa-may.sh kiem-ban     in sha256 bản sao (để box3 so)
set -euo pipefail
BOX3=root@167.233.241.16
RAMK=/run/khoa-may/credential.secret; DIA=/var/lib/systemd/credential.secret
TU=$(cd "$(dirname "$0")" && pwd)
la_mac() { [ "$(uname)" = Darwin ]; }
BAN() { if la_mac; then echo "$HOME/.secrets/box3-credential.secret"; else echo /root/.khoa-may/box3.cred; fi; }
doc_ban() { if la_mac; then cat "$(BAN)"; else systemd-creds decrypt --name=box3 "$(BAN)" - 2>/dev/null; fi; }
sha() { if la_mac; then shasum -a 256 | cut -c1-64; else sha256sum | cut -c1-64; fi; }

case "${1:-}" in
giu-ban)   # máy đỡ: cất bản sao từ tệp (đọc xong xoá tệp nguồn tạm)
  src="${2:?thiếu tệp}"
  if la_mac; then mkdir -p "$HOME/.secrets"; chmod 700 "$HOME/.secrets"; (umask 077; cp "$src" "$(BAN)"); chmod 600 "$(BAN)"
  else mkdir -p /root/.khoa-may; chmod 700 /root/.khoa-may; systemd-creds encrypt --name=box3 "$src" "$(BAN)" 2>/dev/null; fi
  rm -f "$src"; echo "đã cất bản sao: $(BAN) · sha $(doc_ban | sha | cut -c1-12)"
  ;;
kiem-ban) doc_ban | sha ;;
gui)       # máy đỡ: gửi khoá nếu box3 thiếu và đã lên quá <giây-chờ>
  CHO="${2:-0}"
  TT=$(ssh -o BatchMode=yes -o ConnectTimeout=8 "$BOX3" 'cut -d. -f1 /proc/uptime; [ -s /run/khoa-may/credential.secret ] && echo CO || echo THIEU' 2>/dev/null) || exit 0
  UP=$(echo "$TT" | head -1); CO=$(echo "$TT" | tail -1)
  [ "$CO" = THIEU ] || exit 0
  [ "${UP:-0}" -ge "$CHO" ] || { echo "box3 thiếu khoá, mới lên ${UP}s — chờ máy trước (ngưỡng ${CHO}s)"; exit 0; }
  doc_ban | ssh -o BatchMode=yes "$BOX3" 'umask 077; mkdir -p /run/khoa-may; cat > /run/khoa-may/.tam && [ -s /run/khoa-may/.tam ] && mv /run/khoa-may/.tam /run/khoa-may/credential.secret'
  echo "$(date '+%F %T') đã gửi khoá máy sang box3 (box3 lên ${UP}s) từ $(hostname)"
  ;;
cho)       # box3 lúc khởi động
  mkdir -p /run/khoa-may; chmod 700 /run/khoa-may
  n=0; until [ -s "$RAMK" ]; do [ $((n % 12)) = 0 ] && echo "chờ khoá máy từ box1 / box2 / iMac… (${n}x5s)"; n=$((n+1)); sleep 5; done
  chmod 400 "$RAMK"
  findmnt "$DIA" >/dev/null 2>&1 || mount --bind "$RAMK" "$DIA"
  echo "đã gắn khoá máy"; "$TU/khoa-ram.sh" mo-het
  ;;
doi)       # box3: dời khoá khỏi ổ — chỉ khi đủ 3 bản sao giải ra đúng
  [ -s "$DIA" ] && ! findmnt "$DIA" >/dev/null 2>&1 || { echo "khoá máy đã không còn trên ổ (hoặc đang gắn)"; exit 1; }
  # box3 không tới được iMac (không Tailscale) → việc so 3 bản sao làm từ iMac trước, rồi gọi kèm sha đã so.
  GOC=$(sha < "$DIA"); [ "${2:-}" = "$GOC" ] || { echo "cần: khoa-may.sh doi <sha256 đã so khớp ở cả box1, box2, iMac> (sha hiện tại ${GOC:0:12}…)"; exit 1; }
  mkdir -p /run/khoa-may; chmod 700 /run/khoa-may; cp "$DIA" "$RAMK"; chmod 400 "$RAMK"
  shred -u "$DIA"; : > "$DIA"; chmod 400 "$DIA"          # tệp rỗng giữ chỗ cho bind mount
  mount --bind "$RAMK" "$DIA"
  N=$(systemd-run --wait --pipe --quiet -p LoadCredentialEncrypted=env:/etc/credstore.encrypted/examweight.cred /usr/local/sbin/chay-voi-khoa /usr/bin/env 2>/dev/null | wc -l)
  [ "$N" -gt 5 ] && echo "OK: khoá máy chỉ còn trong RAM (gắn đè $DIA), giải thử được" || echo "CẢNH BÁO: giải thử hỏng — khoá ở $RAMK, kiểm ngay"
  ;;
cai)       # box3
  cat > /etc/systemd/system/khoa-may.service <<EOF
[Unit]
Description=Khoa may - cho box1/box2/iMac gui khoa may vao RAM roi giai tep khoa (mos2 scripts/bao-mat/khoa-may.sh)
After=network-online.target
Wants=network-online.target
[Service]
Type=oneshot
RemainAfterExit=yes
TimeoutStartSec=infinity
ExecStart=$TU/khoa-may.sh cho
[Install]
WantedBy=multi-user.target
EOF
  systemctl disable khoa-ram.service >/dev/null 2>&1 || true     # khoa-ram mo-het giờ chạy trong khoa-may (cần khoá máy trước)
  # Xếp mọi dịch vụ dùng khoá (EnvironmentFile trỏ vào tệp RAM / LoadCredentialEncrypted) chạy SAU khoa-may.
  n=0; for u in $(systemctl list-unit-files --type=service --no-legend | awk '{print $1}' | grep -v '@'); do
    case "$u" in run-*|khoa-may.service|ssh.service|sshd.service|systemd-*|networking.service|cloud-*|ufw.service|auditd.service) continue;; esac
    # Đọc CẢ unit + drop-in (systemctl cat): `systemctl show -p LoadCredentialEncrypted` trả rỗng, và dịch vụ đã
    # mã hoá có EnvironmentFile= bị xoá — lần đầu sót đúng 9 dịch vụ dùng khoá mã hoá (03/12/2026).
    systemctl cat "$u" 2>/dev/null | grep -vE '^#' | grep -qE 'LoadCredentialEncrypted|EnvironmentFile=.*(\.env|secrets|/etc/khoa)|/root/\.secrets|\.env\.production' || continue
    mkdir -p "/etc/systemd/system/$u.d"
    printf '# Sinh bởi khoa-may.sh — chờ khoá máy (box3 03/12/2026)\n[Unit]\nAfter=khoa-may.service\nWants=khoa-may.service\n' > "/etc/systemd/system/$u.d/cho-khoa-may.conf"; n=$((n+1))
  done
  systemctl daemon-reload; systemctl enable khoa-may.service >/dev/null 2>&1
  echo "đã cài khoa-may · $n dịch vụ xếp chạy sau nó"
  ;;
tinh-trang)
  echo "trên ổ: $(stat -c %s "$DIA" 2>/dev/null) byte $(findmnt -n "$DIA" >/dev/null 2>&1 && echo '(đang gắn khoá RAM)')"
  echo "RAM: $([ -s "$RAMK" ] && echo 'có khoá' || echo 'THIẾU')"; systemctl is-enabled khoa-may.service 2>/dev/null
  ;;
*) sed -n 2,27p "$0"; exit 2;;
esac
