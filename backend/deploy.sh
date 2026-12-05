#!/usr/bin/env bash
# نشر سيرفر كافيه سُكرة (متعدد العملاء) على Cloudflare Workers + D1 — مجاني بالكامل.
# يحتاج: CLOUDFLARE_API_TOKEN و CLOUDFLARE_ACCOUNT_ID في البيئة.
set -euo pipefail
cd "$(dirname "$0")"

: "${CLOUDFLARE_API_TOKEN:?set CLOUDFLARE_API_TOKEN}"
: "${CLOUDFLARE_ACCOUNT_ID:?set CLOUDFLARE_ACCOUNT_ID}"

api() { curl -s -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json" "$@"; }

echo "== 1/6 توكن Cloudflare"
api https://api.cloudflare.com/client/v4/user/tokens/verify | jq -c '{ok:.success, status:.result.status}'

echo "== 2/6 قاعدة D1"
DB_ID=$(api "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/d1/database" | jq -r '.result[]? | select(.name=="sokkara") | .uuid' | head -1)
if [ -z "$DB_ID" ] || [ "$DB_ID" = "null" ]; then
  DB_ID=$(api -X POST "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/d1/database" -d '{"name":"sokkara"}' | jq -r '.result.uuid')
  echo "   أنشأناها: $DB_ID"
else
  echo "   موجودة: $DB_ID"
fi
[ -z "$DB_ID" ] || [ "$DB_ID" = "null" ] && { echo "ERROR: D1 create failed" >&2; exit 3; }

echo "== 3/6 مفاتيح النشر"
if ! grep -qE 'SESSION_KEY = "[0-9a-f]{32,}"' wrangler.toml; then
  SK=$(openssl rand -hex 24)
  AK="adm-$(openssl rand -hex 12)"
  HOOK="hook$(openssl rand -hex 10)"
  CK="sk-sokkara-$(openssl rand -hex 10)"
  python3 - "$DB_ID" "$SK" "$AK" "$HOOK" <<'PY'
import sys, re
db_id, sk, ak, hook = sys.argv[1:5]
s = open('wrangler.toml', encoding='utf-8').read()
s = re.sub(r'database_id = ".*"', f'database_id = "{db_id}"', s)
s = re.sub(r'SESSION_KEY = ".*"', f'SESSION_KEY = "{sk}"', s)
s = re.sub(r'ADMIN_KEY = ".*"', f'ADMIN_KEY = "{ak}"', s)
s = re.sub(r'TG_HOOK = ".*"', f'TG_HOOK = "{hook}"', s)
open('wrangler.toml', 'w', encoding='utf-8').write(s)
PY
  printf '%s' "$CK" > .cashier_key
  echo "   اتولدت"
fi
CK=$(cat .cashier_key)
echo "   cashier key: ${CK:0:12}…"

echo "== 4/6 المخطط + كافيه العرض"
npx wrangler d1 execute sokkara --remote --file schema.sql --yes 2>&1 | tail -2
sed "s/__CASHIER_KEY__/$CK/" seed.sql > /tmp/seed.sql
npx wrangler d1 execute sokkara --remote --file /tmp/seed.sql --yes 2>&1 | tail -2

echo "== 5/6 النشر"
npx wrangler deploy 2>&1 | tail -6

echo "== 6/6 الفحص"
SUB=$(api "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/subdomain" | jq -r '.result.subdomain // empty')
API_URL="https://sokkara-api.${SUB}.workers.dev"
echo "API_URL=$API_URL"
curl -s "$API_URL/api/health" | jq -c .
echo "CASHIER_KEY=$CK"
echo "WEBHOOK_URL=$API_URL/api/tg/$(grep TG_HOOK wrangler.toml | sed 's/.*= "//; s/"$//')"
