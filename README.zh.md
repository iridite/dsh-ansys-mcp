<div align="center">

<img src="assets/hero-banner.png" alt="dsh-ansys-mcp — DeepSeek Harness 官方 Ansys 双引擎 MCP 插件包与有限元工程 Skill" width="100%" />

<br />
<br />

[![Powered by DeepSeek Harness](https://img.shields.io/badge/powered_by-DeepSeek_Harness-4D6BFE?style=for-the-badge&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)
[![Ansys 2024 R2-2026 R1](https://img.shields.io/badge/Ansys-2024_R2_--_2026_R1-FFB71B?style=for-the-badge&logo=ansys&logoColor=black)](https://github.com/ansys)
[![MCP Protocol](https://img.shields.io/badge/MCP-PyMAPDL_%2B_PyMechanical-38BDF8?style=for-the-badge)](https://modelcontextprotocol.io)

[![GitHub Stars](https://img.shields.io/github/stars/iridite/dsh-ansys-mcp?style=flat-square&color=F59E0B)](https://github.com/iridite/dsh-ansys-mcp/stargazers)
[![GitHub Last Commit](https://img.shields.io/github/last-commit/iridite/dsh-ansys-mcp?style=flat-square&color=38BDF8)](https://github.com/iridite/dsh-ansys-mcp/commits/main)
[![Node >=20](https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![DSH Bundle](https://img.shields.io/badge/DSH_Bundle-Format_1_已校验-34D399?style=flat-square)](market/index.json)
[![Tests](https://img.shields.io/badge/Tests-7%2F7_通过-22C55E?style=flat-square)](test/plugin.test.mjs)

<p>
  <img src="assets/not-backed-by-y.png" alt="Not Backed by Y" height="30" />&nbsp;&nbsp;
  <img src="assets/deepseek-thinking.png" alt="思考中... 我操，用户彻底怒了" height="36" />
</p>

<h3>
  <a href="README.md">English</a> &nbsp;|&nbsp; 简体中文
</h3>

<p>
  <strong>30 秒把 DeepSeek Harness 变成可真实求解的 Ansys 有限元仿真 Agent。</strong><br />
  自动探测本机 Ansys 安装路径与 <code>uv</code> 虚拟环境，一键挂载官方 <strong>PyMAPDL MCP（16 工具）</strong> + <strong>PyMechanical MCP（28 工具）</strong>，内置 Windows + Ansys 2026 R1 实测避坑手册与有限元校验闭环。
</p>

</div>

---

## 实测三维有限元云图与运行截图

### 1. Ansys 2026 R1 四组三维有限元实测应力与变形云图

<p align="center">
  <img src="docs/overviews/fig01-ansys-fea-results-plate.png" alt="Ansys 2026 R1 四组三维有限元算例实测应力与变形云图：悬臂梁、肩部肱骨干、颅骨三层球壳、颅骨夹芯三点弯" width="100%" />
</p>

### 2. PyMAPDL 求解日志与 Windows 一键体检验收

<p align="center">
  <img src="assets/screenshot-live-solve.png" alt="DeepSeek Harness 经 McpClientHost 实测 PyMAPDL 2026 R1 悬臂梁求解与支反力核对" width="100%" />
</p>

<p align="center">
  <img src="assets/screenshot-health-check.png" alt="PowerShell ansys_health_check.ps1 与 DeepSeek Harness Skill/MCP 联合验收" width="100%" />
</p>

---

## 为什么选择 `dsh-ansys-mcp`？

| 手工接入常见痛点 | 使用 `dsh-ansys-mcp` 后 |
|---|---|
| 在 `cordis.patch.yml` 里手写冗长 Windows 路径与环境变量 | **零配置自动探测**本机最高版本 `AWP_ROOT*`、`ANSYSLMD_LICENSE_FILE` 与 `uv` `.venv` |
| PyMechanical 默认隐藏动态工具，模型看不到接口 | 默认以 **`--static-tools` 挂载全部 28 个静态工具** + `ansys-mapdl`（**5 基础 + 11 动态工具**） |
| 模型乱猜过时 API（`Application.UnitSystem`）或被中文系统节点名卡死 | 内置 **`ansys-mcp` 分层 Skill**（`ctx.skills.registerProvider`），沉淀 2026 R1 实测 API、ASCII 序列化与 `find_objects` 导航 |
| 断连传错参数导致后台堆积孤儿 `AnsysWBU.exe` / `ansys261.exe` | 强制 **空参 `{}` 安全断连** + 内置默认 dry-run 的 `cleanup_ansys_orphans.ps1` |
| Agent 算完直接报数、缺乏力学校验 | 内置**有限元校验闭环**：统一单位制 -> 先算解析估算 -> `SOLVE` -> `FSUM` 支反力平衡核查 -> 释放许可 |

---

## 架构总览

```mermaid
flowchart LR
    U["DeepSeek Harness 对话指令"] --> DSH["DeepSeek Harness 运行时"]
    DSH --> SK["ctx.skills · ansys-mcp 工程技能\n(力学纪律 · 2026 R1 避坑 · 运维脚本)"]
    DSH --> MM["ctx.mcpManager · dsh-ansys-mcp\n(自动探测 AWP_ROOT* + uv 虚拟环境)"]
    MM -->|stdio| MAPDL["ansys-mapdl-mcp\n5 基础 + 11 动态会话工具"]
    MM -->|stdio --static-tools| MECH["ansys-mechanical-mcp\n28 个静态工具立即可见"]
    MM -.->|可选启用| FLU["ansys-fluent-mcp\n(按需开启)"]
    MAPDL -->|gRPC| A1["本机 Ansys MAPDL\n(ansys261.exe)"]
    MECH -->|gRPC| A2["本机 Ansys Mechanical\n(AnsysWBU.exe)"]
```

---

## 30 秒快速上手

### 第一步：用 `uv` 安装官方 Ansys MCP 包（Windows）

```powershell
mkdir "$HOME\ansys-mcp"
cd "$HOME\ansys-mcp"
uv venv --python 3.13 .venv
uv pip install --python .\.venv\Scripts\python.exe ansys-mapdl-mcp ansys-mechanical-mcp
```

### 第二步：在 DeepSeek Harness 中安装 `dsh-ansys-mcp`

```bash
# 直接从 GitHub 安装（立即可用）
dsh plugin --profile desktop add github:iridite/dsh-ansys-mcp

# 或通过 npm 安装（发布后）
dsh plugin --profile desktop add dsh-ansys-mcp
```

也可以在 DSH 的 **Plugins -> Discover -> Index sources** 中添加 Format-1 市场索引地址一键订阅：

```text
https://cdn.jsdelivr.net/gh/iridite/dsh-ansys-mcp@main/market/index.json
```

---

## 在 DeepSeek Harness 里直接这样说

> **环境自检**
> *“用 Ansys MCP 检查本机 MAPDL 和 Mechanical 的安装状态，以及当前有没有运行中的求解器实例。”*

> **MAPDL 端到端建模与解析对账**
> *“启动一个 1 核 MAPDL 会话（工作目录 `C:\temp\ansys_runs\beam`），建立长 1 m、截面 50×50 mm 的钢制悬臂梁（E=210 GPa），自由端施加 -1000 N 集中力，求解后把端位移与解析解对比并核查 FSUM 支反力平衡，最后断开会话。”*

> **PyMechanical 无头脚本检查工程**
> *“启动 batch 模式的 Mechanical 261，打开 `D:\cases\bracket.mechdb`，用 `get_model_info` 和 `find_objects` 列出模型树、材料和当前单位制，检查完后断开会话。”*

---

## 实测精度基准套件（Ansys 2026 R1 经 `ansys-mapdl-mcp` 端到端验证）

以下全部算例均在 Windows 11 + Ansys 2026 R1 上经 `ansys-mapdl-mcp` 实跑完成、与解析解/生物力学经典文献对账，且断连后残留求解器进程为 0：

| 基准算例 | 单元与网格 | 实测值 vs 理论/文献解 | 相对误差 |
|---|---|---|---|
| **钢制悬臂梁（梁单元）**（$L=1\text{ m}, 50\times50\text{ mm}, -1000\text{ N}$） | `BEAM188`（`KEYOPT(3)=2`，20 单元） | $u_y=-3.05350$ vs $-3.05345\text{ mm}$（Timo）；根部应力 `48.000 MPa` | **`+0.0017%`**（应力 `0.000%`） |
| **钢制悬臂梁（3D 实体）** | `SOLID185`（`KEYOPT(2)=2`，640 六面体）与 `SOLID186`（80 六面体） | 跨中弯曲应力 `24.0000 MPa`；$x=0.2\text{ m}$ `38.4002` / `38.4161 MPa` | **`0.0000%–0.042%`**（`FSUM <0.00002%`） |
| **人肩部肱骨干（皮质骨长管）**（OrthoLoad 在体复合载荷：`800 N` 轴压 + `150 N` 剪力 + `10 N·m` 外旋扭矩） | 空心皮质骨（$E=16.7\text{ GPa}$），`SOLID186`（960 单元）+ `RBE3` | 侧移 `2.3934` vs `2.4036 mm`；扭角 `0.8571°` vs `0.8563°`；vM 应力 `21.84` vs `21.73 MPa` | **`< 0.5%`**（4 项支反力 `<0.00001%`） |
| **人颅骨三层球壳内压**（内板/板障/外板 `15 / 0.5 / 15 GPa`，内压 `0.10 MPa`） | 真实 CT 同款非结构 `SOLID187`（3,518 二次四面体）vs 6×6 精确 Lamé 解 | 内壁位移 `0.0053158` vs `0.0053157 mm`；精准捕捉皮质/板障 **44 倍应力跃变** | **`<= 0.27%`**（三对称面反力 `-0.00002%`） |
| **人颅骨三层夹芯三点弯**（Motherway 2009 / Allen 夹芯理论） | 层合 `SHELL181`（320 单元）vs 3D `SOLID186`（640 单元） | `SHELL181` 挠度 `-0.12632` vs `-0.12629 mm`；`SOLID186` 捕捉 `+16.3%` 局部板障压扁 | **`+0.019%`**（`SHELL181`，30× 跃变 `<0.8%`） |

---

## 内置 Skill 沉淀的 Ansys 2026 R1 实测避坑

`skills/ansys-mcp/references/` 中的每条规则都经过 Windows 11 + Ansys 2026 R1 + DeepSeek Harness 真机实跑验证：

1. **断连工具必须传空参 `{}`**：`disconnect_from_mapdl` 与 `disconnect_from_mechanical` 均启用 `additionalProperties: false`，传额外字段（如 `{"exit_instance": true}`）会触发 Pydantic 校验报错并遗留孤儿 `AnsysWBU.exe`。
2. **2026 R1 Mechanical 单位制 API 变更**：`ExtAPI.Application.UnitSystem` 会直接抛 `AttributeError`，正确接口为 `ExtAPI.Application.ActiveUnitSystem` 或 `ExtAPI.DataModel.Project.UnitSystem`，版本号读 `ExtAPI.DataModel.Project.ProductVersion`。
3. **中文 Windows 节点名与编码避坑**：中文系统下 `get_model_info` 返回本地化节点名（`项目` / `模型`），脚本应通过对象属性或 `find_objects(category=...)` 导航；`run_python_script` 返回值须用 `json.dumps(..., ensure_ascii=True)` 避免非 ASCII 编码异常。
4. **`run_python_code` 1.2 秒静默截断坑**：`ansys-common-mcp` 的持久 Python 会话在静默约 1.2 秒后会停止读取 stdout。网格划分 `VMESH` 与求解 `SOLVE` 务必走 `run_multiple_mapdl_commands`，提取数据用 APDL `*VGET`/`*VSCFUN`。
5. **高阶二次单元查应力必须先 `NSLE,S,CORNER`**：`SOLID186`/`SOLID187` 节点应力只存于角节点，直接对中节点执行 `*GET,NODE,n,S,...` 会报 `MapdlCommandIgnoredError`。
6. **求解前良性报错区分**：`check_mapdl_status` 在未 `SOLVE` 前报 `file.rst is not available`、空白工程 `get_model_info` 报 `named_selections` `NoneType.Children` 均属正常状态。

---

## 可选覆盖配置（`cordis.patch.yml`）

虚拟环境位于 `~/ansys-mcp/.venv` 且系统已配置 `AWP_ROOT*` 时可零配置使用；如需自定义路径或开启 Fluent，可在 `cordis.patch.yml` 覆盖：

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

## 本地测试

```bash
npm run check
npm test
```

## 免责声明与许可证

- **独立社区插件与 BYOL 声明**：`dsh-ansys-mcp` 是基于 MIT 协议发布的独立社区开源插件，**与 Ansys, Inc. 无从属、合作或官方背书关系**。运行实际仿真需要用户本机具备合法授权的 Ansys 软件与许可证服务（Bring Your Own License）。本仓库不包含任何 Ansys 二进制或专有文件，仅桥接 Ansys 官方以 Apache-2.0 协议开源的 PyAnsys MCP 服务（`ansys/pymapdl-mcp`、`ansys/pymechanical-mcp`、`ansys/pyfluent-mcp`）。
- **开源协议**：[MIT](LICENSE) — 如果这个插件帮你省下了折腾 Ansys + AI Agent 接入的时间，欢迎点个 Star！
