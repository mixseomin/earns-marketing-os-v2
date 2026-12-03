#!/usr/bin/env bash
# CANH ĐỌC KHOÁ trên box (auditd). Sau sự cố 03/12/2026 (box3 bị chiếm root qua web) phải suy luận
# "khoá có bị đọc không" bằng atime — không chắc được. Từ nay mọi lần ĐỌC tệp khoá đều có dòng nhật ký
# (giờ, tiến trình, pid, uid), và lần đọc ĐÁNG NGỜ báo lên Telegram chủ đề 🔐 Bảo mật qua sổ
# platform_alerts (cty worker/canh-bao.mjs → mail-bao-mat).
#
#   canh-doc-khoa.sh cai        cài luật auditd + timer soi-doc-khoa (5 phút)
#   canh-doc-khoa.sh soi        soi các lần đọc từ lần soi trước, báo cái đáng ngờ
#   canh-doc-khoa.sh xem [giờ]  in các lần đọc khoá N giờ qua (mặc định 24), để tra cứu
#   canh-doc-khoa.sh --tu-kiem  phá thử: tiến trình từ /dev/shm đọc khoá → phải bị bắt
#
# ĐÁNG NGỜ = (a) tiến trình chạy từ /tmp, /var/tmp, /dev/shm, memfd hoặc tệp đã xoá — đúng kiểu mã
# độc 03/12; hoặc (b) tiến trình của user web-* / examweight (web không bao giờ được đọc kho khoá
# chung — khoá của nó systemd đã nạp sẵn). Đọc bởi root từ cron/ssh là việc thường, chỉ ghi nhật ký.
set -euo pipefail
KHOA=(/root/.secrets /etc/khoa /run/khoa /run/khoa-may /etc/credstore.encrypted /var/lib/systemd/credential.secret
      /etc/letsencrypt/cloudflare.ini /etc/letsencrypt/cloudflare.ini.global-20261203 /etc/examweight.mail.env /etc/examweight.dkim.pem /opt/earns-io-secret
      /opt/earns-marketing-os-v2/.env.production /opt/adfond/.env.production /opt/earns-io/.env.production
      /opt/yieldboard-web/.env /opt/dantranh/.env /opt/hotel-arb/.env /root/steamsolo/.env /root/steamsolo/.env.local)
MOC=/var/lib/canh-doc-khoa.moc   # ngày kiểu mm/dd/yy: ausearch dưới LC_ALL=C chỉ nhận năm 2 chữ số
TU=$(cd "$(dirname "$0")" && pwd)

luat() {
  for p in "${KHOA[@]}"; do [ -e "$p" ] && echo "-w $p -p r -k khoa"; done
  # /root/.ssh: chỉ canh KHOÁ RIÊNG. Canh cả thư mục thì mỗi lần ssh vào (sshd đọc authorized_keys,
  # ~45 nghìn lần/ngày) là một dòng — nhật ký đầy trong vài giờ, dòng thật bị đẩy trôi.
  for k in /root/.ssh/id_* /root/.ssh/*_deploy; do case "$k" in *.pub) ;; *) [ -f "$k" ] && echo "-w $k -p r -k khoa";; esac; done
}

# Ghi một dòng vào sổ platform_alerts → mail-bao-mat đưa lên Telegram 🔐 Bảo mật.
bao() {
  echo "$1"
  ( set -a; . /opt/earns-marketing-os-v2/.env.production; set +a; cd /opt/cty
    printf '%s' "{\"loai\":\"canh_bao\",\"platform\":\"$(hostname)\",\"may\":\"$(hostname)\",\"noi_dung\":$(printf '%s' "$1" | python3 -c 'import json,sys;print(json.dumps(sys.stdin.read()))'),\"nguon\":\"soi-doc-khoa\"}" \
      | node worker/canh-bao.mjs ghi ) || echo "KHÔNG ghi được sổ cảnh báo — xem lỗi ở trên"
}

case "${1:-}" in
cai)
  luat > /etc/audit/rules.d/khoa.rules
  # Giữ đủ lâu để tra lại sau sự cố: 8 tệp × 50 MB (mặc định 5 × 8 MB chỉ đủ vài giờ).
  sed -i -E 's/^max_log_file *=.*/max_log_file = 50/; s/^num_logs *=.*/num_logs = 8/' /etc/audit/auditd.conf
  systemctl kill -s HUP auditd 2>/dev/null || true
  augenrules --load >/dev/null
  cat > /etc/systemd/system/soi-doc-khoa.service <<EOF
[Unit]
Description=Soi doc khoa - bao lan doc tep khoa dang ngo len Telegram Bao mat (mos2 scripts/bao-mat)
[Service]
Type=oneshot
ExecStart=$TU/canh-doc-khoa.sh soi
EOF
  cat > /etc/systemd/system/soi-doc-khoa.timer <<EOF
[Unit]
Description=Soi doc khoa moi 5 phut
[Timer]
OnBootSec=2min
OnUnitActiveSec=5min
[Install]
WantedBy=timers.target
EOF
  systemctl daemon-reload; systemctl enable --now soi-doc-khoa.timer >/dev/null
  echo "đã cài: $(auditctl -l | grep -c -- '-k khoa') luật canh · timer $(systemctl is-active soi-doc-khoa.timer)"
  ;;
soi)
  # Giữ tệp khoá chế độ RAM: lưu bản sửa vào .cred, thu về RAM tệp bị `sed -i` ghi đè (khoa-ram.sh).
  "$TU/khoa-ram.sh" giu || echo "khoa-ram giu lỗi"
  # Dịch vụ có rào (rao-root.sh) bị chặn ghi → kêu ngay: hoặc là kẻ lạ thử bám trụ, hoặc rào chặn oan một việc thật.
  RAO=$("$TU/rao-root.sh" soi 2>/dev/null || true)
  [ -z "$RAO" ] || bao "Rào chặn một lần ghi trên $(hostname) (kẻ lạ thử bám trụ, hoặc rào chặn oan việc thật — xem ngay):
