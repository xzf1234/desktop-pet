param(
  [Parameter(Mandatory = $true)]
  [string]$InputDir,

  [string]$OutputDir = "",

  [int]$Crf = 30
)

if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  throw "ffmpeg was not found in PATH."
}

if (-not (Test-Path -Path $InputDir -PathType Container)) {
  throw "Input directory does not exist: $InputDir"
}

if (-not $OutputDir) {
  $OutputDir = "${InputDir}_alpha_webm"
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

Get-ChildItem -Path $InputDir -File | Where-Object {
  $_.Extension.ToLowerInvariant() -in ".mp4", ".mov" -and $_.BaseName -notlike "*-del*"
} | ForEach-Object {
  $out = Join-Path $OutputDir ($_.BaseName + ".webm")
  Write-Host "Converting $($_.Name) -> $([System.IO.Path]::GetFileName($out))"
  ffmpeg -y -hide_banner -loglevel warning `
    -i $_.FullName `
    -an `
    -vf "format=yuva420p" `
    -c:v libvpx-vp9 `
    -pix_fmt yuva420p `
    -b:v 0 `
    -crf $Crf `
    -auto-alt-ref 0 `
    $out
}

Write-Host "Done. Import the .webm files from: $OutputDir"
