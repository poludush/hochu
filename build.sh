#!/usr/bin/env bash
# Production-сборка (tsc -b && vite build) с локальным Node.js из .tools/node.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -x .tools/node/bin/node ]; then
  echo "Не найден .tools/node/bin/node. См. раздел «Локальный запуск» в README.md" >&2
  exit 1
fi

export PATH="$PWD/.tools/node/bin:$PATH"
exec npm run build -- "$@"
