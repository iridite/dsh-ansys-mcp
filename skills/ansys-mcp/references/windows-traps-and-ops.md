# Windows & Ansys Operational Runbook

## 1. Environment Variables and Auto-Detection

`dsh-ansys-mcp` automatically discovers:
- The newest `AWP_ROOT<ver>` environment variable (e.g. `AWP_ROOT261`, `AWP_ROOT252`, `AWP_ROOT251`) or standard Ansys install roots (`C:\Program Files\ANSYS Inc\v*`, `/usr/ansys_inc/v*`).
- `ANSYSLMD_LICENSE_FILE` (e.g. `1055@localhost` or `1055@license-server`).
- The MCP Python interpreter from plugin config `pythonPath`, `ANSYS_MCP_PYTHON`, or default `uv` virtual environments (`~\ansys-mcp\.venv`, `~\.ansys-mcp\.venv`, `~\.dsh\ansys-mcp\.venv`).

## 2. Process Boundaries (Never Kill Live MCP Daemons)

Distinguish two process groups when inspecting the host:

1. **Long-lived DeepSeek Harness MCP stdio servers (KEEP RUNNING)**:
   - `python.exe` with command line `-m ansys.mapdl.mcp` or `-m ansys.mechanical.mcp --static-tools` (parent: `DeepSeek Harness.exe`)
   - Their child `_interactive_python.py` worker processes
2. **Per-session Ansys solver processes (SHOULD EXIT AFTER DISCONNECT)**:
   - `ansys261.exe` / `ansys252.exe` / `MAPDL.exe` (launched by `launch_mapdl_session`)
   - `AnsysWBU.exe` (launched by `launch_mechanical`)

Run `scripts/ansys_health_check.ps1` for a read-only check of both groups, and `scripts/cleanup_ansys_orphans.ps1` (dry-run by default; `-Apply` to terminate) to remove only orphaned solver processes.

## 3. Common Error Signatures and Fixes

| Symptom / Error | Root Cause | Fix |
|---|---|---|
| `1 validation error for call[disconnect_from_mechanical]: Unexpected keyword argument` | Passed extra arguments (e.g. `exit_instance`) to disconnect tool | Call with empty object `{}`. Check and clean any orphaned `AnsysWBU.exe` with `scripts/cleanup_ansys_orphans.ps1`. |
| `'MechanicalApplication' object has no attribute 'UnitSystem'` | Outdated API property on Ansys 2026 R1 | Use `ExtAPI.Application.ActiveUnitSystem` or `ExtAPI.DataModel.Project.UnitSystem`. |
| Encoding error on `run_python_script` response | Script returned raw non-ASCII text | Serialize with `json.dumps(obj, ensure_ascii=True)`. |
| `The results file (file.rst) is not available` in `check_mapdl_status` | Checked status before running `SOLVE` | Expected prior to solving; ignore until after `SOLVE`. |
| License checkout failure / `Failover feature ... is not available` | License service stopped or `ANSYSLMD_LICENSE_FILE` unset | Run `scripts/ansys_health_check.ps1`; confirm license service is running and port `1055` is reachable. |
| `MapdlCommandIgnoredError` on `*GET,NODE,n,S,...` | Queried a midside node on quadratic `SOLID186`/`SOLID187` (stresses only exist on corner nodes) | Issue `NSLE,S,CORNER` before nodal stress queries. |
| `run_python_code` returns truncated/empty stdout on long ops | `ansys-common-mcp` `PersistentPythonSession` stops reading stdout after ~1.2 s of silence | Run `VMESH`/`SOLVE` via `run_multiple_mapdl_commands`; use APDL `*VGET`/`*VSCFUN` instead of per-node Python gRPC loops. |
| MAPDL launch hangs, lockfile error, or C: drive fills up | Reused `run_location` with stale `.lock`, leftover solver, or large sparse matrix temp files on small system drive | Place `run_location` in a clean ASCII subfolder on a data drive with ample free space (e.g. `D:\ansys_runs\<case>`) and verify no orphan solver processes remain. |
