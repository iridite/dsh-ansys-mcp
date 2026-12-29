![dsh-ansys-mcp 封面](../assets/hero-banner.png)

# Ansys MCP（`dsh-ansys-mcp`）

为 **DeepSeek Harness** 接入官方本地 **Ansys PyMAPDL MCP**（`ansys-mapdl-mcp`，16 个工具）与 **PyMechanical MCP**（`ansys-mechanical-mcp`，28 个静态工具），随包提供分层有限元校验技能和 Windows 求解器体检脚本。

![Ansys 2026 R1 四组三维有限元算例实测应力与变形云图](overviews/fig01-ansys-fea-results-plate.png)

## 主要能力

- 通过 `ctx.mcpManager` 自动探测本机最高版本 `AWP_ROOT*`（支持 Ansys 2024 R2 至 2026 R1）、`ANSYSLMD_LICENSE_FILE` 与 `uv` 虚拟环境，按需挂载 `ansys-mapdl` 与 `ansys-mechanical`（可选启用 `ansys-fluent`），已有同名手动配置不受影响。
- 通过 `ctx.skills` 注册内置 `ansys-mcp` 技能，包含 MAPDL、Mechanical、生物力学（肩部肱骨与颅骨三层模型）与 Windows 2026 R1 运行限制四份参考手册，以及只读体检脚本和默认干跑的孤儿求解器清理脚本。

![Windows 体检与 Harness 联合验收](../assets/screenshot-health-check.png)

> 独立社区开源插件（MIT），与 Ansys, Inc. 无从属或背书关系；运行仿真需要本机具备合法授权的 Ansys 软件与许可证（BYOL）。
