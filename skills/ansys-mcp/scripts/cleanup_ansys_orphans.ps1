<#
.SYNOPSIS
  Inspect and optionally terminate orphaned Ansys MAPDL (ansys*.exe / MAPDL.exe)
  and Mechanical (AnsysWBU.exe) solver processes without touching DeepSeek Harness
  or its long-lived Python MCP stdio servers.

.PARAMETER Apply
  Actually terminate matched solver processes. Without -Apply, runs in dry-run mode.

.PARAMETER Target
  Which solver family to inspect/clean: 'all' (default), 'mapdl', or 'mechanical'.
#>
param(
  [switch]$Apply,
  [ValidateSet('all', 'mapdl', 'mechanical')]
  [string]$Target = 'all'
)

$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'

$pattern = switch ($Target) {
  'mapdl'      { '^(ansys\d{3}|MAPDL)\.exe$' }
  'mechanical' { '^AnsysWBU\.exe$' }
  default      { '^(ansys\d{3}|MAPDL|AnsysWBU)\.exe$' }
}

$procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -match $pattern }

if (-not $procs) {
  "No matching Ansys solver processes found (Target=$Target)."
  exit 0
}

"Matched Ansys solver processes (Target=$Target, Mode=$(if ($Apply) {'APPLY'} else {'DRY-RUN'})):"
foreach ($p in $procs) {
  $parent = Get-CimInstance Win32_Process -Filter "ProcessId=$($p.ParentProcessId)" -ErrorAction SilentlyContinue
  $cmdShort = if ($p.CommandLine -and $p.CommandLine.Length -gt 120) { $p.CommandLine.Substring(0, 120) + '...' } else { $p.CommandLine }
  "  PID=$($p.ProcessId) NAME=$($p.Name) PPID=$($p.ParentProcessId)($($parent.Name)) CMD=$cmdShort"
  if ($Apply) {
    try {
      Stop-Process -Id $p.ProcessId -Force -ErrorAction Stop
      "    -> STOPPED PID $($p.ProcessId)"
    } catch {
      "    -> FAILED to stop PID $($p.ProcessId): $($_.Exception.Message)"
    }
  }
}

if (-not $Apply) {
  "`nDry-run only. Re-run with -Apply to terminate the listed solver process(es)."
}
