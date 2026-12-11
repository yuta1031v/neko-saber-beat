# NEKO SABER BEAT! (BuzzDemo11) local server - zero dependencies (PowerShell HttpListener)
# Usage: powershell -ExecutionPolicy Bypass -File serve.ps1 [-Port 8811]
param([int]$Port = 8811, [string]$Root = $PSScriptRoot)
$mime = @{ ".html"="text/html; charset=utf-8"; ".js"="application/javascript; charset=utf-8"; ".css"="text/css; charset=utf-8";
  ".glb"="model/gltf-binary"; ".png"="image/png"; ".gif"="image/gif"; ".mp4"="video/mp4"; ".json"="application/json"; ".svg"="image/svg+xml"; ".wav"="audio/wav" }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "NEKO SABER BEAT! BuzzDemo11 -> http://localhost:$Port/"
Write-Host "  15s promo : http://localhost:$Port/?autopro=1"
Write-Host "  shots     : http://localhost:$Port/?shot=1 .. ?shot=4"
Write-Host "  cover loop: http://localhost:$Port/?cover=1"
$rootFull = [System.IO.Path]::GetFullPath($Root)
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  try {
    $path = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrEmpty($path)) { $path = "index.html" }
    $full = [System.IO.Path]::GetFullPath((Join-Path $Root $path))
    if (-not $full.StartsWith($rootFull) -or -not (Test-Path $full -PathType Leaf)) { $ctx.Response.StatusCode = 404; $ctx.Response.Close(); continue }
    $ext = [System.IO.Path]::GetExtension($full).ToLower()
    $ctx.Response.ContentType = $(if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" })
    $ctx.Response.Headers.Add("Cache-Control", "no-cache")
    $bytes = [System.IO.File]::ReadAllBytes($full)
    $ctx.Response.ContentLength64 = $bytes.Length
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
  } catch { } finally { try { $ctx.Response.Close() } catch { } }
}
