![dsh-ansys-mcp hero banner](../assets/hero-banner.png)

# Ansys MCP (`dsh-ansys-mcp`)

Connects **DeepSeek Harness** to the official local **Ansys PyMAPDL MCP** (`ansys-mapdl-mcp`, 16 tools) and **PyMechanical MCP** (`ansys-mechanical-mcp`, 28 static tools), paired with a layered FEA engineering skill and Windows diagnostics.

![Real Ansys 2026 R1 3D FEA stress and deformation contours](overviews/fig01-ansys-fea-results-plate.png)

## What this bundle provides

- **Auto-detected MCP registration (`ctx.mcpManager`)**: detects local `AWP_ROOT*` (Ansys 2024 R2–2026 R1), `ANSYSLMD_LICENSE_FILE`, and `uv`/Python venvs; registers `ansys-mapdl` (5 base + 11 dynamic tools) and `ansys-mechanical` (28 static tools via `--static-tools`), with optional `ansys-fluent`.
- **Bundled `ansys-mcp` engineering skill (`ctx.skills`)**: enforces consistent unit systems, analytical sanity bounds before solving, `FSUM` reaction equilibrium checks, and empty-argument `{}` teardown; includes verified 2026 R1 runbooks (MAPDL, Mechanical, Biomechanics, Windows ops) and PowerShell health/orphan-cleanup scripts.

![Health check and skill verification](../assets/screenshot-health-check.png)

> Unofficial community plugin (MIT). Requires your own locally installed, properly licensed Ansys software (BYOL). Not affiliated with or endorsed by Ansys, Inc.
