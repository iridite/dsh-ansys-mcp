![dsh-ansys-mcp hero banner](../assets/hero-banner.png)

# Ansys MCP (`dsh-ansys-mcp`)

Connects **DeepSeek Harness** to the official local **Ansys PyMAPDL MCP** (`ansys-mapdl-mcp`) and **PyMechanical MCP** (`ansys-mechanical-mcp`) servers, paired with a layered FEA engineering skill and Windows diagnostics.

![Live PyMAPDL 2026 R1 verification](../assets/screenshot-live-solve.png)

## What this bundle provides

- **Auto-detected MCP registration (`ctx.mcpManager`)**: discovers local `AWP_ROOT*` (Ansys 2024 R2–2026 R1), `ANSYSLMD_LICENSE_FILE`, and `uv`/Python venvs; mounts `ansys-mapdl` (5 base + 11 dynamic tools) and `ansys-mechanical` (28 static tools), plus optional `ansys-fluent`.
- **Bundled `ansys-mcp` engineering skill (`ctx.skills`)**: enforces unit consistency, analytical bounds before solving, `FSUM` reaction equilibrium verification, and empty-argument `{}` teardown, with verified 2026 R1 runbooks and PowerShell diagnostic/orphan-cleanup scripts.

![Health check and skill verification](../assets/screenshot-health-check.png)

> Unofficial community plugin (MIT). Requires your own locally installed, properly licensed Ansys software (BYOL). Not affiliated with or endorsed by Ansys, Inc.
