#!/usr/bin/env bash
# MỖI APP MỘT USER POSTGRES, CHỈ THẤY ĐÚNG BẢNG CỦA NÓ (sự cố box3 03/12/2026).
#
# mos2_prod có cả vault tài khoản (platform_accounts…), mà 8 dịch vụ cùng vào bằng user `mos2` — chủ toàn DB.
# Một lỗ ở web nhỏ (shop mellowstep mở ra internet) = đọc được cả vault. Ở đây tạo user riêng cho một app:
#   · chỉ SELECT/INSERT/UPDATE/DELETE trên các bảng khớp mẫu tên (LIKE), + dùng sequence của chúng
#   · không sở hữu gì, không tạo/xoá bảng; bảng khác → "permission denied" (canh-doc-khoa soi báo Telegram)
#   · bảng MỚI khớp mẫu (migration của mos2 tạo) tự được cấp quyền qua event trigger — không ai phải nhớ
#   · mật khẩu ngẫu nhiên, URL cất ở /root/.secrets/pg-<user>.env (DATABASE_URL=…) rồi đưa vào chế độ RAM
#
#   pg-user-rieng.sh <user> <db> <mẫu-bảng>…      vd: pg-user-rieng.sh mos2_store mos2_prod 'shop\_%' phu_su_kien
#                                                 mẫu `doc:<mẫu>` = chỉ đọc, vd: … 'outreach\_%' doc:auth_sessions doc:users
#                                                 mẫu có schema: etp.camp, 'etp.%' (không ghi schema = public)
#   pg-user-rieng.sh --kiem <user> <db> <bảng-được> <bảng-cấm> [<bảng-chỉ-đọc có cột user_id>]   thử: được đọc OK, cấm bị từ chối, chỉ-đọc không ghi được
# Chạy lại an toàn: user có rồi thì giữ mật khẩu, chỉ cấp lại quyền (bảng mới khớp mẫu).
set -euo pipefail
TU=$(cd "$(dirname "$0")" && pwd)
Q() { sudo -u postgres psql -X -v ON_ERROR_STOP=1 -d "$1" -tAc "$2"; }

if [ "${1:-}" = --kiem ]; then
  U="$2"; DB="$3"; DUOC="$4"; CAM="$5"; URL=$(khoa-lay "/root/.secrets/pg-$U.env" DATABASE_URL)
  psql "$URL" -tAc "select count(*) from $DUOC" >/dev/null && echo "đọc $DUOC: được" || { echo "HỎNG: $U không đọc được $DUOC"; exit 1; }
  # Bắt chữ trước rồi mới grep: với pipefail, `psql … | grep -q` mang mã lỗi của psql → báo HỎNG oan (03/12/2026).
  RA=$(psql "$URL" -tAc "select 1 from $CAM limit 1" 2>&1 || true)
  case "$RA" in *"permission denied"*) echo "đọc $CAM: bị từ chối";; *) echo "HỎNG: $U đọc được $CAM ($RA)"; exit 1;; esac
  # tuỳ chọn thứ 6: bảng CHỈ ĐỌC — đọc được, ghi phải bị từ chối (UPDATE … WHERE false: quyền kiểm trước, không đổi dòng nào)
  if [ -n "${6:-}" ]; then
    psql "$URL" -tAc "select count(*) from $6" >/dev/null || { echo "HỎNG: $U không đọc được $6"; exit 1; }
    RA=$(psql "$URL" -tAc "update $6 set user_id = user_id where false" 2>&1 || true)
    case "$RA" in *"permission denied"*) echo "ghi $6: bị từ chối (chỉ đọc)";; *) echo "HỎNG: $U ghi được $6 ($RA)"; exit 1;; esac
  fi
  exit 0
fi

