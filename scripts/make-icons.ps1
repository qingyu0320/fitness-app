Add-Type -AssemblyName System.Drawing

function New-Icon([int]$size, [string]$path) {
  $bmp = [System.Drawing.Bitmap]::new($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::Transparent)

  # 蓝色圆形背景
  $bg = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 37, 125, 224))
  $margin = [int]($size * 0.04)
  $rect = [System.Drawing.Rectangle]::new($margin, $margin, $size - 2 * $margin, $size - 2 * $margin)
  $g.FillEllipse($bg, $rect)

  # 白色哑铃：横杠 + 两侧配重
  $white = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::White)
  $c = $size / 2
  $barH = [int]($size * 0.09)
  $barW = [int]($size * 0.36)
  $plateW = [int]($size * 0.16)
  $plateH = [int]($size * 0.34)

  $g.FillRectangle($white, $c - $barW / 2, $c - $barH / 2, $barW, $barH)
  $g.FillRectangle($white, $c - $barW / 2 - $plateW, $c - $plateH / 2, $plateW, $plateH)
  $g.FillRectangle($white, $c + $barW / 2, $c - $plateH / 2, $plateW, $plateH)

  $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

New-Icon 192 'D:\js_app\public\pwa-192.png'
New-Icon 512 'D:\js_app\public\pwa-512.png'
Write-Host 'icons generated'
