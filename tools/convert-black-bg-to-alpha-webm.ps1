param(
  [Parameter(Mandatory = $true)]
  [string]$InputDir,

  [string]$OutputDir = "",

  [double]$Similarity = 0.08,

  [double]$Blend = 0.05,

  [int]$Crf = 32
)

if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  throw "ffmpeg was not found in PATH."
}

if (-not (Test-Path -Path $InputDir -PathType Container)) {
  throw "Input directory does not exist: $InputDir"
}

if (-not $OutputDir) {
  $OutputDir = "${InputDir}_webm"
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

Get-ChildItem -Path $InputDir -File -Include *.mp4,*.mov | ForEach-Object {
  $out = Join-Path $OutputDir ($_.BaseName + ".webm")
  Write-Host "Converting $($_.Name) -> $([System.IO.Path]::GetFileName($out))"
  ffmpeg -y -hide_banner -loglevel warning `
    -i $_.FullName `
    -an `
    -vf "colorkey=0x000000:$Similarity:$Blend,format=yuva420p" `
    -c:v libvpx-vp9 `
    -pix_fmt yuva420p `
    -b:v 0 `
    -crf $Crf `
    -auto-alt-ref 0 `
    $out
}

Write-Host "Done. Import the .webm files from: $OutputDir"
