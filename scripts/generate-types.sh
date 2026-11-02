#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONTRACT_PATH="$ROOT_DIR/contracts/openapi.json"
OUTPUT_PATH="$ROOT_DIR/src/types/model-api.d.ts"

if [[ ! -f "$CONTRACT_PATH" ]]; then
  echo "Error: kontrak OpenAPI tidak ditemukan di $CONTRACT_PATH" >&2
  exit 1
fi

if [[ -x "$ROOT_DIR/node_modules/.bin/openapi-typescript" ]]; then
  "$ROOT_DIR/node_modules/.bin/openapi-typescript" "$CONTRACT_PATH" -o "$OUTPUT_PATH"
else
  pnpm --dir "$ROOT_DIR" exec openapi-typescript "$CONTRACT_PATH" -o "$OUTPUT_PATH"
fi

echo "Generated $OUTPUT_PATH dari $CONTRACT_PATH"
