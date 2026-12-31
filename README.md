# Kira Note++

> **Caderno interativo e editor de código estilo Notepad++** com animação de escrita estilo anime, **borrachinha animada** com farelos ao apagar, todas as fontes do seu sistema e **4 trilhas musicais dinâmicas** 100% offline — para **Windows** e **Linux**.

---

## Principais Recursos

- **Animação de Escrita + Borrachinha Animada:**
  - Uma mão ilustrada em estilo anime com caneta acompanha o cursor exato enquanto você digita, com respingos de tinta, contador de WPM/Combo e linhas de velocidade de mangá.
  - Ao apertar `Backspace`, `Delete` ou `Ctrl+X`, a mão troca instantaneamente para uma **borrachinha escolar animada**, esfrega o papel e solta **farelos de borracha** com gravidade.
  - **Palco Cinema opcional:** janelinha flutuante com close dramático da folha pautada.
- **Editor Completo estilo Notepad++:**
  - Salvar e abrir arquivos reais no disco (`.txt`, `.md`, `.js`, `.ts`, `.py`, `.html`, `.css`, `.json`, `.cpp`, `.java`, `.sql`, `.rs`, `.php`, `.xml`, `.yaml` e mais).
  - Múltiplas abas com restauração automática de sessão (mesmo rascunhos não salvos).
  - Explorador de pastas + Cofre de Notas automático (`Documentos/KiraNote++`).
  - Realce de sintaxe para +15 linguagens, dobra de código, autocompletar, Localizar/Substituir (`Ctrl+F`), Ir para Linha (`Ctrl+G`) e Word Wrap (`Alt+Z`).
- **Fontes do Jogo + Todas as Fontes do Sistema:**
  - Padrão em estilo caderno manuscrito (`Kira Caderno`) + presets + detecção automática de todas as fontes instaladas no **Windows** e no **Linux**.
- **4 Trilhas Musicais Offline (reativas à sua digitação):**
  1. **Tensão do Caderno** *(Suspense dramático estilo thriller anime)*
  2. **Lo-Fi Chuva de Tóquio** *(Rhodes jazz + chuva na janela)*
  3. **Cyber Código** *(Synthwave retrô 80s para programar)*
  4. **Noturno Gótico** *(Piano solo cinematográfico & cordas)*

---

## Como Instalar no Windows

### Opção 1 — Instalador Temático (`.exe`) *(Recomendado)*
1. Baixe o instalador `KiraNote++-Setup-1.0.0.exe` na aba **[Releases](https://github.com/mpsdo/Kira_note-/releases)** (ou gere localmente com `npm run dist:win` — o arquivo aparecerá na pasta `release/`).
2. Execute o `KiraNote++-Setup-1.0.0.exe`.
3. O assistente temático do **Kira Note++** permite escolher a pasta de instalação e **pergunta se você deseja criar um atalho na Área de Trabalho (Desktop)** antes de instalar.
4. Ao finalizar, o Kira Note++ já abre pronto para uso.
5. **Desinstalação limpa:** pelo *Painel de Controle* ou *Configurações → Aplicativos* do Windows, o desinstalador remove automaticamente todos os arquivos do programa, atalhos (Área de Trabalho e Menu Iniciar), cache/AppData e chaves de registro — e ainda pergunta se você deseja manter ou apagar suas notas pessoais de `Documentos\KiraNote++`.

### Opção 2 — Executar direto pelo código-fonte (Windows)
```powershell
git clone https://github.com/mpsdo/Kira_note-.git
cd Kira_note-
npm install
npm run build:web
```
Depois basta dar dois cliques em **`Iniciar Kira Note++.bat`**.

---

## Como Instalar no Linux

O **Kira Note++** funciona nativamente em distribuições Linux (Ubuntu, Debian, Linux Mint, Pop!_OS, Fedora, Arch, Manjaro, etc.), incluindo detecção automática das fontes instaladas via `fontconfig` (`fc-list`).

### Opção 1 — Instalador Interativo no Terminal *(Mais fácil pelo repositório)*
Clone o projeto e rode o instalador Linux incluso — ele instala as dependências, compila o app e **pergunta se você deseja criar atalho no Menu de Aplicativos e na Área de Trabalho**:

```bash
git clone https://github.com/mpsdo/Kira_note-.git
cd Kira_note-
chmod +x instalar-linux.sh
./instalar-linux.sh
```

> **Pré-requisitos no Linux (se ainda não tiver Node.js 18+ instalado):**
> - **Ubuntu / Debian / Mint / Pop!_OS:** `sudo apt update && sudo apt install -y nodejs npm fontconfig`
> - **Fedora:** `sudo dnf install -y nodejs npm fontconfig`
> - **Arch / Manjaro:** `sudo pacman -S nodejs npm fontconfig`

### Opção 2 — Pacotes Prontos (`.AppImage` ou `.deb`)
Baixe na aba **[Releases](https://github.com/mpsdo/Kira_note-/releases)** ou gere em qualquer máquina Linux rodando `npm run dist:linux`:

- **Via `.AppImage` (funciona em qualquer distro Linux):**
  ```bash
  chmod +x Kira-Note++-*.AppImage
  ./Kira-Note++-*.AppImage
  ```
- **Via `.deb` (Ubuntu / Debian / Linux Mint / Pop!_OS):**
  ```bash
  sudo apt install ./kira-note-plus-plus_*.deb
  ```
  Depois é só procurar por **Kira Note++** no seu Menu de Aplicativos!

### Opção 3 — Rodar direto sem instalar atalhos
```bash
chmod +x iniciar-kira-note.sh
./iniciar-kira-note.sh
```

### Desinstalar no Linux
- Se instalou via `./instalar-linux.sh`:
  ```bash
  chmod +x desinstalar-linux.sh
  ./desinstalar-linux.sh
  ```
- Se instalou via pacote `.deb`:
  ```bash
  sudo apt remove --purge kira-note-plus-plus
  ```

---

## Como Gerar os Instaladores Você Mesmo

| Plataforma | Comando | Saída (`release/`) |
| --- | --- | --- |
| **Windows** | `npm run dist:win` | `KiraNote++-Setup-1.0.0.exe` (Instalador temático NSIS) |
| **Linux** | `npm run dist:linux` | `.AppImage` + `.deb` |

> Este repositório também inclui um workflow automático no **GitHub Actions** (`.github/workflows/release.yml`): ao publicar uma tag `v*` (por exemplo `v1.0.0`), o GitHub compila automaticamente o instalador `.exe` (Windows) e os pacotes `.AppImage` + `.deb` (Linux) e anexa tudo na página de **Releases**!

---

## Atalhos Úteis

| Atalho | Ação |
| --- | --- |
| `Ctrl+N` | Nova aba |
| `Ctrl+O` | Abrir arquivo |
| `Ctrl+S` / `Ctrl+Shift+S` | Salvar / Salvar Como (`.txt`, código, etc.) |
| `Ctrl+F` / `Ctrl+H` | Localizar e Substituir |
| `Ctrl+G` | Ir para Linha |
| `Ctrl+B` | Mostrar / Ocultar Explorador de Pastas |
| `Alt+Z` | Quebra de linha automática (Word Wrap) |
| `Ctrl++` / `Ctrl+-` / `Ctrl+0` | Aumentar / Diminuir / Resetar zoom da fonte |
