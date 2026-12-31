<div align="center">

<img src="assets/icon.png" alt="Kira Note++" width="110" />

# Kira Note++

**Caderno interativo e editor de código estilo Notepad++** com animação de escrita em estilo anime, **borrachinha animada** (com farelos ao apagar), todas as fontes do seu sistema e **4 trilhas musicais dinâmicas** 100% offline — para **Windows** e **Linux**.

<br />

### Download Direto (1 Clique)

[![Baixar para Windows (.exe)](https://img.shields.io/badge/BAIXAR%20PARA%20WINDOWS-.exe%20Instalador-D92638?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/mpsdo/Kira_note-/releases/latest/download/KiraNote-Setup.exe)
&nbsp;
[![Baixar para Linux (.AppImage)](https://img.shields.io/badge/BAIXAR%20PARA%20LINUX-.AppImage-1F2937?style=for-the-badge&logo=linux&logoColor=white)](https://github.com/mpsdo/Kira_note-/releases/latest/download/KiraNote-Linux.AppImage)
&nbsp;
[![Baixar para Ubuntu/Debian (.deb)](https://img.shields.io/badge/UBUNTU%20%2F%20DEBIAN-.deb-E95420?style=for-the-badge&logo=ubuntu&logoColor=white)](https://github.com/mpsdo/Kira_note-/releases/latest/download/KiraNote-Linux.deb)

[![Última Release](https://img.shields.io/github/v/release/mpsdo/Kira_note-?style=flat-square&color=d92638&label=vers%C3%A3o)](https://github.com/mpsdo/Kira_note-/releases/latest)
[![Build Windows + Linux](https://img.shields.io/github/actions/workflow/status/mpsdo/Kira_note-/release.yml?style=flat-square&label=build)](https://github.com/mpsdo/Kira_note-/actions)
[![Downloads](https://img.shields.io/github/downloads/mpsdo/Kira_note-/total?style=flat-square&color=2563eb&label=downloads)](https://github.com/mpsdo/Kira_note-/releases)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-16a34a?style=flat-square)](LICENSE)

</div>

---

## Instalação Rápida em 1 Linha (Atalho)

### Windows (PowerShell — baixa e abre o instalador `.exe` automaticamente)
```powershell
irm https://raw.githubusercontent.com/mpsdo/Kira_note-/main/scripts/install-win.ps1 | iex
```

### Linux (Terminal — baixa o `.AppImage` e cria os atalhos automaticamente)
```bash
curl -fsSL https://raw.githubusercontent.com/mpsdo/Kira_note-/main/scripts/install-linux.sh | bash
```

---

## Principais Recursos

- **Animação de Escrita + Borrachinha Animada:**
  - Uma mão ilustrada em estilo anime com caneta acompanha o cursor exato enquanto você digita, com respingos de tinta, contador de WPM/Combo e linhas de velocidade de mangá.
  - Ao apertar `Backspace`, `Delete` ou `Ctrl+X`, a mão troca instantaneamente para uma **borrachinha escolar animada**, esfrega o papel e solta **farelos de borracha** com gravidade.
  - **Palco Cinema opcional:** janelinha flutuante com close dramático da folha pautada.
- **Listas Inteligentes em qualquer `.txt` ou `.md`:**
  - Reconhece automaticamente `( ) -> item`, `( ) item`, `[ ] item`, `- [ ] item`, `1. item` e `- item`.
  - **Enter inteligente:** continua a lista automaticamente (e encerra ao apertar Enter em linha vazia); `Tab` / `Shift+Tab` cria sub-tarefas.
  - **Clique para concluir + Caneta Riscando:** caixinhas clicáveis direto na folha (ou `Ctrl+Enter`) — ao concluir, a **mão animada risca o item em tinta vermelha** com som de risco de caneta!
  - **Barra de progresso automática:** mostra o percentual concluído, botão **"+ Tarefa"** e **"Pendentes no topo"** para ordenar automaticamente, além de tags coloridas (`!urgente`, `#tag`, `@2027`).
- **Editor Completo estilo Notepad++:**
  - Salve e abra arquivos reais no disco (`.txt`, `.md`, `.js`, `.ts`, `.py`, `.html`, `.css`, `.json`, `.cpp`, `.java`, `.sql`, `.rs`, `.php`, `.xml`, `.yaml` e mais).
  - Múltiplas abas com restauração automática de sessão (mesmo rascunhos não salvos).
  - Explorador de pastas + Cofre de Notas automático (`Documentos/KiraNote++`).
  - Realce de sintaxe para +15 linguagens, dobra de código, autocompletar, Localizar/Substituir (`Ctrl+F`), Ir para Linha (`Ctrl+G`) e Word Wrap (`Alt+Z`).
- **Fontes do Jogo + Todas as Fontes do Sistema:**
  - Fonte padrão em estilo caderno manuscrito (`Kira Caderno`) + presets + detecção automática de todas as fontes instaladas no **Windows** e no **Linux**.
- **Atualização Automática Integrada:**
  - O programa verifica automaticamente novas versões no GitHub e exibe um botão **"Atualizar"** direto na barra superior — no Windows e no Linux (AppImage) ele baixa, atualiza sozinho e reabre na versão nova mantendo suas abas e notas intactas!
- **5 Trilhas Musicais Evolutivas 100% Offline (não enjoam!):**
  1. **Lo-Fi Estudo Infinito** *(Rhodes jazz, estalo de vinil e variações orgânicas em 3 seções)*
  2. **Tema do Estudante (Guitarra)** *(arpejos hipnóticos de guitarra elétrica limpa com eco suave)*
  3. **Estudo na Chuva (Chuva + OST)** *(chuva constante na janela + dueto calmo de guitarra e piano)*
  4. **Tensão do Caderno** *(suspense dramático que acelera conforme sua velocidade de digitação)*
  5. **Cyber Código** *(synthwave retrô 80s para programar)*

---

## Como Instalar no Windows

### Opção 1 — Botão de Download Direto (`.exe`) *(Recomendado)*
1. Clique em **[Baixar para Windows (`KiraNote-Setup.exe`)](https://github.com/mpsdo/Kira_note-/releases/latest/download/KiraNote-Setup.exe)** (ou use o comando PowerShell de 1 linha acima).
2. Execute o `KiraNote-Setup.exe`.
3. O assistente temático do **Kira Note++** permite escolher a pasta de instalação e **pergunta se você deseja criar um atalho na Área de Trabalho (Desktop)**.
4. Ao finalizar, o Kira Note++ já abre pronto para uso.
5. **Desinstalação limpa:** pelo *Painel de Controle* ou *Configurações → Aplicativos* do Windows, o desinstalador remove automaticamente todos os arquivos do programa, atalhos (Área de Trabalho e Menu Iniciar), cache/AppData e chaves de registro — e ainda pergunta se você deseja manter ou apagar suas notas pessoais de `Documentos\KiraNote++`.

### Opção 2 — Executar pelo código-fonte (Windows)
```powershell
git clone https://github.com/mpsdo/Kira_note-.git
cd Kira_note-
npm install
npm run build:web
```
Depois basta dar dois cliques em **`Iniciar Kira Note++.bat`**.

---

## Como Instalar no Linux

O **Kira Note++** funciona nativamente em distribuições Linux (Ubuntu, Debian, Linux Mint, Pop!_OS, Fedora, Arch, Manjaro, etc.), com detecção automática de todas as fontes instaladas via `fontconfig` (`fc-list`).

### Opção 1 — Pacote Pronto (`.AppImage` ou `.deb`) *(Mais rápido)*
- **Via `.AppImage` (funciona em qualquer distro Linux):**
  ```bash
  curl -fL https://github.com/mpsdo/Kira_note-/releases/latest/download/KiraNote-Linux.AppImage -o KiraNote-Linux.AppImage
  chmod +x KiraNote-Linux.AppImage
  ./KiraNote-Linux.AppImage
  ```
- **Via `.deb` (Ubuntu / Debian / Linux Mint / Pop!_OS):**
  ```bash
  curl -fL https://github.com/mpsdo/Kira_note-/releases/latest/download/KiraNote-Linux.deb -o KiraNote-Linux.deb
  sudo apt install ./KiraNote-Linux.deb
  ```

### Opção 2 — Instalador Interativo pelo Código-Fonte
```bash
git clone https://github.com/mpsdo/Kira_note-.git
cd Kira_note-
chmod +x instalar-linux.sh
./instalar-linux.sh
```
> **Pré-requisitos caso compile do zero no Linux:**
> - **Ubuntu / Debian / Mint / Pop!_OS:** `sudo apt update && sudo apt install -y nodejs npm fontconfig`
> - **Fedora:** `sudo dnf install -y nodejs npm fontconfig`
> - **Arch / Manjaro:** `sudo pacman -S nodejs npm fontconfig`

### Desinstalar no Linux
- Instalado via script: `chmod +x desinstalar-linux.sh && ./desinstalar-linux.sh`
- Instalado via `.deb`: `sudo apt remove --purge kira-note-plus-plus`

---

## Atalhos Úteis

| Atalho | Ação |
| --- | --- |
| `Ctrl+Enter` | Concluir/riscar tarefa (ou transformar linha em tarefa) |
| `Ctrl+Shift+L` | Converter seleção em lista inteligente |
| `Alt+↑` / `Alt+↓` | Mover item da lista para cima / para baixo |
| `Ctrl+N` | Nova aba |
| `Ctrl+O` | Abrir arquivo |
| `Ctrl+S` / `Ctrl+Shift+S` | Salvar / Salvar Como (`.txt`, código, etc.) |
| `Ctrl+F` / `Ctrl+H` | Localizar e Substituir |
| `Ctrl+G` | Ir para Linha |
| `Ctrl+B` | Mostrar / Ocultar Explorador de Pastas |
| `Alt+Z` | Quebra de linha automática (Word Wrap) |
| `Ctrl++` / `Ctrl+-` / `Ctrl+0` | Aumentar / Diminuir / Resetar zoom da fonte |

---

## Créditos & Licença

- **Ideia original e autoria do projeto:** [**mpsdo**](https://github.com/mpsdo)
- **Licença:** Distribuído sob a [**Licença MIT**](LICENSE) (`Copyright © 2026 mpsdo`).

Este programa é **100% livre e open-source** — qualquer pessoa pode baixar, usar, estudar, modificar e redistribuir à vontade, **desde que mantenha os créditos originais da ideia e o aviso de direitos autorais de [@mpsdo](https://github.com/mpsdo)** em todas as cópias ou versões modificadas.
