# dsh-ansys-mcp

English | [中文](README.zh.md)

**Ansys PyMAPDL & PyMechanical MCP plugin bundle + FEA engineering skill for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).**

`dsh-ansys-mcp` brings official Ansys simulation automation into DeepSeek Harness with zero manual YAML editing:

- **Auto-detects** your local Ansys installation (`AWP_ROOT261`, `AWP_ROOT252`, `AWP_ROOT251`, etc.), `ANSYSLMD_LICENSE_FILE`, and Python/`uv` MCP virtual environment.
- **Registers official stdio MCP servers** on `ctx.mcpManager`:
  - `ansys-mapdl` (`ansys.mapdl.mcp` — 5 base tools + 11 dynamic session tools after launch)
  - `ansys-mechanical` (`ansys.mechanical.mcp --static-tools` — 28 static tools)
  - Optional `ansys-fluent` (`ansys.fluent.mcp`, off by default)
- **Ships a layered `ansys-mcp` Skill** on `ctx.skills` (absolute `resourceBase` so `references/` and `scripts/` resolve from any install path), encoding verified Ansys 2026 R1 pitfalls, FEA verification guardrails, and PowerShell health/orphan-cleanup scripts.

## Prerequisites

1. Local Ansys installation (tested on Windows 11 + Ansys 2026 R1) with an active license.
2. Python 3.12–3.13 virtual environment containing the official Ansys MCP packages:

```powershell
mkdir "$HOME\ansys-mcp"
cd "$HOME\ansys-mcp"
uv venv --python 3.13 .venv
uv pip install --python .\.venv\Scripts\python.exe ansys-mapdl-mcp ansys-mechanical-mcp
```

## Install in DeepSeek Harness

```bash
# Via npm (once published)
dsh plugin --profile desktop add dsh-ansys-mcp

# Or directly from GitHub
dsh plugin --profile desktop add github:iridite/dsh-ansys-mcp
```

Or add the Format-1 market index URL in **Plugins → Discover → Index sources**:

```text
https://cdn.jsdelivr.net/gh/iridite/dsh-ansys-mcp@main/market/index.json
```

## Optional Configuration (`cordis.patch.yml`)

Zero config is required when your venv lives at `~/ansys-mcp/.venv` and `AWP_ROOT*` is set. Override any detected value in your profile's `cordis.patch.yml`:

```yaml
- id: ansys-mcp
  name: dsh-ansys-mcp
  config:
    pythonPath: 'C:\Users\You\ansys-mcp\.venv\Scripts\python.exe'
    ansysRoot: 'C:\Program Files\ANSYS Inc\v261'
    ansysVersion: '261'
    licenseFile: '1055@localhost'
    startupTimeoutMs: 60000
    toolCallTimeoutMs: 300000
    servers:
      mapdl:
        enabled: true
      mechanical:
        enabled: true
        staticTools: true
      fluent:
        enabled: false
```

## Verified Ansys 2026 R1 Pitfalls Covered by the Bundled Skill

- **Zero-argument disconnect**: `disconnect_from_mapdl` and `disconnect_from_mechanical` enforce `additionalProperties: false`; passing extra keys (e.g. `exit_instance`) fails validation and leaves `AnsysWBU.exe` orphaned. Always pass `{}`.
- **PyMechanical 2026 R1 API differences**: use `ExtAPI.Application.ActiveUnitSystem` or `ExtAPI.DataModel.Project.UnitSystem` (`ExtAPI.Application.UnitSystem` raises `AttributeError`), and `ExtAPI.DataModel.Project.ProductVersion`.
- **ASCII-safe `run_python_script` returns**: serialize return expressions via `json.dumps(..., ensure_ascii=True)` to avoid encoding failures on non-English Windows hosts; navigate localized tree nodes (`项目` / `模型`) via object properties or `find_objects(category=...)`.
- **Engineering verification loop**: define units and analytical sanity bounds before solving, check `FSUM` global equilibrium after solving, and clean up sessions when finished.

## Verification

```bash
npm run check
npm test
```

## License

MIT — see [LICENSE](LICENSE).
