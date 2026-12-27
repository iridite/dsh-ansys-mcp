<#
.SYNOPSIS
  Read-only health check for local Ansys installations, license manager,
  Python/uv MCP environment, DeepSeek Harness MCP stdio servers, and active
  MAPDL/Mechanical solver processes.
#>
param(
  [string]$PythonPath = ''
)

$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'

# Detect newest AWP_ROOT* from process or machine environment
$awpVars = @()
foreach ($scope in 'Process', 'Machine') {
  $vars = [Environment]::GetEnvironmentVariables($scope)
  foreach ($k in $vars.Keys) {
    if ($k -match '^AWP_ROOT(\d{3})$') {
      $awpVars += [PSCustomObject]@{ Name = $k; Version = [int]$Matches[1]; Path = $vars[$k]; Scope = $scope }
    }
  }
}
$latestAwp = $awpVars | Sort-Object Version -Descending | Select-Object -First 1

if (-not $PythonPath) {
  $candidates = @(
    $env:ANSYS_MCP_PYTHON,
    (Join-Path $HOME 'ansys-mcp\.venv\Scripts\python.exe'),
    (Join-Path $HOME '.ansys-mcp\.venv\Scripts\python.exe'),
    (Join-Path $HOME '.dsh\ansys-mcp\.venv\Scripts\python.exe')
  ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }
  $PythonPath = $candidates | Select-Object -First 1
}

"=== 1. ENVIRONMENT & INSTALL ==="
if ($latestAwp) {
  "Detected Ansys         = $($latestAwp.Name) ($($latestAwp.Scope)) -> $($latestAwp.Path)"
  $ver = $latestAwp.Version
  "MAPDL exe exists       = $(Test-Path -LiteralPath (Join-Path $latestAwp.Path "ansys\bin\winx64\ansys$ver.exe"))"
  "Mechanical exe exists  = $(Test-Path -LiteralPath (Join-Path $latestAwp.Path 'aisol\bin\winx64\AnsysWBU.exe'))"
} else {
  "Detected Ansys         = (no AWP_ROOT* env var found)"
}
"ANSYSLMD_LICENSE_FILE  = $(if ($env:ANSYSLMD_LICENSE_FILE) { $env:ANSYSLMD_LICENSE_FILE } else { [Environment]::GetEnvironmentVariable('ANSYSLMD_LICENSE_FILE','Machine') })"
"MCP venv python        = $(if ($PythonPath) { $PythonPath } else { '(not found)' })"

if ($PythonPath -and (Test-Path -LiteralPath $PythonPath)) {
  "=== 2. MCP PYTHON PACKAGES ==="
  & $PythonPath -c "import importlib.metadata as m, sys; print('python:', sys.version.split()[0]); [print(f'{p}: {m.version(p)}') for p in ['ansys-mapdl-mcp','ansys-mechanical-mcp','ansys-fluent-mcp','ansys-mapdl-core','ansys-mechanical-core'] if p in {d.metadata['Name'].lower() for d in m.distributions()}]" 2>&1
}

"=== 3. LICENSE SERVICE & PORT 1055 ==="
$svc = Get-Service -Name '*ANSYS*License*' -ErrorAction SilentlyContinue
if ($svc) {
  $svc | Select-Object Name, Status, StartType | Format-Table -AutoSize | Out-String
} else {
  "(no local ANSYS License service found - may be using a remote license server)"
}
$listen1055 = Get-NetTCPConnection -LocalPort 1055 -State Listen -ErrorAction SilentlyContinue
"TCP 1055 listening     = $([bool]$listen1055)"

"=== 4. HARNESS MCP STDIO SERVERS (KEEP RUNNING) ==="
$mcpProcs = Get-CimInstance Win32_Process -Filter "Name='python.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match 'ansys\.(mapdl|mechanical|fluent)\.mcp' }
if ($mcpProcs) {
  foreach ($p in $mcpProcs) {
    $parent = Get-CimInstance Win32_Process -Filter "ProcessId=$($p.ParentProcessId)" -ErrorAction SilentlyContinue
    "PID=$($p.ProcessId) PPID=$($p.ParentProcessId)($($parent.Name)) CMD=$($p.CommandLine)"
  }
} else {
  "(none running)"
}

"=== 5. ACTIVE ANSYS SOLVER PROCESSES (MAPDL / MECHANICAL) ==="
$solvers = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -match '^(ansys\d{3}|AnsysWBU|MAPDL)\.exe$' }
if ($solvers) {
  foreach ($s in $solvers) {
    $parent = Get-CimInstance Win32_Process -Filter "ProcessId=$($s.ParentProcessId)" -ErrorAction SilentlyContinue
    "PID=$($s.ProcessId) NAME=$($s.Name) PPID=$($s.ParentProcessId)($($parent.Name)) STARTED=$($s.CreationDate)"
  }
} else {
  "(none running)"
}