$RAO
Gỡ rào nếu chặn oan: $TU/rao-root.sh --go <unit>"
  # Postgres: mỗi DB chỉ chủ của nó CONNECT được (thu quyền PUBLIC 03/12/2026). Bị từ chối / sai mật khẩu = có thứ
  # cầm khoá một app mò sang DB khác, hoặc một việc thật cần cấp quyền. Đọc phần nhật ký mới từ lần soi trước.
  PGLOG=$(ls -t /var/log/postgresql/postgresql-*-main.log 2>/dev/null | head -1)
  if [ -n "$PGLOG" ]; then
    PGMOC=/var/lib/canh-pg.moc; co=$(stat -c %s "$PGLOG"); cu=$(cat "$PGMOC" 2>/dev/null || echo "$co")
    [ "$cu" -le "$co" ] || cu=0; echo "$co" > "$PGMOC"
    PG=$(tail -c +$((cu+1)) "$PGLOG" | head -c $((co-cu)) | grep -E 'permission denied for (database|table|schema|relation)|password authentication failed' | sort | uniq -c | head -5 | cut -c1-220 || true)
    [ -z "$PG" ] || bao "Postgres trên $(hostname) từ chối truy cập (khoá một app mò sang DB khác, hoặc việc thật cần cấp quyền):
$PG"
  fi
  TU_LUC=$(cat "$MOC" 2>/dev/null || date -d '-10 min' '+%m/%d/%y %H:%M:%S')
  BAY_GIO=$(date '+%m/%d/%y %H:%M:%S')
  # Không dùng -i: ausearch 4.1 gặp -i + --format csv thì in RỖNG (03/12/2026). csv vẫn có tên user. Không có sự kiện → ausearch trả 1.
  DS=$(LC_ALL=C ausearch --input-logs -k khoa -ts $TU_LUC -te $BAY_GIO --format csv 2>/dev/null || true)
  echo "$BAY_GIO" > "$MOC"
  [ -n "$DS" ] || exit 0
  NGO=$(printf '%s\n' "$DS" | awk -F, 'NR>1 && ($0 ~ /\/(tmp|var\/tmp|dev\/shm)\/|memfd|\(deleted\)/ || $0 ~ /,(web-[a-z0-9-]+|examweight),/)' | head -20)
  [ -n "$NGO" ] || exit 0
  # Dòng csv của ausearch: ,SYSCALL,ngày,giờ(UTC),số,…,user(9),…,tệp(13),…,tiến trình(cuối) → câu đọc được, giờ VN.
  DONG=$(printf '%s\n' "$NGO" | head -5 | awk -F, '{ cmd="TZ=Asia/Ho_Chi_Minh date -d \"" $3 " " $4 " UTC\" +\"%H:%M %d/%m\""; cmd | getline g; close(cmd)
    printf "· %s — %s đọc %s (user %s)\n", g, $NF, $13, $9 }')
  TIN="${SOI_THU:+[TỰ KIỂM, bỏ qua] }Có tiến trình lạ đọc tệp khoá trên $(hostname): $(printf '%s\n' "$NGO" | wc -l) lần.
$DONG
Tra đủ: $TU/canh-doc-khoa.sh xem 24"
  bao "$TIN"
  ;;
xem)
  LC_ALL=C ausearch --input-logs -k khoa -ts "$(date -d "-${2:-24} hour" '+%m/%d/%y %H:%M:%S')" --format csv 2>/dev/null \
    | awk -F, 'NR>1{print}' | cut -c1-240 | tail -50
  ;;
--tu-kiem)
  # Phá thử thật: chép cat vào /dev/shm (đúng chỗ mã độc 03/12 nằm), đọc một tệp khoá, rồi soi.
  # Chép bash (cat của Ubuntu là coreutils gộp, chép ra tên khác thì không chạy); dùng `read` có sẵn của bash
  # để chính tiến trình nằm ở /dev/shm mở tệp khoá.
  B=/dev/shm/.thu-canh-khoa-$$; cp /bin/bash "$B"
  "$B" -c 'read -r _ < /etc/letsencrypt/cloudflare.ini'; rm -f "$B"; sleep 1
  OUT=$(LC_ALL=C ausearch --input-logs -k khoa -ts recent --format csv 2>/dev/null | grep -c '/dev/shm/' || true)
  [ "$OUT" -ge 1 ] && echo "TỰ KIỂM ĐẠT: lần đọc từ /dev/shm đã vào nhật ký ($OUT dòng)" || { echo "TỰ KIỂM HỎNG: không bắt được"; exit 1; }
  ;;
*) sed -n 2,15p "$0"; exit 2;;
esac
