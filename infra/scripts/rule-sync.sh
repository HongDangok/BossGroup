#!/usr/bin/env sh
# Đồng bộ rule YAML (đóng gói trong jar) vào DB qua API.
# Dùng: API_URL=http://localhost:8080 TOKEN=<jwt> ./infra/scripts/rule-sync.sh [--dry-run]
set -eu

API_URL="${API_URL:?Cần đặt API_URL, ví dụ http://localhost:8080}"
TOKEN="${TOKEN:?Cần đặt TOKEN là access token có quyền rule.sync}"
DRY_RUN="${1:-}"

if [ "$DRY_RUN" = "--dry-run" ]; then
  QUERY="?dryRun=true"
else
  QUERY=""
fi

curl -fsS -X POST "${API_URL}/api/v1/rules/sync${QUERY}" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json"
echo
