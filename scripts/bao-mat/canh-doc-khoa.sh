#!/usr/bin/env bash
# CANH ĐỌC KHOÁ trên box (auditd). Sau sự cố 03/12/2026 (box3 bị chiếm root qua web) phải suy luận
# "khoá có bị đọc không" bằng atime — không chắc được. Từ nay mọi lần ĐỌC tệp khoá đều có dòng nhật ký
# (giờ, tiến trình, pid, uid), và lần đọc ĐÁNG NGỜ báo lên Telegram chủ đề 🔐 Bảo mật qua sổ
# platform_alerts (cty worker/canh-bao.mjs → mail-bao-mat).
#
#   canh-doc-khoa.sh cai        cài luật auditd + timer soi-doc-khoa (5 phút)
#   canh-doc-khoa.sh soi        soi các lần đọc từ lần soi trước, báo cái đáng ngờ
#   canh-doc-khoa.sh xem [giờ]  in các lần đọc khoá N giờ qua (mặc định 24), để tra cứu
#   canh-doc-khoa.sh --kiem-loc   phá thử bộ lọc bằng dòng giả (không báo)
#   canh-doc-khoa.sh --tu-kiem  phá thử: tiến trình từ /dev/shm đọc khoá → phải bị bắt
#
# ĐÁNG NGỜ = (a) tiến trình chạy từ /tmp, /var/tmp, /dev/shm, memfd hoặc tệp đã xoá — đúng kiểu mã
# độc 03/12; hoặc (b) tiến trình của user web-* / examweight (web không bao giờ được đọc kho khoá
# chung — khoá của nó systemd đã nạp sẵn). Đọc bởi root từ cron/ssh là việc thường, chỉ ghi nhật ký.
# KHÔNG đáng ngờ (anh 11/12/2026 "báo lung tung quá"): /usr/bin/node của web-X đọc tệp .env do CHÍNH web-X làm chủ —
# Next.js tự đọc nó mỗi lần khởi động. Tiến trình khác, tệp của app khác, kho khoá chung: vẫn báo.
# Đầu tin phải mang phần PHÂN BIỆT (ai, cái gì): sổ platform_alerts gộp 12 giờ theo 60 ký tự đầu — đầu tin
# giống nhau thì một tin nhầm nuốt luôn tin thật tới sau.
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

# Lọc csv ausearch (stdin) → các lần đọc đáng ngờ. Chủ tệp lấy bằng stat, không liệt kê tay: web mới tự đúng.
loc_ngo() {
  python3 -c '
import sys, csv, os, pwd, re
def chu(p):
    try: return pwd.getpwuid(os.stat(p).st_uid).pw_name
    except Exception: return None
for d in sys.stdin:
    c = next(csv.reader([d]), [])
    if len(c) < 14 or c[1] == "EVENT": continue
    user, tep, exe = c[8], c[12], c[-1].strip()
    la = re.search(r"^/(tmp|var/tmp|dev/shm)/|memfd|\(deleted\)", exe)   # xét TIẾN TRÌNH, không xét tên tệp: grep một bản .env nằm dưới …/tmp/ không phải mã độc
    web = re.match(r"(web-[a-z0-9-]+|examweight)$", user)
    if not la and not web: continue
    if not la and exe == "/usr/bin/node" and re.match(r"/opt/[^/]+/\.env[^/]*$", tep) and chu(tep) == user: continue
    sys.stdout.write(d)
'
}

# Đọc phần nhật ký Postgres (stdin) → mỗi dòng "số lần|user@db|loại|lỗi", gom theo ai + lỗi gì (bỏ giờ, pid).
gom_pg() {
  python3 -c '
import sys, re, collections
n = collections.Counter()
for d in sys.stdin:
    m = re.search(r"\] (\S+@\S+) .*?(?:FATAL|ERROR): +(permission denied for (?:database|table|schema|relation) \S+|password authentication failed)", d)
    if m: n[(m[1], "mk" if m[2].startswith("password") else "quyen", m[2])] += 1
for (ai, loai, loi), k in n.most_common(10): print(k, ai, loai, loi, sep="|")
'
}

# Tệp địa chỉ DB ngoài kho khoá còn giữ mật khẩu cũ của <user> (thử đăng nhập thật) → tên tệp.
tep_mk_cu() {
  local f u
  for f in /root/.*_dburl; do
    [ -f "$f" ] || continue; u=$(cat "$f"); case "$u" in *"://$1:"*) ;; *) continue;; esac
    psql -X "$u" -tAc 'select 1' >/dev/null 2>&1 || echo "$f"
  done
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
    [ "$cu" -le "$co" ] || cu=0
    PG=$(tail -c +$((cu+1)) "$PGLOG" | head -c $((co-cu)) | gom_pg || true)
    while IFS='|' read -r so ai loai loi; do
      [ -n "$so" ] || continue
      if [ "$loai" = mk ]; then
        # Sai mật khẩu lặp lại = gần như luôn là việc của nhà còn cầm mật khẩu cũ: báo MỘT lần mỗi ngày cho mỗi user, kèm tệp phải sửa.
        M="/var/lib/canh-pg-mk.${ai//[^a-zA-Z0-9@_-]/_}"
        [ -z "$(find "$M" -mmin -1440 2>/dev/null)" ] || continue
        T=$(tep_mk_cu "${ai%%@*}" | paste -sd' ' -)
        if [ -n "$T" ]; then GY="Tệp còn giữ mật khẩu cũ: $T — sửa tệp đó."
        else GY="Chưa thấy tệp nào trên box giữ mật khẩu cũ: việc của nhà nối từ máy khác, hoặc ai đó đang dò mật khẩu."; fi
        bao "$ai sai mật khẩu Postgres trên $(hostname): $so lần trong 5 phút qua.
