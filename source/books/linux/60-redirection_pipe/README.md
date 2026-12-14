# 数据流重定向与管道符

## 三种标准数据流

Linux 进程通常有三种标准数据流：

| 名称 | 文件描述符 | 默认方向 |
| --- | --- | --- |
| 标准输入 `stdin` | `0` | 键盘或调用方提供的数据 |
| 标准输出 `stdout` | `1` | 终端 |
| 标准错误 `stderr` | `2` | 终端 |

重定向用于改变这些数据的来源或去向，管道则用于连接命令。

## 常用重定向

```bash
# 从文件读取标准输入
wc -l < /etc/passwd

# 覆盖写入标准输出
ls -l > dir_list.txt

# 追加标准输出
date >> system_log.txt

# 保存标准错误
ls /path/that/does/not/exist 2> error.log

# 同时保存标准输出和标准错误
make > build.log 2>&1
```

`>` 会清空已有文件内容，`>>` 才会在末尾追加。执行覆盖操作前，先确认目标文件是否还需要保留。

`2>&1` 表示“让标准错误也前往当前标准输出的位置”。顺序很重要：

```bash
command > all.log 2>&1
```

会把两类输出都写进 `all.log`。如果颠倒顺序，结果可能不同。Bash 也支持简写 `command &> all.log`，但编写需要兼容 `/bin/sh` 的脚本时，应使用完整形式。

如果确定不需要查看错误，可以丢弃标准错误：

```bash
command 2>/dev/null
```

排错时不要长期使用这种写法，否则可能掩盖真正的问题。

## 管道符

管道 `|` 将前一个命令的 **标准输出** 连接到后一个命令的 **标准输入**：

```bash
# 筛选进程信息
ps aux | grep vivado

# 分页查看较长的目录列表
ls -l /etc | less

# 统计日志中包含 error 的行数
grep 'error' /var/log/syslog | wc -l
```

标准错误默认不会进入管道。需要把错误也交给后一命令时，先合并：

```bash
command 2>&1 | less
```

Bash 中可写成 `command |& less`，但这同样不是 POSIX 通用写法。

## 同时使用管道与重定向

下面的命令筛选包含 `root` 的进程信息，把结果保存到文件，并把管道最后一段的错误保存到另一个文件：

```bash
ps aux | grep root > root_procs.txt 2> error.txt
```

如果希望既在终端看到结果，又保存文件，可以使用 `tee`：

```bash
grep 'error' build.log | tee errors.txt
```

`tee` 默认覆盖文件，`tee -a` 表示追加。

## 脚本中的管道状态

在 Bash 中，管道默认返回最后一个命令的退出状态。前面的命令失败、最后的命令成功时，脚本可能误以为整体成功。Bash 脚本可以在开头设置：

```bash
set -o pipefail
```

这样只要管道中的任意一段失败，就能反映到返回值中。它适用于 Bash，不应直接写入要求 POSIX `sh` 兼容的脚本。

## 小结与练习

1. 用 `>>` 把 `echo "Hello Linux"` 追加到 `test.txt`，再重复一次并查看结果。
2. 用 `tail -n 5 /etc/passwd` 查看文件最后五行，再把结果保存到文件。
3. 比较 `command > out.log 2>&1` 与 `command 2>&1 > out.log` 的区别。
4. 使用 `date | tee practice.log` 同时显示并保存日期。
