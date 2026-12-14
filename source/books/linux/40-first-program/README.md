# Shell、图形化桌面与 VNC

## 终端、Shell 与内核

这几个概念经常混用，但它们并不相同：

- **终端（Terminal）**：提供输入和显示界面的工具，例如 GNOME Terminal、SSH 会话；
- **Shell**：读取命令、展开变量和通配符，并启动其他程序；
- **内核（Kernel）**：管理进程、内存、文件系统和硬件；
- **应用程序**：Shell 启动的编辑器、EDA 工具、脚本等。

可以把 Shell 理解成命令行的“解释器”。你在终端中输入命令，Shell 解析它，再由相关程序和内核共同完成工作。

## 常见 Shell

| Shell | 说明 |
| --- | --- |
| `sh` | Bourne Shell 的通用名称，很多系统会链接到其他兼容实现 |
| `bash` | GNU Bourne Again Shell，交互和脚本使用广泛 |
| `dash` | 轻量、注重 POSIX 兼容，部分系统用它执行 `/bin/sh` 脚本 |
| `csh` | 使用 C 风格语法的 Shell |
| `tcsh` | Csh 的增强版本，部分 EDA 环境仍在使用 |

“Linux 默认就是 Bash”并不准确。默认登录 Shell 由用户账号和发行版配置决定：

```bash
echo "$SHELL"
ps -p $$ -o comm=
```

很多 EDA 项目的历史启动脚本使用 Csh／Tcsh。此时应遵循项目约定，不要把脚本直接改成 Bash 语法，也不要仅凭个人偏好更换团队环境的默认 Shell。

## 命令、通配符与特殊符号

基本形式为：

```text
命令名 [选项] [参数 ...]
```

常用符号：

| 符号 | 作用 | 示例 |
| --- | --- | --- |
| `*` | 匹配零个或多个字符 | `ls *.v` |
| `?` | 匹配一个字符 | `ls file?.txt` |
| `>` | 覆盖写入标准输出 | `ls > files.txt` |
| `>>` | 追加标准输出 | `date >> files.txt` |
| `2>` | 重定向标准错误 | `command 2> error.log` |
| `|` | 将前一命令的标准输出送入后一命令 | `ps aux | grep vivado` |
| `&` | 让命令在后台运行 | `./run.sh &` |
| `\` | 转义特殊字符或续行 | `echo \$HOME` |

通配符通常由 Shell 在命令启动前展开。如果不希望展开，应使用引号：

```bash
find . -name '*.v'
```

这里的单引号让 `find` 收到字面值 `*.v`，由 `find` 自己完成名称匹配。

## Bash 与 Csh 的变量写法

### Bash／Sh 风格

```bash
# 普通 Shell 变量
PROJECT_NAME=linux_practice

# 导出为子进程可见的环境变量
export PROJECT_HOME="$HOME/project"

# 读取变量
printf '%s\n' "$PROJECT_HOME"
```

赋值等号两边不要加空格。读取变量时通常使用双引号，避免路径中的空格导致意外拆分。

### Csh／Tcsh 风格

```csh
# 普通 Shell 变量
set PROJECT_NAME = linux_practice

# 环境变量
setenv PROJECT_HOME "$HOME/project"

# 读取变量
echo "$PROJECT_HOME"
```

`set` 与 `setenv` 不同，`VAR=value` 与 `set VAR = value` 也不能混用。修改 `~/.bashrc` 或 `~/.cshrc` 后，可以重新登录，或用 `source` 让对应 Shell 重新读取配置。

## 图形化桌面环境

查看波形、调试代码或使用 EDA 图形工具时，通常需要桌面环境：

- **GNOME**：强调一致、简洁的交互；
- **KDE Plasma**：功能丰富、可配置性强；
- **Xfce**：相对轻量，适合资源有限的远程环境。

桌面环境与 X11、Wayland 等显示技术相关，但学习命令行时不必先深入这些底层细节。

## VNC 不是桌面环境

**VNC（Virtual Network Computing）是一种远程图形访问协议和工具集合**。它可以让你通过网络操作远程机器上的 GNOME、KDE、Xfce 等桌面。

常见服务器端操作可能包括：

```bash
vncserver :1
vncserver -list
vncserver -kill :1
```

实际启动参数、桌面配置和端口规则取决于所使用的 VNC 实现及公司安全策略。VNC 流量和端口不应直接暴露到不受信网络；需要远程访问时，优先按照团队规定使用 SSH 隧道、VPN 或专用跳板机。

## 小结与练习

1. 终端提供界面，Shell 解释命令，内核管理底层资源。
2. Bash 与 Csh／Tcsh 的变量和脚本语法不同，复制配置前先确认 Shell。
3. GNOME、KDE、Xfce 是桌面环境，VNC 是远程访问桌面的方式。
4. 分别查看你的默认登录 Shell 与当前 Shell，它们是否一致？为什么可能不同？
