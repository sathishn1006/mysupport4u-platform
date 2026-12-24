#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
if [ ! -f .env ]; then echo "Missing .env. Run ./setup.sh first."; exit 1; fi
set -a
. ./.env
set +a
export DATA_DIR="${DATA_DIR:-$ROOT/local-data}"
export PYTHON_EXECUTABLE="${PYTHON_EXECUTABLE:-$ROOT/.venv/bin/python}"
mkdir -p "$DATA_DIR"
node agency-workspace/marketing-agency-dashboard/server.mjs
