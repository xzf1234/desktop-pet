param(
  [Parameter(Mandatory = $true)]
  [string]$InputPath,

  [string]$OutputPath = "",

  [int]$Crf = 30
)

if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  throw "ffmpeg was not found in PATH."
}

if (-not (Test-Path -Path $InputPath -PathType Leaf)) {
  throw "Input file does not exist: $InputPath"
}

if (-not $OutputPath) {
  $inputItem = Get-Item -Path $InputPath
  $OutputPath = Join-Path $inputItem.DirectoryName ($inputItem.BaseName + "-alpha.webm")
}

$outputDir = Split-Path -Parent $OutputPath
if ($outputDir) {
  New-Item -ItemType Directory -Force -Path $outputDir | Out-Null
}

ffmpeg -y -hide_banner -loglevel warning `
  -i $InputPath `
  -an `
  -vf "format=yuva420p" `
  -c:v libvpx-vp9 `
  -pix_fmt yuva420p `
  -b:v 0 `
  -crf $Crf `
  -auto-alt-ref 0 `
  $OutputPath

Write-Host "Done. Import the generated WebM file: $OutputPath"
