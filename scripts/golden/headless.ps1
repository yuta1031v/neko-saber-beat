# Shared by golden.ps1 and stagecheck.ps1: serve the repo on its own port, open one page in headless Chrome/Edge,
# and wait for the page to POST its result to /__golden?status=done|error.
# Returns @{ status = 'done' | 'error' | 'timeout' | 'nobrowser'; text = <posted body> }.
function Invoke-HeadlessPage {
  param([string]$Repo, [int]$Port, [string]$Page, [int]$TimeoutSec)
  $utf8 = New-Object System.Text.UTF8Encoding($false)
  $work = Join-Path $env:TEMP 'nsb_golden'
  New-Item -ItemType Directory -Force $work | Out-Null
  $browser = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $browser) { return @{ status = 'nobrowser'; text = 'Chrome / Edge not found' } }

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
      "http://localhost:$Port/$Page")
    $proc = Start-Process -FilePath $browser -ArgumentList $bargs -PassThru -WindowStyle Hidden
    $deadline = (Get-Date).AddSeconds($TimeoutSec)
    while (-not $status) {
      $left = ($deadline - (Get-Date)).TotalMilliseconds
      if ($left -le 0) { return @{ status = 'timeout'; text = "timed out after $TimeoutSec s" } }
      $task = $listener.GetContextAsync()
      if (-not $task.Wait([int][Math]::Min($left, 2147483647))) { return @{ status = 'timeout'; text = "timed out after $TimeoutSec s" } }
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
        if ($path -eq '__progress') {
          $rd = New-Object System.IO.StreamReader($ctx.Request.InputStream, $utf8)
          Write-Host ('  ... ' + $rd.ReadToEnd()); $rd.Close()
          $ctx.Response.StatusCode = 204
          continue
        }
        if ([string]::IsNullOrEmpty($path)) { $path = 'index.html' }
        $full = [System.IO.Path]::GetFullPath((Join-Path $Repo $path))
        if (-not $full.StartsWith($Repo) -or -not (Test-Path $full -PathType Leaf)) { $ctx.Response.StatusCode = 404; continue }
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
  return @{ status = $status; text = $txt.Replace("`r`n", "`n") }
}
