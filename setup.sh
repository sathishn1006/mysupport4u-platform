#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
command -v node >/dev/null 2>&1 || { echo "Node.js 20+ is required."; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo "Python 3.11+ is required."; exit 1; }
node --version
python3 --version
if [ ! -f .env ]; then cp agency-workspace/marketing-agency-dashboard/.env.example .env; echo "Created .env. Edit passwords before starting."; fi
python3 -m venv .venv
. .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r agency-workspace/marketing-agency-dashboard/data-science/requirements.txt
npm install
mkdir -p local-data
echo "Setup complete. Edit .env, then run ./run.sh"
