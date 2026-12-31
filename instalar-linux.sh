#!/usr/bin/env bash
set -e

APP_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_NAME="Kira Note++"
DESKTOP_FILE_NAME="kira-note-plus-plus.desktop"

RED='\033[0;31m'
GOLD='\033[1;33m'
WHITE='\033[1;37m'
GRAY='\033[0;37m'
NC='\033[0m'

clear || true
echo -e "${RED}============================================================${NC}"
echo -e "${WHITE}              KIRA NOTE++ — INSTALADOR LINUX                ${NC}"
echo -e "${GRAY}  Caderno Interativo & Editor de Codigo estilo Notepad++    ${NC}"
echo -e "${RED}============================================================${NC}"
echo ""

# 1. Verificar Node.js e npm
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo -e "${RED}[ERRO]${NC} Node.js (v18+) e npm sao necessarios para instalar via codigo-fonte."
  echo "Instale com:"
  echo "  Ubuntu/Debian: sudo apt update && sudo apt install -y nodejs npm"
  echo "  Fedora:        sudo dnf install -y nodejs npm"
  echo "  Arch:          sudo pacman -S nodejs npm"
  exit 1
fi

if ! command -v fc-list >/dev/null 2>&1; then
  echo -e "${GOLD}[AVISO]${NC} 'fontconfig' (fc-list) nao encontrado. Para listar todas as fontes do Linux,"
  echo "        instale o pacote fontconfig (ex: sudo apt install fontconfig)."
  echo ""
fi

cd "$APP_DIR"
chmod +x "$APP_DIR/iniciar-kira-note.sh"

echo -e "${WHITE}[1/3]${NC} Instalando dependencias do projeto..."
npm install

echo -e "${WHITE}[2/3]${NC} Compilando o Kira Note++..."
npm run build:web

echo ""
echo -e "${WHITE}[3/3]${NC} Configuracao de Atalhos"
echo ""

# Perguntar sobre atalho no Menu de Aplicativos
read -r -p "Deseja criar atalho no Menu de Aplicativos do Linux? [S/n]: " CREATE_MENU
CREATE_MENU="${CREATE_MENU:-S}"

DESKTOP_CONTENT="[Desktop Entry]
Name=Kira Note++
Comment=Editor estilo Notepad++ com animacao de escrita anime e borrachinha
Exec=\"$APP_DIR/iniciar-kira-note.sh\" %F
Icon=$APP_DIR/assets/icon.png
Terminal=false
Type=Application
Categories=Utility;TextEditor;Development;
StartupWMClass=kira-note-plus-plus
"

if [[ "$CREATE_MENU" =~ ^[SsYy]$ ]]; then
  APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
  mkdir -p "$APPS_DIR"
  echo "$DESKTOP_CONTENT" > "$APPS_DIR/$DESKTOP_FILE_NAME"
  chmod +x "$APPS_DIR/$DESKTOP_FILE_NAME"
  if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$APPS_DIR" 2>/dev/null || true
  fi
  echo -e "  ${GOLD}✓${NC} Atalho criado no Menu de Aplicativos ($APPS_DIR/$DESKTOP_FILE_NAME)"
fi

# Perguntar sobre atalho na Area de Trabalho (Desktop)
read -r -p "Deseja criar atalho na Area de Trabalho (Desktop)? [S/n]: " CREATE_DESKTOP
CREATE_DESKTOP="${CREATE_DESKTOP:-S}"

if [[ "$CREATE_DESKTOP" =~ ^[SsYy]$ ]]; then
  DESKTOP_DIR="$(xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop")"
  if [ ! -d "$DESKTOP_DIR" ] && [ -d "$HOME/Área de trabalho" ]; then
    DESKTOP_DIR="$HOME/Área de trabalho"
  fi
  mkdir -p "$DESKTOP_DIR"
  echo "$DESKTOP_CONTENT" > "$DESKTOP_DIR/$DESKTOP_FILE_NAME"
  chmod +x "$DESKTOP_DIR/$DESKTOP_FILE_NAME"
  # Marca como confiavel no GNOME se gio estiver disponivel
  if command -v gio >/dev/null 2>&1; then
    gio set "$DESKTOP_DIR/$DESKTOP_FILE_NAME" metadata::trusted true 2>/dev/null || true
  fi
  echo -e "  ${GOLD}✓${NC} Atalho criado na Area de Trabalho ($DESKTOP_DIR/$DESKTOP_FILE_NAME)"
fi

echo ""
echo -e "${RED}============================================================${NC}"
echo -e "${WHITE}  Kira Note++ instalado com sucesso!${NC}"
echo -e "${RED}============================================================${NC}"
echo ""
read -r -p "Deseja abrir o Kira Note++ agora? [S/n]: " LAUNCH_NOW
LAUNCH_NOW="${LAUNCH_NOW:-S}"

if [[ "$LAUNCH_NOW" =~ ^[SsYy]$ ]]; then
  nohup "$APP_DIR/iniciar-kira-note.sh" >/dev/null 2>&1 &
fi
