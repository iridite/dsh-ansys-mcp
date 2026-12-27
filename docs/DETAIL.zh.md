![dsh-ansys-mcp 封面](../assets/hero-banner.png)

# Ansys MCP（`dsh-ansys-mcp`）

为 **DeepSeek Harness** 接入官方本地 **Ansys PyMAPDL MCP**（`ansys-mapdl-mcp`）与 **PyMechanical MCP**（`ansys-mechanical-mcp`），并内置分层有限元工程校验 Skill 与 Windows 排障脚本。

![PyMAPDL 2026 R1 悬臂梁静力实测](../assets/screenshot-live-solve.png)

## 核心能力

- **自动探测并挂载双 MCP（`ctx.mcpManager`）**：自动识别本机 `AWP_ROOT*`（Ansys 2024 R2–2026 R1）、`ANSYSLMD_LICENSE_FILE` 与 `uv` 虚拟环境；挂载 `ansys-mapdl`（5 基础 + 11 动态工具）与 `ansys-mechanical`（28 个静态工具），可选启用 `ansys-fluent`。
- **内置 `ansys-mcp` 工程技能（`ctx.skills`）**：强化单位制检查、解析估算、求解后 `FSUM` 支反力平衡核查与空参 `{}` 安全断连，随包提供 2026 R1 实测手册与 PowerShell 体检/孤儿清理脚本。

![Windows 体检与 Harness 联合验收](../assets/screenshot-health-check.png)

> 独立社区开源插件（MIT），与 Ansys, Inc. 无从属或背书关系；运行仿真需本机具备合法授权的 Ansys 软件与许可证（BYOL）。
