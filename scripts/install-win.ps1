$ErrorActionPreference = 'Stop'

Write-Host ""
Write-Host "============================================================" -ForegroundColor DarkRed
Write-Host "           KIRA NOTE++ — DOWNLOAD & INSTALADOR              " -ForegroundColor White
Write-Host "============================================================" -ForegroundColor DarkRed
Write-Host ""

$downloadUrl = "https://github.com/mpsdo/Kira_note-/releases/latest/download/KiraNote-Setup.exe"
$installerPath = Join-Path $env:TEMP "KiraNote-Setup.exe"

Write-Host "[1/2] Baixando a versao mais recente do Kira Note++..." -ForegroundColor Cyan
try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest -Uri $downloadUrl -OutFile $installerPath -UseBasicParsing
} catch {
  Write-Host "[ERRO] Nao foi possivel baixar o instalador automaticamente." -ForegroundColor Red
  Write-Host "Verifique se a release ja terminou de compilar em: https://github.com/mpsdo/Kira_note-/releases" -ForegroundColor Yellow
  exit 1
}

Write-Host "[2/2] Abrindo o assistente de instalacao do Kira Note++..." -ForegroundColor Green
Start-Process -FilePath $installerPath
Write-Host "Pronto! Siga as etapas na janela do instalador." -ForegroundColor White
