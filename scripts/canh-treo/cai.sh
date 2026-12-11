#!/usr/bin/env bash
# Cài / cập nhật bộ canh treo trên máy chủ (chạy TRÊN máy chủ, bằng root):  bash scripts/canh-treo/cai.sh
# Chép mã ra /usr/local/lib (không chạy từ thư mục app: app lên bản hỏng thì bộ canh vẫn sống).
# Gỡ: systemctl disable --now canh-treo; từng user DB: alter role <user> reset statement_timeout
set -euo pipefail
TU=$(cd "$(dirname "$0")" && pwd)
python3 "$TU/canh-treo.py" tu-kiem
install -D -m 755 "$TU/canh-treo.py" /usr/local/lib/canh-treo/canh-treo.py
ln -sfn /usr/local/lib/canh-treo/canh-treo.py /usr/local/bin/canh-treo
cat > /etc/systemd/system/canh-treo.service <<'EOF'
[Unit]
Description=Canh treo - bo chong treo doc lap cua may chu (mos2 scripts/canh-treo)
After=network.target
StartLimitIntervalSec=0
[Service]
Type=notify
NotifyAccess=main
# bộ canh tự đứng quá 3 phút thì systemd khởi động lại nó
WatchdogSec=180
ExecStart=/usr/bin/python3 -u /usr/local/lib/canh-treo/canh-treo.py chay
Restart=always
RestartSec=5
# máy nghẽn thì bộ canh vẫn phải được chạy trước, và không bị giết khi hết RAM
Nice=-15
CPUWeight=1000
OOMScoreAdjust=-1000
MemoryMax=200M
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable canh-treo >/dev/null 2>&1
systemctl restart canh-treo
# LỚP DƯỚI CÙNG trong Postgres: mọi user app (không phải postgres), một câu tối đa 10 phút. Migration cần lâu hơn thì tự đặt: set statement_timeout = 0
runuser -u postgres -- psql -X -qtAc "select rolname from pg_roles where rolcanlogin and not rolsuper" postgres | while read -r u; do
  runuser -u postgres -- psql -X -qc "alter role \"$u\" set statement_timeout = '10min'" postgres </dev/null
done
systemctl is-active canh-treo
