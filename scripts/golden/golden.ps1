# NEKO SABER BEAT! golden check (docs/STAGE_POLICY.md, phase 0)
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts\golden\golden.ps1            # compare with baseline.json
#   powershell -ExecutionPolicy Bypass -File scripts\golden\golden.ps1 -Update    # rewrite baseline.json (only with a reason in the commit)
# Serves the repo itself on its own port (separate origin = separate save data), opens capture.html in headless Chrome/Edge,
# receives the result (POST /__golden) and compares it with scripts/golden/baseline.json.
# Exit code 0 = identical, 1 = different, 2 = capture failed.
param([switch]$Update, [int]$Port = 8819, [int]$TimeoutSec = 300)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'headless.ps1')
$repo = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$baseline = Join-Path $PSScriptRoot 'baseline.json'
$work = Join-Path $env:TEMP 'nsb_golden'
New-Item -ItemType Directory -Force $work | Out-Null
$current = Join-Path $work 'current.json'
$utf8 = New-Object System.Text.UTF8Encoding($false)

$r = Invoke-HeadlessPage -Repo $repo -Port $Port -Page 'scripts/golden/capture.html' -TimeoutSec $TimeoutSec
$txt = $r.text
if ($r.status -ne 'done') { Write-Host "capture failed ($($r.status)): $txt"; exit 2 }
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
