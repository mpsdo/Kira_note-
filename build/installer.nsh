!ifndef BUILD_UNINSTALLER

!include "nsDialogs.nsh"
!include "LogicLib.nsh"

Var ShortcutDialog
Var DesktopShortcutCheckbox
Var CreateDesktopShortcutState

!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Bem-vindo ao Kira Note++"
  !define MUI_WELCOMEPAGE_TEXT "Este assistente vai instalar o Kira Note++ no seu computador.$\r$\n$\r$\nSeu caderno interativo e editor de codigo estilo Notepad++ com:$\r$\n  - Animacao de escrita com caneta em tempo real$\r$\n  - Borrachinha animada com farelos ao apagar$\r$\n  - Fonte do jogo + todas as fontes do seu sistema$\r$\n  - 4 trilhas musicais dinamicas 100% offline$\r$\n  - Suporte a .txt e +15 linguagens de programacao$\r$\n$\r$\nClique em Avancar para continuar."
  !insertmacro MUI_PAGE_WELCOME
!macroend

!macro customPageAfterChangeDir
  Page custom KiraShortcutPageCreate KiraShortcutPageLeave

  Function KiraShortcutPageCreate
    !insertmacro MUI_HEADER_TEXT "Atalhos do Kira Note++" "Escolha onde deseja criar atalhos para abrir o seu caderno."

    nsDialogs::Create 1018
    Pop $ShortcutDialog
    ${If} $ShortcutDialog == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0 8u 100% 22u "Selecione as opcoes de atalho desejadas para o Kira Note++:"
    Pop $0

    ${NSD_CreateCheckbox} 12u 36u 90% 14u "Criar atalho do Kira Note++ na Area de Trabalho (Desktop)"
    Pop $DesktopShortcutCheckbox
    ${NSD_Check} $DesktopShortcutCheckbox
    StrCpy $CreateDesktopShortcutState ${BST_CHECKED}

    ${NSD_CreateLabel} 12u 60u 92% 62u "O atalho no Menu Iniciar tambem sera criado automaticamente para acesso rapido.$\r$\n$\r$\nDica: Suas notas rapidas ficam salvas na pasta Documentos\KiraNote++ e voce pode abrir ou salvar qualquer arquivo .txt ou codigo em qualquer pasta do PC."
    Pop $0

    nsDialogs::Show
  FunctionEnd

  Function KiraShortcutPageLeave
    ${NSD_GetState} $DesktopShortcutCheckbox $CreateDesktopShortcutState
  FunctionEnd
!macroend

!macro customInstall
  ${If} $CreateDesktopShortcutState == ${BST_CHECKED}
    CreateShortCut "$DESKTOP\Kira Note++.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" 0
  ${EndIf}
!macroend

!endif

!macro customUnInstall
  Delete "$DESKTOP\Kira Note++.lnk"
!macroend
