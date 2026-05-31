param(
  [switch]$SkipInstall,
  [switch]$NoSign,
  [string]$CertificateFile = ".\certs\xzf-code-signing.pfx",
  [string]$CertificatePassword = "xzf-dove-signing-2026"
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not $env:ELECTRON_MIRROR) {
  $env:ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/"
}

if (-not $env:ELECTRON_BUILDER_BINARIES_MIRROR) {
  $env:ELECTRON_BUILDER_BINARIES_MIRROR = "https://npmmirror.com/mirrors/electron-builder-binaries/"
}

$env:CSC_IDENTITY_AUTO_DISCOVERY = "false"
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue

function Ensure-WinCodeSignCache {
  $cacheRoot = Join-Path $env:LOCALAPPDATA "electron-builder\Cache\winCodeSign"
  $target = Join-Path $cacheRoot "winCodeSign-2.6.0"
  $signtool = Join-Path $target "windows-10\x64\signtool.exe"
  $rcedit = Join-Path $target "rcedit-x64.exe"

  if ((Test-Path $signtool) -and (Test-Path $rcedit)) {
    return
  }

  New-Item -ItemType Directory -Force -Path $cacheRoot | Out-Null

  $source = Get-ChildItem -Path $cacheRoot -Directory -ErrorAction SilentlyContinue |
    Where-Object {
      (Test-Path (Join-Path $_.FullName "rcedit-x64.exe")) -and
      (Test-Path (Join-Path $_.FullName "windows-10\x64\signtool.exe"))
    } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

  if ($source) {
    if (Test-Path $target) {
      Remove-Item -Path $target -Recurse -Force
    }
    Copy-Item -Path $source.FullName -Destination $target -Recurse -Force
    return
  }

  Write-Host "winCodeSign cache is not prepared yet. electron-builder will download it; if Windows blocks symlink extraction, rerun this script after the first failed attempt."
}

Ensure-WinCodeSignCache

if (-not $NoSign) {
  if (-not (Test-Path $CertificateFile)) {
    Write-Host "Code signing certificate not found. Generating a self-signed certificate for xzf..."
    powershell -ExecutionPolicy Bypass -File ".\scripts\generate-code-sign-cert.ps1" -Password $CertificatePassword
  }

  $env:CSC_LINK = (Resolve-Path $CertificateFile).Path
  $env:CSC_KEY_PASSWORD = $CertificatePassword
}

if (-not (Test-Path ".\build\face.ico")) {
  throw "Missing build\face.ico. Please generate or provide an application icon first."
}

if (-not (Test-Path ".\assets\cat") -or -not (Get-ChildItem ".\assets\cat" -File -Filter *.webm -ErrorAction SilentlyContinue)) {
  throw "Missing bundled cat assets in assets\cat."
}

if (-not $SkipInstall) {
  npm install
}

npm run dist
if ($LASTEXITCODE -ne 0) {
  throw "electron-builder failed with exit code $LASTEXITCODE"
}

Write-Host ""
Write-Host "Build complete. Installer output:"
Get-ChildItem ".\dist" -File -Filter "*.exe" | Sort-Object LastWriteTime -Descending | Select-Object -First 5 | ForEach-Object {
  Write-Host " - $($_.FullName)"
}
