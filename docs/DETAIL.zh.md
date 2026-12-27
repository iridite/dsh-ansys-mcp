# Ansys MCP（`dsh-ansys-mcp`）

为 **DeepSeek Harness** 接入官方本地 **Ansys PyMAPDL MCP**（`ansys-mapdl-mcp`）与 **PyMechanical MCP**（`ansys-mechanical-mcp`），并内置分层有限元工程校验 Skill 与 Windows 排障脚本。

## 核心能力

- **自动探测并挂载双 MCP（`ctx.mcpManager`）**：
  - 自动探测本机最高版本 `AWP_ROOT*`（支持 Ansys 2024 R2–2026 R1）、`ANSYSLMD_LICENSE_FILE` 与本地 `uv`/Python 虚拟环境（`~/ansys-mcp/.venv`、`~/.ansys-mcp/.venv` 或 `ANSYS_MCP_PYTHON`）。
  - 默认挂载 `ansys-mapdl`（5 基础 + 11 动态会话工具）与 `ansys-mechanical`（`--static-tools`，全部 28 个静态工具），可选启用 `ansys-fluent`。
  - 如用户已在设置中手动配置同名服务，自动保留现有配置不冲突。
- **内置 `ansys-mcp` 工程技能（`ctx.skills`）**：
  - 内置有限元工程纪律：求解前明确物理与单位制、先做解析估算、求解后核对 `FSUM` 支反力平衡，以及空参安全断连（`disconnect_from_mapdl({})` / `disconnect_from_mechanical({})`）。
  - 随包提供 Ansys 2026 R1 实测避坑手册（`references/mapdl-workflow.md`、`references/mechanical-workflow.md`、`references/windows-traps-and-ops.md`）以及健康检查、孤儿求解器清理脚本。

## 前置准备

1. 本机已安装 Ansys 及有效许可证（已在 Windows 11 + Ansys 2026 R1 实测通过）。
2. 创建 Python 3.12–3.13 虚拟环境并安装官方 MCP 包：

```powershell
mkdir "$HOME\ansys-mcp"
cd "$HOME\ansys-mcp"
uv venv --python 3.13 .venv
uv pip install --python .\.venv\Scripts\python.exe ansys-mapdl-mcp ansys-mechanical-mcp
```
