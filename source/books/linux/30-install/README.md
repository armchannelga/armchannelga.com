# Linux 常用命令

本章先掌握日常使用频率最高的命令。示例中的 `user`、`server.example.com` 和路径均为占位内容，练习时请替换成自己的账号与服务器地址。

## 如何获取帮助

遇到不熟悉的命令，优先查看系统自带文档：

```bash
man ls
info coreutils
ls --help
```

在 `man` 页面中：

- 按 `/` 后输入关键字搜索；
- 按 `n` 跳到下一个匹配项；
- 按 `q` 退出。

`man` 通常最实用；`info` 在部分 GNU 软件中提供更详细的结构化文档；`--help` 适合快速查看选项。

## 登录与切换环境

### 远程登录

```bash
ssh user@server.example.com
```

首次连接时，应通过可信渠道核对服务器指纹。不要把密码写进脚本、教程或聊天记录中。

### 切换用户

```bash
su - user
```

`-` 表示启动登录 Shell，并加载目标用户的登录环境。是否允许切换取决于系统权限配置。需要执行单条管理员命令时，很多桌面发行版更常使用 `sudo`，例如：

```bash
sudo command
```

不要把日常账号长期切换成 root 使用。

### 临时切换 Shell

```bash
bash
csh
```

Bash 与 Csh 是不同的命令解释器，不是“语言环境”。直接输入命令会启动一个新的 Shell，输入 `exit` 可返回上一层。可以通过 `echo $SHELL` 查看账号的默认登录 Shell，通过 `ps -p $$ -o comm=` 查看当前进程对应的 Shell。

## 文件与目录的基础操作

```bash
# 查看当前目录
pwd

# 列出目录内容
ls
ls -lah

# 进入目录
cd /path/to/project
cd ..
cd ~

# 创建目录和空文件
mkdir work
cd work
touch example.v

# 查看和编辑文件
cat example.v
less example.v
vim example.v

# 复制与移动
cp example.v example_backup.v
cp -r ../work ../work_backup
mv example_backup.v renamed.v

# 删除文件
rm renamed.v
```

`less` 适合查看大文件，按空格翻页、按 `q` 退出。`cat` 会一次性输出全部内容，不适合直接阅读超大日志。

> **删除警告**：`rm` 不经过图形界面的回收站。`rm -rf dir` 会递归、强制删除目录及其内容，执行前必须用 `pwd` 和 `ls` 确认路径。不要在生产目录中随手练习。

## 查找与系统信息

```bash
# 按名称查找当前目录下的 Verilog 文件
find . -name '*.v'

# 在文件中搜索文本
grep -n 'error' build.log

# 查看 PATH 环境变量
printf '%s\n' "$PATH"

# 查找命令实际位置
command -v python3

# 查看日期、磁盘和内存
date
df -h
free -h
```

`command -v` 是 Shell 通用能力；`which` 也可用，但不同实现的行为可能略有差异。

## 修改个人环境变量

Bash 用户常在 `~/.bashrc` 中设置交互式环境，Csh／Tcsh 用户则常使用 `~/.cshrc`。修改前建议先备份：

```bash
cp ~/.bashrc ~/.bashrc.backup
vim ~/.bashrc
source ~/.bashrc
```

Csh／Tcsh 的变量语法与 Bash 不同，不要直接复制 Bash 的 `export NAME=value`。具体写法见下一章。

## 跨服务器复制文件

```bash
# 本地文件复制到远程目录
scp example.v user@server.example.com:/home/user/

# 递归复制目录
scp -r project user@server.example.com:/home/user/

# 从远程复制到本地当前目录
scp user@server.example.com:/home/user/build.log .
```

复制前先确认目标路径，避免覆盖同名文件。大量同步或需要断点续传时，可在环境允许的情况下使用 `rsync`。

## 小结与练习

1. 用 `man cat` 找到显示行号的选项，并退出帮助页面。
2. 在 home 目录创建 `linux_practice`，进入后用 `pwd` 确认绝对路径。
3. 复制 `/etc/hosts` 到练习目录，用 `less` 查看。
4. 使用 `find` 找出练习目录中的所有 `.txt` 文件。
5. 说明 `cp -r`、`mv` 和 `rm -rf` 分别可能带来的影响。
