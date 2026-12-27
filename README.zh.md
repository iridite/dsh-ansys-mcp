# dsh-ansys-mcp

[English](README.md) | 中文

**面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的 Ansys PyMAPDL / PyMechanical 官方 MCP 插件包与有限元工程 Skill。**

`dsh-ansys-mcp` 让 DeepSeek Harness 无需手写复杂配置即可接入本机 Ansys 有限元仿真：

- **自动探测本机环境**：自动识别最高版本 `AWP_ROOT*`（如 `AWP_ROOT261`、`AWP_ROOT252`）、`ANSYSLMD_LICENSE_FILE` 与本机 `uv`/Python MCP 虚拟环境。
- **在 `ctx.mcpManager` 上挂载官方 stdio MCP 服务**：
  - `ansys-mapdl`（`ansys.mapdl.mcp`：5 个基础工具 + 启动会话后动态扩展 11 个会话工具）
  - `ansys-mechanical`（`ansys.mechanical.mcp --static-tools`：28 个静态工具立即可见）
  - 可选 `ansys-fluent`（`ansys.fluent.mcp`，默认关闭）
- **通过 `ctx.skills` 内置分层 `ansys-mcp` 工程 Skill**：采用绝对路径 `resourceBase`，附带 Ansys 2026 R1 实测避坑手册、有限元校验规范以及 Windows 健康体检 / 孤儿求解器清理脚本。

## 前置依赖

1. 本机已安装 Ansys（已在 Windows 11 + Ansys 2026 R1 实测通过）并具备有效许可证。
2. 使用 `uv` 创建 Python 3.12–3.13 虚拟环境并安装官方 Ansys MCP 包：

```powershell
mkdir "$HOME\ansys-mcp"
cd "$HOME\ansys-mcp"
uv venv --python 3.13 .venv
uv pip install --python .\.venv\Scripts\python.exe ansys-mapdl-mcp ansys-mechanical-mcp
```

## 安装到 DeepSeek Harness

```bash
# 通过 npm 安装（发布后）
dsh plugin --profile desktop add dsh-ansys-mcp

# 或直接从 GitHub 安装
dsh plugin --profile desktop add github:iridite/dsh-ansys-mcp
```

也可以在 DSH 的 **Plugins → Discover → Index sources** 中添加 Format-1 市场索引地址：

```text
https://cdn.jsdelivr.net/gh/iridite/dsh-ansys-mcp@main/market/index.json
```

## 可选配置（`cordis.patch.yml`）

虚拟环境位于 `~/ansys-mcp/.venv` 且系统已设 `AWP_ROOT*` 时可零配置使用；如需自定义路径或开启 Fluent，可在 `cordis.patch.yml` 覆盖：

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

## 内置 Skill 沉淀的 Ansys 2026 R1 实测避坑

- **断连工具必须传空参 `{}`**：`disconnect_from_mapdl` 与 `disconnect_from_mechanical` 均启用 `additionalProperties: false`，传额外参数会校验失败并遗留孤儿 `AnsysWBU.exe`。
- **PyMechanical 2026 R1 API 差异**：读取单位制用 `ExtAPI.Application.ActiveUnitSystem` 或 `ExtAPI.DataModel.Project.UnitSystem`（`ExtAPI.Application.UnitSystem` 会报 `AttributeError`），读取版本用 `ExtAPI.DataModel.Project.ProductVersion`。
- **中文 Windows 兼容**：`run_python_script` 用 `json.dumps(..., ensure_ascii=True)` 返回纯 ASCII；模型树导航优先用对象属性或 `find_objects(category=...)`，避免硬编码英文节点名。
- **有限元校验纪律**：求解前先定单位制与解析估算，求解后核查 `FSUM` 支反力平衡与收敛信息，任务结束自动断开释放许可。

## 本地验证

```bash
npm run check
npm test
```

## 许可证

MIT — 见 [LICENSE](LICENSE)。
