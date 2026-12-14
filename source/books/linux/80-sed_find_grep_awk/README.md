# Linux 四剑客：sed、find、grep、awk

这四个工具分别擅长流编辑、文件查找、文本匹配和字段处理。它们经常与管道组合，用来分析日志和批量处理文本。

## sed：按规则编辑文本流

`sed`（Stream Editor）按行读取文本，并把处理结果输出到标准输出。默认情况下不会修改原文件：

```bash
# 把每行中的 old 替换为 new
sed 's/old/new/g' notes.txt

# 删除第 2 行并输出结果
sed '2d' notes.txt

# 在第 2 行前插入一行
sed '2i add info' notes.txt
```

替换命令中的 `g` 表示替换每行中的所有匹配项；不加时通常只替换每行第一处。

确认输出符合预期后，才考虑直接修改文件：

```bash
sed -i 's/old/new/g' notes.txt
```

更稳妥的做法是先备份，或生成新文件：

```bash
sed 's/old/new/g' notes.txt > notes.new
mv notes.new notes.txt
```

不同系统的 `sed -i` 行为存在差异，跨平台脚本应先确认实现。修改重要配置前务必备份。

## find：按条件查找文件

`find` 会递归遍历指定目录：

```bash
# 当前目录下按名称查找
find . -name '*.log'

# 只查普通文件，并找出大于 1 MiB 的项目
find . -type f -size +1M

# 查找 7 天前被修改的普通文件，先只打印
find /var/log -type f -name '*.log' -mtime +7 -print
```

`-mtime +7` 的时间含义以完整的 24 小时区间计算，并不等于“日历上恰好七天前”。清理文件前，应先用 `-print` 检查结果，再决定是否删除：

```bash
find /path/to/logs -type f -name '*.log' -mtime +7 -delete
```

不要在未确认范围时直接对 `/var/log`、项目目录或根目录执行 `-delete`。查找范围越大，耗时和磁盘 I/O 通常也越高，尽量不要盲目执行 `find /`。

批量处理找到的文件时，可使用 `-exec`：

```bash
find . -type f -name '*.tmp' -exec mv -t /path/to/archive/ {} +
```

`-t` 是 GNU `mv` 的选项，使用前确认系统支持，并确保归档目录存在且不会意外覆盖同名文件。

## grep：搜索匹配行

```bash
# 基本搜索并显示行号
grep -n 'error' build.log

# 忽略大小写
grep -i 'warning' build.log

# 显示匹配行前后各 2 行
grep -C 2 'error' build.log

# 使用扩展正则，匹配 error 或 fail
grep -E 'error|fail' build.log

# 反向筛选，排除包含 debug 的行
grep -v 'debug' build.log
```

常用选项可以组合：

```bash
grep -n -i -C 1 'license' tool.log
```

查看持续增长的日志：

```bash
tail -f tool.log | grep --line-buffered -i 'error'
```

`--line-buffered` 是 GNU `grep` 的选项，可减少管道中的输出缓冲。需要退出时按 `Ctrl+C`。

搜索进程时，`ps -ef | grep vivado` 可能同时显示 `grep` 自身。更准确的做法是 `pgrep -a vivado`，或先理解 `grep -v grep` 的过滤结果。

## awk：按字段处理文本

`awk` 默认按空白字符把每行拆成字段：

```bash
# 打印第 2 列
awk '{print $2}' data.txt

# 打印整行和最后一列
awk '{print $0, $NF}' data.txt

# 累加第 3 列，结束后打印总和
awk '{sum += $3} END {print sum}' data.txt

# 用逗号分隔并打印第 1 列
awk -F',' '{print $1}' data.csv
```

`$0` 表示整行，`$1`、`$2` 表示字段，`$NF` 表示最后一个字段。简单 CSV 可以用 `-F','`，但包含引号、逗号或换行的复杂 CSV 应使用专门的 CSV 解析工具。

统计日志中第一列出现的次数：

```bash
awk '{print $1}' access.log | sort | uniq -c | sort -nr | head -n 5
```

这条管道依次完成：提取字段、排序、计数、按次数倒序、取前五项。

需要把 Shell 变量安全传给 `awk` 时，使用 `-v`：

```bash
awk -v target="$USER" '$1 == target {print}' data.txt
```

## 小结与练习

1. 用 `sed` 把日志中的 `ERROR` 替换为 `[错误]`，先不修改原文件。
2. 用 `find` 找出练习目录中所有 `.log` 文件，再增加 `-type f` 比较结果。
3. 用 `grep -n -C 2` 找出 `build.log` 中的错误及上下文。
4. 创建一个三列文本文件，用 `awk` 打印第二列并计算第三列总和。
5. 解释为什么批量删除或批量终止进程前，必须先检查上一段命令的输出。
