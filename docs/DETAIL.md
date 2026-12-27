# Ansys MCP (`dsh-ansys-mcp`)

Connects **DeepSeek Harness** to the official local **Ansys PyMAPDL MCP** (`ansys-mapdl-mcp`) and **PyMechanical MCP** (`ansys-mechanical-mcp`) servers, paired with a layered FEA engineering skill and Windows diagnostics.

## What this bundle provides

- **Auto-detected MCP registration (`ctx.mcpManager`)**:
  - Discovers the newest local `AWP_ROOT*` installation (Ansys 2024 R2–2026 R1), `ANSYSLMD_LICENSE_FILE`, and your `uv`/Python virtual environment (`~/ansys-mcp/.venv`, `~/.ansys-mcp/.venv`, or `ANSYS_MCP_PYTHON`).
  - Mounts `ansys-mapdl` (5 base + 11 dynamic session tools) and `ansys-mechanical` (28 static tools via `--static-tools`), with optional `ansys-fluent` toggle.
  - Preserves existing user-configured server entries without conflict.
- **Bundled `ansys-mcp` engineering skill (`ctx.skills`)**:
  - Enforces unit consistency, analytical sanity bounds before solving, reaction-force equilibrium verification (`FSUM`), and clean zero-argument teardown (`disconnect_from_mapdl({})` / `disconnect_from_mechanical({})`).
  - Ships verified Ansys 2026 R1 runbooks (`references/mapdl-workflow.md`, `references/mechanical-workflow.md`, `references/windows-traps-and-ops.md`) and PowerShell diagnostic/orphan-cleanup scripts.

## Prerequisites

1. A local Ansys installation with a valid license (tested on Windows 11 + Ansys 2026 R1).
2. A Python 3.12–3.13 virtual environment with the official Ansys MCP packages:

```powershell
mkdir "$HOME\ansys-mcp"
cd "$HOME\ansys-mcp"
uv venv --python 3.13 .venv
uv pip install --python .\.venv\Scripts\python.exe ansys-mapdl-mcp ansys-mechanical-mcp
```
