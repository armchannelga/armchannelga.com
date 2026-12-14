# Linux 发行版与版本

## Linux 内核与发行版

严格地说，Linux 最初指的是操作系统内核。内核负责管理 CPU、内存、进程、文件系统和硬件设备，但普通用户还需要 Shell、命令行工具、软件包管理器和图形界面等组件。

把 Linux 内核与这些软件组合起来，就形成了一个 **Linux 发行版**（Distribution）。

常见发行版包括：

- **Ubuntu**：基于 Debian，桌面和服务器环境都很常见，入门资料丰富；
- **Debian GNU/Linux**：社区维护，软件包体系成熟；
- **Red Hat Enterprise Linux（RHEL）**：面向企业环境的商业发行版；
- **CentOS Stream**：位于 Fedora 与 RHEL 之间的开发流，不应再与传统 CentOS Linux 混为一谈；
- **SUSE／openSUSE**：分别面向企业和社区用户；
- **Rocky Linux、AlmaLinux**：与 RHEL 生态兼容的企业级发行版。

Android 也使用 Linux 内核，但它的系统组件和使用方式与常见服务器发行版差异很大，学习服务器命令时不宜直接类比。

## 内核版本与发行版本不是一回事

同一台机器上，可以同时看到两组版本信息：

```bash
# 查看发行版信息
cat /etc/os-release

# 查看当前正在运行的内核版本
uname -r
```

示例输出可能分别是：

```text
NAME="Ubuntu"
VERSION="22.04.5 LTS (Jammy Jellyfish)"
```

```text
6.8.0-45-generic
```

其中：

- `22.04` 是 **Ubuntu 的发行版本号**；
- `6.8.0` 是 **Linux 内核版本号**；
- `-45-generic` 是发行版为这次内核构建附加的标识，不属于通用的内核编号规则。

不同发行版的版本号不能横向比较。例如，Ubuntu 22.04 与 RHEL 9 并不存在谁的数字更大、谁就更新的关系。

## 为什么排查问题时要同时记录两类版本

同一个命令在不同环境中表现不同，原因可能来自：

- 内核功能或驱动版本不同；
- 发行版附带的命令版本不同；
- 软件包补丁和默认配置不同；
- 公司环境额外修改了启动脚本。

因此，向同事或运维人员反馈问题时，除了报错截图，最好同时提供：

```bash
cat /etc/os-release
uname -r
printf 'Shell: %s\n' "$SHELL"
```

> 在 Csh／Tcsh 中，`printf 'Shell: %s\n' "$SHELL"` 同样通常可用；如果站点环境有特殊限制，也可以直接执行 `echo $SHELL`。

## 小结

1. 内核负责系统底层资源管理，发行版是内核与一整套用户软件的组合。
2. 内核版本和发行版本各自独立编号，不能混为一谈。
3. 排查环境问题时，应同时记录发行版、内核、Shell 和具体报错信息。

## 练习

1. 在自己的终端执行 `cat /etc/os-release` 和 `uname -r`，分别找出发行版与内核版本。
2. 执行 `lsb_release -a`；如果提示命令不存在，解释为什么这不是系统故障。
