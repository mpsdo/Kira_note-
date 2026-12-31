#!/usr/bin/env bash
set -e

DESKTOP_FILE_NAME="kira-note-plus-plus.desktop"

RED='\033[0;31m'
GOLD='\033[1;33m'
WHITE='\033[1;37m'
NC='\033[0m'

echo -e "${RED}============================================================${NC}"
echo -e "${WHITE}             KIRA NOTE++ — DESINSTALADOR LINUX              ${NC}"
echo -e "${RED}============================================================${NC}"
echo ""

# 1. Remover atalho do Menu de Aplicativos
APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
if [ -f "$APPS_DIR/$DESKTOP_FILE_NAME" ]; then
  rm -f "$APPS_DIR/$DESKTOP_FILE_NAME"
  if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$APPS_DIR" 2>/dev/null || true
  fi
  echo -e "  ${GOLD}✓${NC} Atalho removido do Menu de Aplicativos"
fi

# 2. Remover atalho da Area de Trabalho
for D in "$(xdg-user-dir DESKTOP 2>/dev/null || true)" "$HOME/Desktop" "$HOME/Área de trabalho"; do
  if [ -n "$D" ] && [ -f "$D/$DESKTOP_FILE_NAME" ]; then
    rm -f "$D/$DESKTOP_FILE_NAME"
    echo -e "  ${GOLD}✓${NC} Atalho removido da Area de Trabalho ($D)"
  fi
done

# 3. Remover configuracoes e cache do Electron/app
CONFIG_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/kira-note-plus-plus"
CACHE_DIR="${XDG_CACHE_HOME:-$HOME/.cache}/kira-note-plus-plus"
if [ -d "$CONFIG_DIR" ]; then
  rm -rf "$CONFIG_DIR"
  echo -e "  ${GOLD}✓${NC} Configuracoes e sessao removidas ($CONFIG_DIR)"
fi
if [ -d "$CACHE_DIR" ]; then
  rm -rf "$CACHE_DIR"
  echo -e "  ${GOLD}✓${NC} Cache removido ($CACHE_DIR)"
fi

# 4. Perguntar sobre notas pessoais em Documentos/KiraNote++
DOCS_DIR="$(xdg-user-dir DOCUMENTS 2>/dev/null || echo "$HOME/Documents")"
VAULT_DIR="$DOCS_DIR/KiraNote++"
if [ -d "$VAULT_DIR" ]; then
  echo ""
  read -r -p "Deseja tambem apagar suas notas pessoais em '$VAULT_DIR'? [s/N]: " REMOVE_NOTES
  REMOVE_NOTES="${REMOVE_NOTES:-N}"
  if [[ "$REMOVE_NOTES" =~ ^[SsYy]$ ]]; then
    rm -rf "$VAULT_DIR"
    echo -e "  ${GOLD}✓${NC} Pasta de notas removida ($VAULT_DIR)"
  else
    echo -e "  ${WHITE}•${NC} Suas notas em '$VAULT_DIR' foram mantidas intactas."
  fi
fi

echo ""
echo -e "${WHITE}Desinstalacao concluida!${NC} Se desejar, voce tambem pode apagar esta pasta do projeto."
