---
name: ansys-mcp
description: >-
  Operational workflow, finite-element verification discipline, and Ansys 2024 R2–2026 R1
  pitfall runbook for the official local Ansys MCP servers: ansys-mapdl (PyMAPDL MCP)
  and ansys-mechanical (PyMechanical MCP). Load before any task involving Ansys
  MAPDL/APDL modeling, PyMAPDL sessions, Ansys Mechanical scripting, Workbench/Mechanical
  inspection or solving, FEA post-processing, or Ansys license and process troubleshooting.
---

# Ansys MCP Workflow and Engineering Guardrails

This skill pairs DeepSeek Harness with the official local Ansys MCP servers:

- `ansys-mapdl` (`python -m ansys.mapdl.mcp`): PyMAPDL MCP server for APDL/MAPDL parametric modeling, meshing, solving, and result extraction. Exposes 5 base tools before launch and adds 11 session tools dynamically after `launch_mapdl_session` or `connect_to_mapdl`.
- `ansys-mechanical` (`python -m ansys.mechanical.mcp --static-tools`): PyMechanical MCP server for Mechanical model-tree inspection, scripting, solving, and post-processing. Exposes all 28 tools statically.

Always call the exact tool names visible in the current tool list (in DeepSeek Harness, MCP tools use the `mcp__ansys-mapdl__*` and `mcp__ansys-mechanical__*` prefixes).

## 1. Choose the Right Server

| Task | Server | Why |
|---|---|---|
| Parametric APDL command streams, beam/shell/solid/axisymmetric studies, contact or multi-load-step batch solving, direct `.rst`/`.cdb` extraction | `ansys-mapdl` | Full APDL and PyMAPDL control, fast batch execution, clean reaction-force (`FSUM`) and nodal queries |
| Existing `.mechdb`/`.mechdat` projects, Mechanical model tree inspection, property edits, CAD-based Mechanical analyses, ACT/PyMechanical scripting | `ansys-mechanical` | Native Mechanical object tree, `find_objects`, `describe_api`, `check_script`, `preview_property_change`, `solve_analysis` |

## 2. Non-Negotiable Engineering Rules

1. **Define physics and unit system before touching the solver**: state geometry dimensions, material constants, boundary conditions, load magnitudes, target outputs, and one consistent unit system (for structural FEA, either SI `m - kg - s - N - Pa` or `mm - tonne - s - N - MPa`; never mix `mm` geometry with `Pa` modulus).
2. **Compute an analytical sanity bound first** whenever a simplified closed-form estimate exists (beam deflection/bending stress, axial stress, Lame cylinder stress, natural frequency, total applied force). Compare the solved FEA value against this bound before reporting.
3. **Separate modeling from solving and verify before trusting results**:
   - Inspect mesh count, boundary conditions, and load application before solving.
   - After solving, verify global force/moment equilibrium (reaction sum balances applied load) and inspect solver output for errors, warnings, or non-convergence.
   - Report actual numbers read back from the live session or `.rst` file.
4. **Keep sessions short-lived and always disconnect cleanly**:
   - State clearly before launching a solver that it starts a local Ansys process and checks out a license.
   - Use an isolated ASCII working directory per task on a data drive with ample free space (large 3D sparse solves generate tens of GB of temporary `.rst`/matrix files).
   - Always call `disconnect_from_mapdl` or `disconnect_from_mechanical` with **empty arguments `{}`** when finished (unless the user explicitly asks to keep the session open).
5. **Respect verified MCP runtime constraints**:
   - In `ansys-mapdl`, run meshing (`VMESH`) and solving (`SOLVE`) via `run_multiple_mapdl_commands` — not `run_python_code` (whose persistent Python bridge stops reading stdout after ~1.2 s of silence).
   - Before querying nodal stresses (`*GET,NODE,n,S,...`) on quadratic elements (`SOLID186`/`SOLID187`), select corner nodes first (`NSLE,S,CORNER`) to avoid `MapdlCommandIgnoredError` on midside nodes.

## 3. First-Time Setup (If MCP Tools Are Not Yet Registered)

If the user has Ansys installed locally but has not created the Python MCP environment yet:

```powershell
mkdir "$HOME\ansys-mcp"
cd "$HOME\ansys-mcp"
uv venv --python 3.13 .venv
uv pip install --python .\.venv\Scripts\python.exe ansys-mapdl-mcp ansys-mechanical-mcp
```

Then restart or reload DeepSeek Harness (or set `pythonPath` in the `dsh-ansys-mcp` plugin configuration).

## 4. Reference Guides and Scripts

Load the matching reference file before running non-trivial workflows:

- `references/mapdl-workflow.md` — PyMAPDL 5 base + 11 dynamic tools, APDL modeling/element/contact checklist, equilibrium and post-processing queries, and verified MCP runtime caveats.
- `references/mechanical-workflow.md` — PyMechanical 28-tool workflow, verified Ansys 2026 R1 API quirks (`ActiveUnitSystem`, `ProductVersion`, non-English locale tree names, ASCII return rule, `disconnect_from_mechanical({})`).
- `references/biomechanics-workflow.md` — Orthopedic (shoulder/humerus) and cranial (3-layer cortical/diploë) FEA material ranges, `SOLID187` vs `SHELL181` selection, `RBE3` physiological loading, CT-to-FEA roadmap, and verified 2026 R1 benchmarks.
- `references/windows-traps-and-ops.md` — License service checks, `AWP_ROOT*` variables, orphan solver process boundaries, common error signatures, and recovery steps.

Operational PowerShell scripts bundled with this skill:

- `scripts/ansys_health_check.ps1` — Read-only check of detected Ansys installs, license manager, MCP Python packages, Harness MCP daemons, and active solver processes.
- `scripts/cleanup_ansys_orphans.ps1` — Dry-run by default; pass `-Apply` only after user confirmation to terminate orphaned MAPDL (`ansys*.exe`) or Mechanical (`AnsysWBU.exe`) solver processes without touching Harness MCP servers.
