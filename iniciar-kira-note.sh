#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
unset ELECTRON_RUN_AS_NODE

if [ ! -d "node_modules" ]; then
  echo "Instalando dependências do Kira Note++..."
  npm install
fi

if [ ! -f "dist/index.html" ]; then
  echo "Compilando Kira Note++ pela primeira vez..."
  npm run build:web
fi

exec ./node_modules/.bin/electron . "$@"