$GY
Báo một lần mỗi ngày tới khi hết."
        touch "$M"
      else
        bao "$ai bị từ chối quyền Postgres trên $(hostname): $loi ($so lần).
Khoá một app mò sang dữ liệu app khác, hoặc việc thật cần cấp quyền — xem ngay."
      fi
    done <<< "$PG"
    stat -c %s "$PGLOG" > "$PGMOC"   # ghi SAU khi thử đăng nhập: lần thử của chính máy canh không bị đếm ở lượt sau
  fi
  TU_LUC=$(cat "$MOC" 2>/dev/null || date -d '-10 min' '+%m/%d/%y %H:%M:%S')
  BAY_GIO=$(date '+%m/%d/%y %H:%M:%S')
  # Không dùng -i: ausearch 4.1 gặp -i + --format csv thì in RỖNG (03/12/2026). csv vẫn có tên user. Không có sự kiện → ausearch trả 1.
  DS=$(LC_ALL=C ausearch --input-logs -k khoa -ts $TU_LUC -te $BAY_GIO --format csv 2>/dev/null || true)
  echo "$BAY_GIO" > "$MOC"
  [ -n "$DS" ] || exit 0
  NGO=$(printf '%s\n' "$DS" | loc_ngo)
  [ -n "$NGO" ] || exit 0
  # Dòng csv của ausearch: ,SYSCALL,ngày,giờ(UTC),số,…,user(9),…,tệp(13),…,tiến trình(cuối) → câu đọc được, giờ VN.
  # Mỗi cặp (ai, tiến trình, tệp) một tin, số lần gộp lại.
  printf '%s\n' "$NGO" | awk -F, '{ k=$9 "|" $NF "|" $13; if (!(k in n)) { cmd="TZ=Asia/Ho_Chi_Minh date -d \"" $3 " " $4 " UTC\" +\"%H:%M %d/%m\""; cmd | getline g[k]; close(cmd) } n[k]++ }
    END { for (k in n) print n[k] "|" g[k] "|" k }' | sort -t'|' -k1,1nr | head -5 | while IFS='|' read -r so gio ai exe tep; do
    bao "${SOI_THU:+[TỰ KIỂM, bỏ qua] }$ai đọc $tep bằng $exe trên $(hostname): $so lần, lần đầu $gio.
Tệp khoá này $ai không có việc gì phải đọc, hoặc tiến trình chạy từ chỗ lạ — xem ngay.
Tra đủ: $TU/canh-doc-khoa.sh xem 24" </dev/null
  done
  ;;
xem)
  # -ts nhận ngày và giờ là HAI tham số (gộp một chuỗi thì ausearch báo lỗi, lệnh in rỗng — 11/12/2026).
  LC_ALL=C ausearch --input-logs -k khoa -ts $(date -d "-${2:-24} hour" '+%m/%d/%y %H:%M:%S') --format csv \
    | awk -F, 'NR>1 { print $3, $4, "UTC", $9, $12, $13, $NF; n++ } END { if (!n) print "không có lần đọc nào" }' | tail -50
  ;;
--kiem-loc)
  # Phá thử bộ lọc, không đụng nhật ký thật và không báo. Chạy trên box (cần chủ tệp thật).
  E=/opt/earns-io/.env.production; U=$(stat -c %U "$E")
  d() { echo ",SYSCALL,12/11/26,06:43:05,1,audit-rule,unset,system,$1,service-acct,opened-file,success,$2,1,file,$3"; }
  k() { local r; r=$(d "$2" "$3" "$4" | loc_ngo | wc -l); [ "$r" = "$1" ] && echo "đạt: $5" || { echo "HỎNG: $5 (ra $r, cần $1)"; exit 1; }; }
  k 0 "$U" "$E" /usr/bin/node "web đọc .env của chính nó → im"
  k 1 "$U" "$E" /usr/bin/cat "đọc .env của chính nó bằng lệnh khác node → báo"
  k 1 "$U" /opt/yieldboard-web/.env /usr/bin/node "web đọc .env của app khác → báo"
  k 1 "$U" /run/khoa/spy.env /usr/bin/node "web đọc kho khoá chung → báo"
  k 1 root /etc/letsencrypt/cloudflare.ini /dev/shm/x "root chạy từ /dev/shm → báo"
  k 1 "$U" "$E" "/dev/shm/node" "node giả ở /dev/shm → báo"
  k 0 root /root/.secrets/x /usr/bin/cat "root đọc việc thường → im"
  k 0 root /tmp/app.env /usr/bin/grep "root grep tệp có tên /tmp/ → im"
  k 1 root /root/.secrets/x "/memfd:x (deleted)" "mã độc chạy từ bộ nhớ → báo"
  R=$(printf '%s\n' '2026-12-11 07:00:01.1 UTC [1] mos2@mos2_prod [unknown] FATAL:  password authentication failed for user "mos2"' \
    '2026-12-11 07:00:02.1 UTC [2] mos2@mos2_prod [unknown] FATAL:  password authentication failed for user "mos2"' \
    '2026-12-11 07:00:03.1 UTC [3] spy@mos2_prod [unknown] FATAL:  permission denied for database "mos2_prod"' | gom_pg | cut -d'|' -f1-3 | paste -sd' ' -)
  [ "$R" = "2|mos2@mos2_prod|mk 1|spy@mos2_prod|quyen" ] && echo "đạt: gom lỗi Postgres theo user" || { echo "HỎNG gom_pg: $R"; exit 1; }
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
*) sed -n 2,22p "$0"; exit 2;;
esac
