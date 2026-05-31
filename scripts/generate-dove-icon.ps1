$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

New-Item -ItemType Directory -Force -Path ".\build" | Out-Null

Add-Type -AssemblyName System.Drawing

$size = 512
$bmp = New-Object System.Drawing.Bitmap $size, $size
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.Clear([System.Drawing.Color]::Transparent)

function Brush($hex) {
  return New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml($hex))
}

function Pen($hex, $width) {
  $p = New-Object System.Drawing.Pen ([System.Drawing.ColorTranslator]::FromHtml($hex)), $width
  $p.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $p.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  return $p
}

$shadow = Brush "#442a1f33"
$cream = Brush "#F6D792"
$cream2 = Brush "#FFE9B8"
$stripe = Pen "#7F684A" 24
$stripeThin = Pen "#8C7352" 14
$ink = Brush "#34261F"
$pink = Brush "#F4A7A8"
$white = Brush "#FFF8EA"
$cheek = Brush "#F4A7A866"
$outline = Pen "#5B4633" 16

$g.FillEllipse($shadow, 84, 88, 352, 356)

$leftEar = New-Object System.Drawing.Drawing2D.GraphicsPath
$leftEar.AddPolygon([System.Drawing.Point[]]@(
  (New-Object System.Drawing.Point 132,154),
  (New-Object System.Drawing.Point 178,52),
  (New-Object System.Drawing.Point 230,166)
))
$rightEar = New-Object System.Drawing.Drawing2D.GraphicsPath
$rightEar.AddPolygon([System.Drawing.Point[]]@(
  (New-Object System.Drawing.Point 282,166),
  (New-Object System.Drawing.Point 334,52),
  (New-Object System.Drawing.Point 380,154)
))
$g.FillPath($cream, $leftEar)
$g.FillPath($cream, $rightEar)
$g.DrawPath($outline, $leftEar)
$g.DrawPath($outline, $rightEar)
$g.FillPolygon($pink, [System.Drawing.Point[]]@(
  (New-Object System.Drawing.Point 163,138),
  (New-Object System.Drawing.Point 180,92),
  (New-Object System.Drawing.Point 206,148)
))
$g.FillPolygon($pink, [System.Drawing.Point[]]@(
  (New-Object System.Drawing.Point 306,148),
  (New-Object System.Drawing.Point 332,92),
  (New-Object System.Drawing.Point 349,138)
))

$g.FillEllipse($cream, 98, 106, 316, 316)
$g.DrawEllipse($outline, 98, 106, 316, 316)

$g.DrawLine($stripe, 256, 116, 256, 184)
$g.DrawCurve($stripeThin, [System.Drawing.Point[]]@(
  (New-Object System.Drawing.Point 202,126),
  (New-Object System.Drawing.Point 226,154),
  (New-Object System.Drawing.Point 238,188)
))
$g.DrawCurve($stripeThin, [System.Drawing.Point[]]@(
  (New-Object System.Drawing.Point 310,126),
  (New-Object System.Drawing.Point 286,154),
  (New-Object System.Drawing.Point 274,188)
))
$g.DrawCurve($stripeThin, [System.Drawing.Point[]]@(
  (New-Object System.Drawing.Point 148,198),
  (New-Object System.Drawing.Point 185,206),
  (New-Object System.Drawing.Point 210,228)
))
$g.DrawCurve($stripeThin, [System.Drawing.Point[]]@(
  (New-Object System.Drawing.Point 364,198),
  (New-Object System.Drawing.Point 327,206),
  (New-Object System.Drawing.Point 302,228)
))

$g.FillEllipse($cream2, 166, 248, 180, 118)
$g.FillEllipse($white, 166, 226, 64, 64)
$g.FillEllipse($white, 282, 226, 64, 64)
$g.FillEllipse($ink, 184, 238, 34, 42)
$g.FillEllipse($ink, 294, 238, 34, 42)
$g.FillEllipse((Brush "#FFFFFFCC"), 194, 244, 10, 10)
$g.FillEllipse((Brush "#FFFFFFCC"), 304, 244, 10, 10)

$g.FillEllipse($cheek, 142, 294, 58, 32)
$g.FillEllipse($cheek, 312, 294, 58, 32)
$g.FillEllipse($pink, 236, 292, 40, 28)
$mouthPen = Pen "#6A4B38" 8
$g.DrawArc($mouthPen, 218, 304, 38, 38, 15, 125)
$g.DrawArc($mouthPen, 256, 304, 38, 38, 40, 125)

$g.DrawLine((Pen "#6A4B38" 6), 174, 306, 124, 294)
$g.DrawLine((Pen "#6A4B38" 6), 176, 322, 122, 326)
$g.DrawLine((Pen "#6A4B38" 6), 338, 306, 388, 294)
$g.DrawLine((Pen "#6A4B38" 6), 336, 322, 390, 326)

$pngPath = Join-Path (Resolve-Path ".\build") "icon.png"
$icoPath = Join-Path (Resolve-Path ".\build") "icon.ico"
$bmp.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)

$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$png = $ms.ToArray()
$fs = [System.IO.File]::Create($icoPath)
$bw = New-Object System.IO.BinaryWriter($fs)
$bw.Write([UInt16]0)
$bw.Write([UInt16]1)
$bw.Write([UInt16]1)
$bw.Write([byte]0)
$bw.Write([byte]0)
$bw.Write([byte]0)
$bw.Write([byte]0)
$bw.Write([UInt16]1)
$bw.Write([UInt16]32)
$bw.Write([UInt32]$png.Length)
$bw.Write([UInt32]22)
$bw.Write($png)
$bw.Close()
$fs.Close()
$ms.Dispose()
$g.Dispose()
$bmp.Dispose()

Write-Host "Generated:"
Get-ChildItem ".\build\icon.*" | Select-Object FullName, Length
