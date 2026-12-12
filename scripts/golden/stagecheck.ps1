# NEKO SABER BEAT! stage check (docs/STAGE_POLICY.md)
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts\golden\stagecheck.ps1 -Stage 3          # one stage
#   powershell -ExecutionPolicy Bypass -File scripts\golden\stagecheck.ps1 -Stage 3,4,5      # several
#   powershell -ExecutionPolicy Bypass -File scripts\golden\stagecheck.ps1                   # every stages/sNNN.js
# Plays each stage through in the real game (headless Chrome/Edge, virtual time) and checks it (see stagecheck.js).
# Exit code 0 = every stage passed, 1 = a stage failed, 2 = the check itself could not run.
param([string]$Stage, [int]$Port = 8817, [int]$TimeoutSec = 600)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'headless.ps1')
$repo = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$list = @($Stage -split "[,\s]+" | Where-Object { $_ -match "^\d+$" } | ForEach-Object { [int]$_ })
if (-not $list.Count) {
  $list = @(Get-ChildItem (Join-Path $repo 'stages') -Filter 's*.js' | Where-Object { $_.Name -match '^s(\d{3})\.js$' } |
    ForEach-Object { [int]$Matches[1] } | Sort-Object)
}
if (-not $list.Count) { Write-Host 'no stages found'; exit 2 }
$r = Invoke-HeadlessPage -Repo $repo -Port $Port -Page ('scripts/golden/stagecheck.html?stages=' + ($list -join ',')) -TimeoutSec $TimeoutSec
if ($r.status -ne 'done') { Write-Host "stage check could not run ($($r.status)): $($r.text)"; exit 2 }
Write-Host $r.text
if ($r.text -match 'RESULT PASS') { exit 0 }
exit 1