U="${1:?thiếu user}"; DB="${2:?thiếu db}"; shift 2; [ $# -gt 0 ] || { sed -n 2,15p "$0"; exit 2; }
[[ "$U" =~ ^[a-z][a-z0-9_]*$ ]] || { echo "tên user chỉ a-z0-9_"; exit 1; }
CHU=$(Q "$DB" "select pg_get_userbyid(datdba) from pg_database where datname='$DB'")
TEP=/root/.secrets/pg-$U.env

if [ "$(Q postgres "select count(*) from pg_roles where rolname='$U'")" = 0 ]; then
  MK=$(openssl rand -hex 24)
  Q postgres "create role $U login password '$MK' nosuperuser nocreatedb nocreaterole noinherit" >/dev/null
  (umask 077; printf 'DATABASE_URL=postgres://%s:%s@127.0.0.1:5432/%s\n' "$U" "$MK" "$DB" > "$TEP.moi"); mv "$TEP.moi" "$TEP"
  "$TU/khoa-ram.sh" dua "$TEP" >/dev/null && echo "đã tạo user $U · URL cất $TEP (chế độ RAM)"
fi
# Mẫu có schema: `etp.camp`, `etp.%` (không ghi schema = public). dk <cột-schema> <cột-tên> <mẫu…> → điều kiện SQL.
dk() { local ns="$1" rel="$2"; shift 2; local o="" m; for m in "$@"; do case "$m" in *.*) o+=" or ($ns='${m%%.*}' and $rel like '${m#*.}')";; *) o+=" or ($ns='public' and $rel like '$m')";; esac; done; echo "${o# or }"; }
TAT=(); for m in "$@"; do m="${m#doc:}"; case "$m" in *.*) TAT+=("${m%%.*}");; *) TAT+=(public);; esac; done
SCH=$(printf '%s\n' "${TAT[@]}" | sort -u | sed 's/.*/"&"/' | paste -sd, -)
Q "$DB" "grant connect on database \"$DB\" to $U; grant usage on schema $SCH to $U" >/dev/null

# Mẫu `doc:<mẫu>` = CHỈ ĐỌC (SELECT): bảng của app khác mà app này chỉ tra — vd outreach tra auth_sessions/users để kiểm phiên SSO;
# cấp ghi ở đó thì lộ khoá app = tự đúc được phiên đăng nhập mos2 (04/12/2026). Mẫu thường = đọc + ghi.
GHI=(); DOC=(); for m in "$@"; do case "$m" in doc:*) DOC+=("${m#doc:}");; *) GHI+=("$m");; esac; done
if [ ${#DOC[@]} -gt 0 ]; then
  DKD=$(dk s.nspname c.relname "${DOC[@]}")
  ND=$(Q "$DB" "do \$\$ declare r record; n int := 0; begin
  for r in select s.nspname, c.relname from pg_class c join pg_namespace s on s.oid=c.relnamespace where c.relkind in ('r','p','v') and ($DKD) loop
    execute format('revoke insert, update, delete, truncate on %I.%I from $U', r.nspname, r.relname);
    execute format('grant select on %I.%I to $U', r.nspname, r.relname); n := n + 1; end loop; raise notice '%', n; end \$\$;" 2>&1 | grep -oE '[0-9]+$' | tail -1)
  echo "$U: CHỈ ĐỌC $ND bảng: ${DOC[*]}"
fi
[ ${#GHI[@]} -gt 0 ] || exit 0
set -- "${GHI[@]}"
# Cấp quyền bảng + sequence khớp mẫu (bảng hiện có).
DK=$(dk s.nspname c.relname "$@")
N=$(Q "$DB" "do \$\$ declare r record; n int := 0; begin
  for r in select s.nspname, c.relname, c.relkind from pg_class c join pg_namespace s on s.oid=c.relnamespace
           where c.relkind in ('r','p','v','S') and ($DK) loop
    if r.relkind = 'S' then execute format('grant usage, select on sequence %I.%I to $U', r.nspname, r.relname);
    else execute format('grant select, insert, update, delete on %I.%I to $U', r.nspname, r.relname); n := n + 1; end if;
  end loop; raise notice '%', n; end \$\$;" 2>&1 | grep -oE '[0-9]+$' | tail -1)
echo "$U: quyền trên $N bảng khớp: $*"

# Bảng mới khớp mẫu → tự cấp (hàm chạy bằng quyền người tạo bảng = chủ bảng, nên GRANT được).
HAM="cap_quyen_$U"
Q "$DB" "create or replace function public.$HAM() returns event_trigger language plpgsql as \$\$
declare r record; begin
  for r in select * from pg_event_trigger_ddl_commands() where command_tag in ('CREATE TABLE','CREATE SEQUENCE','CREATE VIEW') loop
    if $(dk r.schema_name "split_part(r.object_identity,'.',2)" "$@") then
      begin   -- cấp hỏng KHÔNG được làm hỏng migration đang tạo bảng: chỉ cảnh báo (app sẽ báo permission denied → soi kêu)
        if r.command_tag = 'CREATE SEQUENCE' then execute format('grant usage, select on sequence %s to $U', r.object_identity);
        else execute format('grant select, insert, update, delete on %s to $U', r.object_identity); end if;
      exception when others then raise warning 'cap_quyen $U: %', sqlerrm; end;
    end if;
  end loop; end \$\$;
drop event trigger if exists $HAM; create event trigger $HAM on ddl_command_end when tag in ('CREATE TABLE','CREATE SEQUENCE','CREATE VIEW') execute function public.$HAM();" >/dev/null
echo "$U: bảng mới khớp mẫu tự được cấp (event trigger $HAM) · chủ DB $CHU"
