# NEKO SABER BEAT! golden check (docs/STAGE_POLICY.md, phase 0)
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts\golden\golden.ps1            # compare with baseline.json
#   powershell -ExecutionPolicy Bypass -File scripts\golden\golden.ps1 -Update    # rewrite baseline.json (only with a reason in the commit)
# Serves the repo itself on its own port (separate origin = separate save data), opens capture.html in headless Chrome/Edge,
# receives the result (POST /__golden) and compares it with scripts/golden/baseline.json.
# Exit code 0 = identical, 1 = different, 2 = capture failed.
param([switch]$Update, [int]$Port = 8819, [int]$TimeoutSec = 300)
$ErrorActionPreference = 'Stop'
$repo = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$baseline = Join-Path $PSScriptRoot 'baseline.json'
$work = Join-Path $env:TEMP 'nsb_golden'
New-Item -ItemType Directory -Force $work | Out-Null
$current = Join-Path $work 'current.json'
$utf8 = New-Object System.Text.UTF8Encoding($false)

$browser = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) { Write-Host 'Chrome / Edge not found'; exit 2 }

$mime = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'application/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.glb' = 'model/gltf-binary'; '.png' = 'image/png'; '.json' = 'application/json' }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
$prof = Join-Path $work ('profile_' + [guid]::NewGuid().ToString('N'))
$proc = $null
$status = $null; $txt = $null
try {
  $bargs = @('--headless=new', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
    "--user-data-dir=$prof", '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,900',
    "http://localhost:$Port/scripts/golden/capture.html")
  $proc = Start-Process -FilePath $browser -ArgumentList $bargs -PassThru -WindowStyle Hidden
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while (-not $status) {
    $left = ($deadline - (Get-Date)).TotalMilliseconds
    if ($left -le 0) { Write-Host "capture timed out after $TimeoutSec s"; exit 2 }
    $task = $listener.GetContextAsync()
    if (-not $task.Wait([int][Math]::Min($left, 2147483647))) { Write-Host "capture timed out after $TimeoutSec s"; exit 2 }
    $ctx = $task.Result
    try {
      $path = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
      if ($path -eq '__golden') {
        $rd = New-Object System.IO.StreamReader($ctx.Request.InputStream, $utf8)
        $txt = $rd.ReadToEnd(); $rd.Close()
        $status = $ctx.Request.QueryString['status']
        $ctx.Response.StatusCode = 204
        continue
      }
      if ([string]::IsNullOrEmpty($path)) { $path = 'index.html' }
      $full = [System.IO.Path]::GetFullPath((Join-Path $repo $path))
      if (-not $full.StartsWith($repo) -or -not (Test-Path $full -PathType Leaf)) { $ctx.Response.StatusCode = 404; continue }
      $ext = [System.IO.Path]::GetExtension($full).ToLower()
      $ctx.Response.ContentType = $(if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' })
      $ctx.Response.Headers.Add('Cache-Control', 'no-cache')
      $bytes = [System.IO.File]::ReadAllBytes($full)
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } catch { } finally { try { $ctx.Response.Close() } catch { } }
  }
} finally {
  if ($proc) { try { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue } catch { } }
  Get-CimInstance Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine.Contains($prof) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  $listener.Stop()
  Start-Sleep -Milliseconds 300
  Remove-Item -Recurse -Force $prof -ErrorAction SilentlyContinue
}

$txt = $txt.Replace("`r`n", "`n")
if ($status -ne 'done') { Write-Host "capture failed: $txt"; exit 2 }
[System.IO.File]::WriteAllText($current, $txt + "`n", $utf8)
if ($Update) {
  [System.IO.File]::WriteAllText($baseline, $txt + "`n", $utf8)
  Write-Host "baseline updated: $baseline"
  exit 0
}
if (-not (Test-Path $baseline)) { Write-Host 'no baseline yet: run with -Update first'; exit 2 }
$a = [System.IO.File]::ReadAllText($baseline, $utf8).Replace("`r`n", "`n")
$b = [System.IO.File]::ReadAllText($current, $utf8)
if ($a -eq $b) { Write-Host 'GOLDEN OK: identical to baseline.json'; exit 0 }
Write-Host 'GOLDEN DIFF: differs from baseline.json'
& git -C $repo --no-pager diff --no-index --stat -- $baseline $current
& git -C $repo --no-pager diff --no-index -U1 -- $baseline $current | Select-Object -First 80
Write-Host "full output: $current"
exit 1
