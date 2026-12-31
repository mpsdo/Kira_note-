@echo off
cd /d "%~dp0"
set ELECTRON_RUN_AS_NODE=
if not exist "dist\index.html" (
  echo Compilando Kira Note++ pela primeira vez...
  call npm run build:web
)
start "" ".\node_modules\.bin\electron.cmd" .
