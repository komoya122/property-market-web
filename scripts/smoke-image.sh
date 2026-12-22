#!/usr/bin/env bash
# Smoke-tests a built app image the way staging runs it: PostGIS, then the
# one-shot migrator, then the app. Used by CI; runs the same way locally.
#
#   scripts/smoke-image.sh <image-ref> [host-port]
set -euo pipefail

IMAGE="${1:?usage: scripts/smoke-image.sh <image-ref> [host-port]}"
PORT="${2:-3000}"
NAME="pm-smoke-$$"
DB_URL="postgresql://smoke:smoke@${NAME}-db:5432/smoke"

cleanup() {
  docker rm -f "${NAME}-app" "${NAME}-db" >/dev/null 2>&1 || true
  docker network rm "${NAME}" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker network create "${NAME}" >/dev/null
docker run -d --name "${NAME}-db" --network "${NAME}" \
  -e POSTGRES_DB=smoke -e POSTGRES_USER=smoke -e POSTGRES_PASSWORD=smoke \
  postgis/postgis:16-3.5-alpine >/dev/null

echo "Waiting for PostGIS..."
for _ in $(seq 1 60); do
  docker exec "${NAME}-db" pg_isready -h 127.0.0.1 -U smoke -d smoke >/dev/null 2>&1 && break
  sleep 2
done
docker exec "${NAME}-db" pg_isready -h 127.0.0.1 -U smoke -d smoke

echo "Running migrations..."
docker run --rm --network "${NAME}" -e DATABASE_URL="${DB_URL}" "${IMAGE}" node migrate.mjs

echo "Starting app..."
docker run -d --name "${NAME}-app" --network "${NAME}" -p "127.0.0.1:${PORT}:3000" \
  -e DATABASE_URL="${DB_URL}" "${IMAGE}" >/dev/null

for _ in $(seq 1 30); do
  curl -fs "http://127.0.0.1:${PORT}/" >/dev/null && break
  sleep 2
done

status=0
curl -fsS "http://127.0.0.1:${PORT}/" >/dev/null || status=1
curl -fsS "http://127.0.0.1:${PORT}/api/suburbs/autocomplete?q=Sydney" >/dev/null || status=1

# Query helpers log DB failures and still answer 200, so the HTTP status alone
# cannot prove the app reached the database. Their log lines start with ❌.
if docker logs "${NAME}-app" 2>&1 | grep -q "❌"; then
  echo "App logged database errors:"
  status=1
fi

if [ "${status}" -ne 0 ]; then
  docker logs "${NAME}-app" 2>&1 | tail -50
  echo "Smoke test FAILED"
  exit 1
fi
echo "Smoke test passed"
