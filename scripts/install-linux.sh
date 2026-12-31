#!/usr/bin/env bash
set -e

RED='\033[0;31m'
GOLD='\033[1;33m'
WHITE='\033[1;37m'
NC='\033[0m'

APP_URL="https://github.com/mpsdo/Kira_note-/releases/latest/download/KiraNote-Linux.AppImage"
ICON_URL="https://raw.githubusercontent.com/mpsdo/Kira_note-/main/assets/icon.png"
INSTALL_DIR="$HOME/.local/opt/kira-note-plus-plus"
BIN_PATH="$INSTALL_DIR/KiraNote-Linux.AppImage"
ICON_PATH="$INSTALL_DIR/icon.png"
DESKTOP_FILE_NAME="kira-note-plus-plus.desktop"

echo -e "${RED}============================================================${NC}"
echo -e "${WHITE}         KIRA NOTE++ — INSTALACAO RAPIDA (LINUX)            ${NC}"
echo -e "${RED}============================================================${NC}"
echo ""

mkdir -p "$INSTALL_DIR"

echo -e "${WHITE}[1/3]${NC} Baixando Kira Note++ (AppImage)..."
curl -fL "$APP_URL" -o "$BIN_PATH"
chmod +x "$BIN_PATH"

echo -e "${WHITE}[2/3]${NC} Baixando icone..."
curl -fsSL "$ICON_URL" -o "$ICON_PATH" || true

echo -e "${WHITE}[3/3]${NC} Criando atalhos..."
DESKTOP_CONTENT="[Desktop Entry]
Name=Kira Note++
Comment=Editor estilo Notepad++ com animacao de escrita anime e borrachinha
Exec=\"$BIN_PATH\" %F
Icon=$ICON_PATH
Terminal=false
Type=Application
Categories=Utility;TextEditor;Development;
StartupWMClass=kira-note-plus-plus
"

APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$APPS_DIR"
echo "$DESKTOP_CONTENT" > "$APPS_DIR/$DESKTOP_FILE_NAME"
chmod +x "$APPS_DIR/$DESKTOP_FILE_NAME"
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APPS_DIR" 2>/dev/null || true
echo -e "  ${GOLD}✓${NC} Atalho adicionado ao Menu de Aplicativos"

if [ -t 0 ]; then
  read -r -p "Deseja tambem criar atalho na Area de Trabalho (Desktop)? [S/n]: " CREATE_DESKTOP
  CREATE_DESKTOP="${CREATE_DESKTOP:-S}"
else
  CREATE_DESKTOP="S"
fi

if [[ "$CREATE_DESKTOP" =~ ^[SsYy]$ ]]; then
  DESKTOP_DIR="$(xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop")"
  [ ! -d "$DESKTOP_DIR" ] && [ -d "$HOME/Área de trabalho" ] && DESKTOP_DIR="$HOME/Área de trabalho"
  mkdir -p "$DESKTOP_DIR"
  echo "$DESKTOP_CONTENT" > "$DESKTOP_DIR/$DESKTOP_FILE_NAME"
  chmod +x "$DESKTOP_DIR/$DESKTOP_FILE_NAME"
  command -v gio >/dev/null 2>&1 && gio set "$DESKTOP_DIR/$DESKTOP_FILE_NAME" metadata::trusted true 2>/dev/null || true
  echo -e "  ${GOLD}✓${NC} Atalho criado na Area de Trabalho"
fi

echo ""
echo -e "${WHITE}Kira Note++ instalado com sucesso!${NC} Procure por 'Kira Note++' no menu ou execute:"
echo "  $BIN_PATH"
