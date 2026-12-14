# EDA 工具环境与 License 管理

## 常见 EDA 工具

芯片设计流程通常会组合多种工具。下表用于建立基本认识，具体版本和启动命令以所在团队的环境为准：

| 应用领域 | 工具示例 | 厂商 | 主要用途 |
| --- | --- | --- | --- |
| 仿真验证 | VCS | Synopsys | 数字电路仿真 |
| 调试与波形 | Verdi | Synopsys | 信号追踪、波形与设计调试 |
| 逻辑综合 | Design Compiler | Synopsys | 将 RTL 转换为门级网表 |
| 静态时序分析 | PrimeTime | Synopsys | 时序约束检查与分析 |
| 物理实现 | IC Compiler II | Synopsys | 物理设计、布局布线等 |
| 形式验证 | JasperGold | Cadence | 形式属性验证 |
| 等价性检查 | Conformal | Cadence | 设计等价性验证 |
| 仿真验证 | QuestaSim | Siemens EDA | 数字电路仿真 |
| FPGA 开发 | Vivado | AMD | AMD／Xilinx FPGA 开发 |
| FPGA 开发 | Quartus Prime | Intel | Intel FPGA 开发 |

EDA 启动命令常带版本号或由项目脚本封装，例如 `vivado.2019.2` 只是某些环境中可能出现的自定义形式，并非所有站点统一配置。输入长命令时使用 Tab 补全，并优先阅读团队提供的环境说明。

## License 环境变量

许多商业 EDA 工具通过 FlexNet 等授权机制寻找本地授权文件或许可服务器。常见变量包括：

- `LM_LICENSE_FILE`：多种 FlexNet 授权工具可能读取；
- `SNPSLMD_LICENSE_FILE`：部分 Synopsys 工具使用；
- `MGLS_LICENSE_FILE`：部分 Siemens EDA 工具使用。

查看相关变量：

```bash
env | grep -E 'LICENSE|LIC'
```

也可以只查看一个变量：

```bash
printenv LM_LICENSE_FILE
```

示例值：

```text
27000@lic-server.example.com
```

`27000` 是示例端口，`lic-server.example.com` 是示例服务器名。实际端口由管理员配置，并不存在适用于所有公司的固定端口。多个授权来源可能用分隔符组合，具体格式与工具、平台有关。

> License 地址、服务器名和授权文件内容可能属于内部环境信息。分享终端截图或日志前应先脱敏，不要把真实授权文件复制到个人仓库。

## 设置变量时先确认 Shell

Bash 示例：

```bash
export LM_LICENSE_FILE=27000@lic-server.example.com
```

Csh／Tcsh 示例：

```csh
setenv LM_LICENSE_FILE 27000@lic-server.example.com
```

这些命令只影响当前 Shell 及其子进程。是否应写入 `~/.bashrc`、`~/.cshrc` 或项目启动脚本，要遵循团队规范。不要覆盖已有的多服务器配置；需要追加时先记录原值。

## License 连接问题排查

假设工具提示 `Cannot connect to license server`，可以按以下顺序检查。

### 1. 核对环境变量

```bash
printenv LM_LICENSE_FILE
printenv SNPSLMD_LICENSE_FILE
printenv MGLS_LICENSE_FILE
```

确认服务器名、端口和变量名是否与团队文档一致。变量不存在与变量值为空是不同情况。

### 2. 检查名称解析与基础网络

```bash
getent hosts lic-server.example.com
ping -c 3 lic-server.example.com
```

`ping` 失败不一定代表服务不可用，因为服务器或防火墙可能禁止 ICMP；`ping` 成功也不能证明 License 端口可用。

### 3. 检查 TCP 端口

如果系统安装了 `nc`：

```bash
nc -vz -w 3 lic-server.example.com 27000
```

部分环境使用 `telnet` 作为替代，但它只能辅助判断连接，不会验证 License 协议本身。

### 4. 使用厂商提供的授权诊断工具

如果环境中有 FlexNet 的 `lmstat`，可以执行：

```bash
lmstat -a -c 27000@lic-server.example.com
```

输出可以进一步区分服务未运行、版本不匹配、授权耗尽等问题。没有该命令时不要自行安装来路不明的二进制，应联系工具管理员。

## 小结

1. 先确认工具、Shell 和项目启动脚本，再修改环境变量。
2. License 排错按“变量 → 名称解析／网络 → TCP 端口 → 授权服务”逐层定位。
3. 不要随意重启授权服务，也不要在公开材料中暴露真实地址、端口和授权文件。

## 练习

1. 查看当前环境中与 License 相关的变量，并在记录前将真实地址脱敏。
2. 分别写出 Bash 与 Csh 设置同一个环境变量的命令。
3. 解释为什么 `ping` 成功仍可能无法连接 License 服务。
