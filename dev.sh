#!/usr/bin/env bash
# Dev-сервер Vite с локальным Node.js из .tools/node.
# Использование: ./dev.sh [--port 5174] [--host]
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -x .tools/node/bin/node ]; then
  echo "Не найден .tools/node/bin/node. См. раздел «Локальный запуск» в README.md" >&2
  exit 1
fi

export PATH="$PWD/.tools/node/bin:$PATH"
exec npm run dev -- "$@"
