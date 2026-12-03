#!/usr/bin/env bash
# ĐO BẢNG MỖI APP DÙNG — bước trước khi tách user Postgres cho nhóm lõi mos2 (web / cty / etp2 / studio…) (04/12/2026).
#
# Nhóm lõi chạy chung user `mos2` (chủ cả mos2_prod, gồm vault platform_accounts) và đụng hàng trăm bảng; đoán danh sách bảng
# rồi cấp quyền là làm gãy việc đang chạy tiền (ETP). Nên ĐO trước:
#   · pgaudit nạp trong Postgres, bật CHỈ cho mos2@mos2_prod: ghi mỗi lần đọc/ghi một bảng (tên bảng + kiểu), KHÔNG ghi câu lệnh
#   · mỗi dịch vụ mang tên app trên kết nối (drop-in ten-app.conf: Environment=PGAPPNAME=<tên>), log_line_prefix có %a
#   · script này đọc nhật ký Postgres → bảng: app · READ/WRITE · bảng · số lần. Không tiến trình nền: chạy tay khi cần.
#
#   pg-do-bang.sh                 tổng hợp mọi tệp nhật ký Postgres còn giữ (kể cả .gz đã xoay)
#   pg-do-bang.sh <app>           chỉ một app → in sẵn dòng lệnh pg-user-rieng.sh (ghi = bảng có WRITE, doc: = chỉ READ)
#   pg-do-bang.sh --tat           tắt ghi pgaudit cho mos2 (xong đo) — thư viện vẫn nạp, không cần khởi động lại Postgres
# Tên app "(trống)"/psql/postgres.js = script chạy theo lịch / tay bằng .env.production (cron, timer, deploy) — không thuộc dịch vụ nào.
set -euo pipefail
LOG=/var/log/postgresql/postgresql-18-main.log

if [ "${1:-}" = --tat ]; then
  sudo -u postgres psql -X -d mos2_prod -tAc "alter role mos2 in database mos2_prod reset pgaudit.log" >/dev/null
  echo "đã tắt pgaudit cho mos2@mos2_prod (kết nối mới không ghi nữa)"; exit 0
fi

doc() { for f in $(ls -tr ${LOG}* 2>/dev/null); do case "$f" in *.gz) zcat "$f";; *) cat "$f";; esac; done; }
# dòng: <ngày> <giờ> UTC [pid] mos2@mos2_prod <app> LOG:  AUDIT: SESSION,1,1,READ,SELECT,TABLE,public.x,<not logged>,<not logged>
BANG=$(doc | grep 'AUDIT: SESSION' | awk '{
  app=$6; if (app=="LOG:") app="(trống)";
  split($0, a, "AUDIT: SESSION,"); split(a[2], f, ",");
  if (f[5]=="TABLE" || f[5]=="VIEW" || f[5]=="MATERIALIZED VIEW") print app "\t" f[3] "\t" f[6]
}' | sort | uniq -c | awk '{print $2"\t"$3"\t"$4"\t"$1}')

if [ -n "${1:-}" ]; then
  A="$1"; R=$(printf '%s\n' "$BANG" | awk -F'\t' -v a="$A" '$1==a')
  [ -n "$R" ] || { echo "không có dòng nào của app '$A' — tên app: $(printf '%s\n' "$BANG" | cut -f1 | sort -u | tr '\n' ' ')"; exit 1; }
  GHI=$(printf '%s\n' "$R" | awk -F'\t' '$2=="WRITE"{print $3}' | sort -u)
  DOC=$(printf '%s\n' "$R" | awk -F'\t' '$2=="READ"{print $3}' | sort -u | grep -vxF -f <(printf '%s\n' "$GHI") || true)
  echo "app $A: ghi $(printf '%s\n' "$GHI" | grep -c . || true) bảng · chỉ đọc $(printf '%s\n' "$DOC" | grep -c . || true) bảng"
  echo "$(dirname "$0")/pg-user-rieng.sh mos2_$(echo "$A" | tr - _) mos2_prod $(printf '%s\n' "$GHI" | sed 's/^public\.//' | tr '\n' ' ')$(printf '%s\n' "$DOC" | sed '/^$/d; s/^public\.//; s/^/doc:/' | tr '\n' ' ')"
  exit 0
fi
echo "khoảng đo: $(doc | grep -m1 'AUDIT: SESSION' | cut -c1-16) → $(doc | grep 'AUDIT: SESSION' | tail -1 | cut -c1-16) UTC"
printf '%s\n' "$BANG" | awk -F'\t' '{n[$1]++; if($2=="WRITE")w[$1]++} END{for(a in n) printf "%-16s %4d bảng (%d có ghi)\n", a, n[a], w[a]}' | sort
