<div align="center">

<img src="assets/hero-banner.png" alt="dsh-ansys-mcp — Ansys PyMAPDL & PyMechanical MCP Bridge + FEA Skill for DeepSeek Harness" width="100%" />

<br />
<br />

[![Powered by DeepSeek Harness](https://img.shields.io/badge/powered_by-DeepSeek_Harness-4D6BFE?style=for-the-badge&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)
[![Ansys 2024 R2-2026 R1](https://img.shields.io/badge/Ansys-2024_R2_--_2026_R1-FFB71B?style=for-the-badge&logo=ansys&logoColor=black)](https://github.com/ansys)
[![MCP Protocol](https://img.shields.io/badge/MCP-PyMAPDL_%2B_PyMechanical-38BDF8?style=for-the-badge)](https://modelcontextprotocol.io)

[![GitHub Stars](https://img.shields.io/github/stars/iridite/dsh-ansys-mcp?style=flat-square&color=F59E0B)](https://github.com/iridite/dsh-ansys-mcp/stargazers)
[![GitHub Last Commit](https://img.shields.io/github/last-commit/iridite/dsh-ansys-mcp?style=flat-square&color=38BDF8)](https://github.com/iridite/dsh-ansys-mcp/commits/main)
[![Node >=20](https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![DSH Bundle](https://img.shields.io/badge/DSH_Bundle-Format_1_Ready-34D399?style=flat-square)](market/index.json)
[![Tests](https://img.shields.io/badge/Tests-7%2F7_Passing-22C55E?style=flat-square)](test/plugin.test.mjs)

<p>
  <img src="assets/not-backed-by-y.png" alt="Not Backed by Y" height="30" />&nbsp;&nbsp;
  <img src="assets/aha-moment.png" alt="That's an aha moment" height="44" />
</p>

<h3>
  English &nbsp;|&nbsp; <a href="README.zh.md">简体中文</a>
</h3>

<p>
  <strong>Turn DeepSeek Harness into an Ansys FEA Engineering Agent in 30 seconds.</strong><br />
  Auto-detects your local Ansys install &amp; <code>uv</code> venv, mounts the official <strong>PyMAPDL MCP (16 tools)</strong> + <strong>PyMechanical MCP (28 tools)</strong>, and ships battle-tested 2026 R1 verification guardrails.
</p>

</div>

---

## Live Verification & 3D FEA Contour Results

### 1. Real Ansys 2026 R1 3D Finite Element Stress & Deformation Contours

<p align="center">
  <img src="docs/overviews/fig01-ansys-fea-results-plate.png" alt="Real Ansys 2026 R1 3D FEA stress and deformation contours: cantilever SOLID186, humerus SOLID186, 3-layer cranial dome SOLID187, and cranial sandwich SOLID186" width="100%" />
</p>

### 2. PyMAPDL Live Solve Log & Built-in Windows Health Check

<p align="center">
  <img src="assets/screenshot-live-solve.png" alt="Live PyMAPDL 2026 R1 cantilever beam solve through DeepSeek Harness McpClientHost" width="100%" />
</p>

<p align="center">
  <img src="assets/screenshot-health-check.png" alt="PowerShell ansys_health_check.ps1 and DeepSeek Harness Skill + MCP verification" width="100%" />
</p>

---

## Why `dsh-ansys-mcp`?

| Pain Point (Manual Setup) | With `dsh-ansys-mcp` |
|---|---|
| Hand-writing fragile Windows paths & env vars in `cordis.patch.yml` | **Zero-config auto-detection** of newest `AWP_ROOT*`, `ANSYSLMD_LICENSE_FILE`, and `uv` `.venv` |
| PyMechanical hides tools until connection unless flagged | Mounts `ansys-mechanical` with **`--static-tools` (all 28 tools live)** + `ansys-mapdl` (**5 base + 11 dynamic tools**) |
| Agents guess wrong 2026 R1 APIs (`Application.UnitSystem`) or crash on Chinese locale nodes | Bundled **`ansys-mcp` Skill** (`ctx.skills.registerProvider`) encodes verified 2026 R1 APIs, ASCII-safe serialization, and `find_objects` navigation |
| Failed disconnect calls leak orphaned `AnsysWBU.exe` / `ansys261.exe` solvers | Enforces **empty-argument `{}` teardown** + ships dry-run-first `cleanup_ansys_orphans.ps1` |
| Agents report unverified FEA numbers | Built-in **engineering verification loop**: consistent units -> analytical bound -> `SOLVE` -> `FSUM` equilibrium check -> clean disconnect |

---

## Architecture

```mermaid
flowchart LR
    U["User Prompt in DeepSeek Harness"] --> DSH["DeepSeek Harness Runtime"]
    DSH --> SK["ctx.skills · ansys-mcp Skill\n(Guardrails · 2026 R1 Runbooks · PS1 Ops)"]
    DSH --> MM["ctx.mcpManager · dsh-ansys-mcp\n(Auto-Detect AWP_ROOT* + uv venv)"]
    MM -->|stdio| MAPDL["ansys-mapdl-mcp\n5 Base + 11 Dynamic Tools"]
    MM -->|stdio --static-tools| MECH["ansys-mechanical-mcp\n28 Static Tools"]
    MM -.->|optional| FLU["ansys-fluent-mcp\n(Opt-in)"]
    MAPDL -->|gRPC| A1["Local Ansys MAPDL\n(ansys261.exe)"]
    MECH -->|gRPC| A2["Local Ansys Mechanical\n(AnsysWBU.exe)"]
```

---

## 30-Second Quickstart

### Step 1 — Install Official Ansys MCP Servers in a `uv` Venv (Windows)

```powershell
mkdir "$HOME\ansys-mcp"
cd "$HOME\ansys-mcp"
uv venv --python 3.13 .venv
uv pip install --python .\.venv\Scripts\python.exe ansys-mapdl-mcp ansys-mechanical-mcp
```

### Step 2 — Install `dsh-ansys-mcp` in DeepSeek Harness

```bash
# Directly from GitHub (works today)
dsh plugin --profile desktop add github:iridite/dsh-ansys-mcp

# Or via npm (once published)
dsh plugin --profile desktop add dsh-ansys-mcp
```

Or paste the **DSH Format-1 Plugin Market Index** in **Plugins -> Discover -> Index sources**:

```text
https://cdn.jsdelivr.net/gh/iridite/dsh-ansys-mcp@main/market/index.json
```

---

## Try Saying This in DeepSeek Harness

> **Preflight check**
> *"Use Ansys MCP to check local MAPDL and Mechanical installations and list any running solver instances."*

> **End-to-end MAPDL static benchmark**
> *"Launch a 1-core MAPDL session in `C:\temp\ansys_runs\beam`, model a 1 m steel cantilever beam (50x50 mm, E=210 GPa) with a -1000 N tip load, compare tip deflection against the analytical formula, verify FSUM reaction equilibrium, and disconnect cleanly."*

> **PyMechanical batch inspection**
> *"Launch batch Mechanical 261, open `D:\cases\bracket.mechdb`, list the model tree, materials, and active unit system via `get_model_info` and `find_objects`, then disconnect."*

---

## Verified Benchmark Suite (Ansys 2026 R1 via `ansys-mapdl-mcp`)

All cases below were executed end-to-end on Windows 11 + Ansys 2026 R1 through `ansys-mapdl-mcp`, verified against analytical/literature solutions, and torn down with 0 orphan processes:

| Benchmark | Element / Mesh | Solved vs Reference | Relative Error |
|---|---|---|---|
| **Steel Cantilever Beam** ($L=1\text{ m}, 50\times50\text{ mm}, -1000\text{ N}$) | `BEAM188` (`KEYOPT(3)=2`, 20 elem) | $u_y = -3.05350$ vs $-3.05345\text{ mm}$ (Timo); root $\sigma_{xx}=48.000\text{ MPa}$ | **`+0.0017%`** (`0.000%` stress) |
| **Steel Cantilever Beam (3D Solid)** | `SOLID185` (`KEYOPT(2)=2`, 640 hex) & `SOLID186` (80 hex) | Mid-span $\sigma_{xx}=24.0000\text{ MPa}$; $x=0.2\text{ m}$ `38.4002` / `38.4161 MPa` | **`0.0000%–0.042%`** (`FSUM <0.00002%`) |
| **Humeral Diaphysis (Shoulder Long Bone)** (OrthoLoad combined `800 N` comp + `150 N` shear + `10 N·m` torque) | Hollow cortical bone ($E=16.7\text{ GPa}$), `SOLID186` (960 elem) + `RBE3` | $u_x=2.3934$ vs $2.4036\text{ mm}$; $\theta_z=0.8571^\circ$ vs $0.8563^\circ$; $\sigma_{\text{vM}}=21.84$ vs $21.73\text{ MPa}$ | **`< 0.5%`** (4 reactions `<0.00001%`) |
| **3-Layer Cranial Vault Sphere** (inner/diploë/outer `15 / 0.5 / 15 GPa`, $p_i=0.10\text{ MPa}$) | Unstructured `SOLID187` (3,518 quadratic tets) vs 6×6 exact Lamé | $u_r=0.0053158$ vs $0.0053157\text{ mm}$; captures exact **44× cortical/diploë stress jump** | **`<= 0.27%`** (`FSUM -0.00002%`) |
| **3-Layer Cranial Sandwich 3-Point Bending** (Motherway 2009 / Allen theory) | Layered `SHELL181` (320 elem) vs `SOLID186` (640 elem) | `SHELL181` $u_z=-0.12632$ vs $-0.12629\text{ mm}$; `SOLID186` captures `+16.3%` local core pinching | **`+0.019%`** (`SHELL181`, `<0.8%` 30× jump) |

---

## Verified Ansys 2026 R1 Pitfalls Built Into the Skill

Every rule in `skills/ansys-mcp/references/` comes from live dogfooding on Windows 11 + Ansys 2026 R1 + DeepSeek Harness:

1. **Zero-argument disconnect (`{}`)**: `disconnect_from_mapdl` and `disconnect_from_mechanical` enforce `additionalProperties: false`. Passing extra keys such as `{"exit_instance": true}` fails Pydantic validation and leaves `AnsysWBU.exe` orphaned.
2. **2026 R1 Mechanical Unit System API**: `ExtAPI.Application.UnitSystem` raises `AttributeError`. Use `ExtAPI.Application.ActiveUnitSystem` or `ExtAPI.DataModel.Project.UnitSystem`, and `ExtAPI.DataModel.Project.ProductVersion`.
3. **Non-English Windows Locale Safety**: On Chinese Windows hosts, `get_model_info` returns localized tree names (`项目` / `模型`). Navigate via object properties or `find_objects(category=...)`, and return pure ASCII JSON (`json.dumps(..., ensure_ascii=True)`) from `run_python_script`.
4. **`run_python_code` 1.2 s idle-stdout cutoff**: `ansys-common-mcp`'s persistent Python bridge stops reading stdout after ~1.2 s of silence. Always run `VMESH` and `SOLVE` via `run_multiple_mapdl_commands` and extract results via APDL `*VGET`/`*VSCFUN`.
5. **Quadratic element corner-node stress rule**: On `SOLID186`/`SOLID187`, MAPDL stores nodal stresses on corner nodes only. Issue `NSLE,S,CORNER` before `*GET,NODE,n,S,...` to avoid `MapdlCommandIgnoredError` on midside nodes.
6. **Benign Pre-Solve Warnings**: `file.rst is not available` in `check_mapdl_status` before `SOLVE`, and `named_selections` `NoneType.Children` in `get_model_info` on blank projects, are expected and not session failures.

---

## Optional Configuration (`cordis.patch.yml`)

Zero config is needed when your venv is at `~/ansys-mcp/.venv` and `AWP_ROOT*` is set. Override anything explicitly if desired:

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

---

## Bundled Package Layout

```text
dsh-ansys-mcp/
├── index.js                              # Cordis plugin: ctx.skills + ctx.mcpManager
├── cordis.patch.yml                      # DSH bundle entry
├── src/
│   ├── detect.js                         # Auto-detect AWP_ROOT*, license, uv/.venv
│   └── skill-provider.js                 # Official DSH SkillProvider (absolute resourceBase)
├── skills/ansys-mcp/
│   ├── SKILL.md                          # FEA workflow & engineering verification guardrails
│   ├── references/
│   │   ├── mapdl-workflow.md             # 5+11 PyMAPDL tools, elements, contact, FSUM checks
│   │   ├── mechanical-workflow.md        # 28 PyMechanical tools & 2026 R1 API runbook
│   │   └── windows-traps-and-ops.md      # License, process boundaries & error remedies
│   └── scripts/
│       ├── ansys_health_check.ps1        # Read-only host & license diagnostics
│       └── cleanup_ansys_orphans.ps1     # Dry-run-first orphan solver cleanup
├── locale/{en,zh}.json                   # Bilingual DSH Plugin Manager metadata
├── docs/DETAIL{,.zh}.md                  # DSH Discover detail pages
├── market/index.json                     # Verified DSH Format-1 Plugin Market Index
└── test/plugin.test.mjs                  # Node test suite (7/7 passing)
```

---

## Local Verification

```bash
npm run check
npm test
```

## Disclaimer & License

- **Unofficial Community Plugin (BYOL)**: `dsh-ansys-mcp` is an independent open-source community plugin under the MIT License and is **not affiliated with, endorsed by, or sponsored by Ansys, Inc.** Running simulations requires your own locally installed, properly licensed Ansys software and license server. This package contains zero Ansys binaries or proprietary files; it only bridges to the official Apache-2.0 open-source PyAnsys MCP servers (`ansys/pymapdl-mcp`, `ansys/pymechanical-mcp`, `ansys/pyfluent-mcp`).
- **License**: [MIT](LICENSE) — Star this repo if it saved you hours of Ansys + AI integration debugging!
