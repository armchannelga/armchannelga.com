# 时序约束

时序约束是设计者对时序需求的量化表达。综合、映射和布局布线工具根据它决定逻辑结构、资源映射和布线策略；静态时序分析工具根据它判断一条路径是否满足建立时间和保持时间要求，并给出余量。约束写得不对，工具并不会“自动理解”设计意图，报告看起来完整，结论却可能没有意义。

这一章从最基本的寄存器到寄存器路径出发，推导周期公式，再依次看主时钟、虚拟时钟、生成时钟，以及输入、输出偏移约束。最后把时钟例外的常用命令和一套可执行的约束策略放在一起，形成从“定义时钟”到“检查例外”的完整流程。

## 10.1 时序约束的作用

综合、映射和布局布线工具通过约束条件控制逻辑的综合、映射（MAP）和布局布线（Place & Route）过程，以减小逻辑和布线延时、提高工作频率，使设计最终达到时序要求。约束越贴近真实需求，工具越能在“速度、面积、功耗”之间做出合适的选择；约束缺失或错误，工具要么过度优化某条路径，要么把真正关键的路径当成普通路径处理。

静态时序分析工具以约束作为判断时序是否满足设计要求的标准。它会在布局布线后给出时序报告，列出每条路径的起点、终点、数据到达时间、要求到达时间和余量。设计者需要正确输入约束，才能得到可信的分析结果。约束不是越紧越好，也不是把时钟频率填得越高越好；它必须与器件时序参数、板级延时和系统协议一致，并且留出合理的余量。

## 10.2 时序约束的分类

时序约束的内容可以归为三类：时钟约束、输入输出偏移约束和时钟例外。

**表 10-1　时序约束的分类**

| 类别 | 约束对象 | 主要内容 | 后续展开 |
|---|---|---|---|
| 时钟约束 | 时钟本身的周期、波形、相位和时钟之间的关系 | 主时钟、虚拟时钟、生成时钟、时钟延迟与不确定度 | 10.3～10.6 |
| IO 偏移约束 | 端口与外部器件之间的数据到达或稳定时间 | `set_input_delay`、`set_output_delay` | 10.7、10.8 |
| 时钟例外 | 不按默认单周期规则分析的路径 | 多周期路径、假路径、最大/最小延迟、模式常量分析 | 10.9 |

时钟约束是基础。周期约束确定了寄存器到寄存器路径的基本时间预算，生成时钟和虚拟时钟把派生时钟、外部参考时钟纳入同一套分析框架。输入输出偏移约束把芯片边界之外的延时转换回边界内的时序要求。时钟例外则是在全局约束建立之后，对特殊路径做的局部修正。

## 10.3 周期与寄存器到寄存器路径（公式1）

周期的概念是时序中最简单也是最重要的基础。不同工具对时钟的命名和约束方式不同，但“周期”这一概念是通用的，其他时序约束都建立在周期约束之上。

**图 10-1　寄存器到寄存器时序路径**

![寄存器到寄存器时序路径与延迟标注](/static/fpga-design-basics/ch10-ch11a-reg2reg-path.svg)

图中两个同步元件之间的路径包括：时钟源到发射寄存器的时钟支路延迟 $T_{\mathrm{cd1}}$，发射寄存器的时钟输出时间 $T_{\mathrm{cko}}$，中间的组合逻辑延时 $T_{\mathrm{logic}}$ 和网线延时 $T_{\mathrm{net}}$，以及捕获寄存器的建立时间 $T_{\mathrm{setup}}$。时钟源到捕获寄存器的时钟支路延迟记为 $T_{\mathrm{cd2}}$。

### 10.3.1 建立时间不等式

设发射沿在 $t=0$ 到达时钟源。数据在发射寄存器时钟引脚经过 $T_{\mathrm{cd1}}$ 后，再经过 $T_{\mathrm{cko}}$、$T_{\mathrm{logic}}$ 和 $T_{\mathrm{net}}$，到达捕获寄存器 D 端的时刻为：

$$
T_{\mathrm{cd1}} + T_{\mathrm{cko}} + T_{\mathrm{logic}} + T_{\mathrm{net}}
$$

下一个捕获沿在 $t=T_{\mathrm{clk}}$ 到达时钟源，经过 $T_{\mathrm{cd2}}$ 后到达捕获寄存器时钟引脚。为了让捕获寄存器可靠采样，数据必须在捕获沿之前至少 $T_{\mathrm{setup}}$ 的时间稳定下来，因此要求：

$$
T_{\mathrm{cd1}} + T_{\mathrm{cko}} + T_{\mathrm{logic}} + T_{\mathrm{net}}
\le T_{\mathrm{clk}} + T_{\mathrm{cd2}} - T_{\mathrm{setup}}
$$

移项得到时钟周期必须满足的条件：

$$
T_{\mathrm{clk}} \ge T_{\mathrm{cko}} + T_{\mathrm{logic}} + T_{\mathrm{net}} + T_{\mathrm{setup}}
- (T_{\mathrm{cd2}} - T_{\mathrm{cd1}})
$$

定义时钟偏移：

$$
T_{\mathrm{clk\_skew}} = T_{\mathrm{cd2}} - T_{\mathrm{cd1}}
$$

则最小周期为：

$$
T_{\mathrm{clk}} = T_{\mathrm{cko}} + T_{\mathrm{logic}} + T_{\mathrm{net}} + T_{\mathrm{setup}}
- T_{\mathrm{clk\_skew}} \qquad \text{（公式1）}
$$

这里的等式表示临界情况下的最小周期。$T_{\mathrm{clk\_skew}}$ 是带符号的量：捕获时钟支路比发射时钟支路晚到，偏移为正，相当于给路径留出更多时间；发射时钟支路更晚，偏移为负，则要求更长的周期。

### 10.3.2 公式1的符号说明

**表 10-2　公式1中的符号**

| 符号 | 含义 |
|---|---|
| $T_{\mathrm{clk}}$ | 时钟周期，即发射沿到下一个捕获沿的时间 |
| $T_{\mathrm{cko}}$ | 发射寄存器的时钟输出时间，从有效时钟沿到寄存器 Q 端数据稳定的内部延迟 |
| $T_{\mathrm{logic}}$ | 两个同步元件之间的组合逻辑延时 |
| $T_{\mathrm{net}}$ | 两个同步元件之间的片内布线延时 |
| $T_{\mathrm{setup}}$ | 捕获寄存器的建立时间，时钟有效沿到来前数据必须稳定的最短时间 |
| $T_{\mathrm{cd1}}$ | 时钟源到发射寄存器时钟引脚的时钟支路延时 |
| $T_{\mathrm{cd2}}$ | 时钟源到捕获寄存器时钟引脚的时钟支路延时 |
| $T_{\mathrm{clk\_skew}}$ | 时钟偏移，定义为 $T_{\mathrm{cd2}} - T_{\mathrm{cd1}}$ |

这条路径的检查对象是“从一个寄存器到另一个寄存器”的片内路径，因此组合逻辑延时和布线延时分开记为 $T_{\mathrm{logic}}$ 和 $T_{\mathrm{net}}$。当时钟偏移为零时，公式1退化为 $T_{\mathrm{clk}} = T_{\mathrm{cko}} + T_{\mathrm{logic}} + T_{\mathrm{net}} + T_{\mathrm{setup}}$，这是最常见的单周期路径形式。

### 10.3.3 保持关系的补充

建立检查看的是最长路径，保持检查看的是最短路径。对同一条寄存器到寄存器路径，保持关系要求发射沿发出的数据不要在捕获沿之后变化得太早：

$$
T_{\mathrm{cd1}} + T_{\mathrm{cko}} + T_{\mathrm{logic}} + T_{\mathrm{net}}
\ge T_{\mathrm{cd2}} + T_{\mathrm{hold}}
$$

其中 $T_{\mathrm{hold}}$ 为捕获寄存器的保持时间。建立关系决定最高工作频率，保持关系与时钟周期无关，但同样会随工艺、电压、温度、时钟偏移和最短路径延时变化。公式1给出的是建立时间约束下的最小周期，实际时序收敛还要同时满足保持关系。

## 10.4 Primary Clocks（主时钟）

主时钟（Primary Clocks）是直接定义在物理端口或引脚上的时钟，通常是板级晶振、外部时钟源或经过输入缓冲进入器件的时钟。主时钟的定义点推荐放在时钟的源头，也就是顶层输入端口附近，而不是放在经过输入缓冲或全局时钟缓冲之后的节点上。

**时钟源点在输入端口。** `sysclk` 经 `IBUF`、`BUFG` 后送到 `REGA`、`REGB` 的时钟端。工具从 `sysclk` 端口开始追踪时钟树，能够识别输入缓冲和全局时钟缓冲，并把时钟延迟传播到各个寄存器。若把主时钟定义在 `BUFG` 之后，工具对时钟树源头的认知会变弱，也不利于生成时钟和时钟偏移分析。

对应的 XDC 为：

```tcl
create_clock -period 10 [get_ports sysclk]
```

这条命令在 `sysclk` 端口上创建一个周期为 10 ns 的主时钟。未显式指定波形时，默认占空比为 50%，上升沿在 0 ns，下降沿在 5 ns。

开发板上的另一个时钟通过端口 `ClkIn` 进入器件，参数为：

- 周期为 10 ns；
- 占空比为 25%；
- 相移为 90°。

对应的 XDC 为：

```tcl
create_clock -name devclk -period 10 -waveform {2.5 5} [get_ports ClkIn]
```

`-waveform {2.5 5}` 表示一个周期内的第一个上升沿在 2.5 ns、第一个下降沿在 5 ns。周期为 10 ns，所以高电平宽度为 2.5 ns，占空比为 25%；上升沿相对默认的 0 ns 右移了 2.5 ns，即 90°。下一个上升沿在 12.5 ns。

**图 10-2　主时钟波形**

![Primary Clocks 波形：sysclk 与 devclk](/static/fpga-design-basics/ch10-ch11a-primary-clock-waveforms.svg)

`sysclk` 为 10 ns 周期、50% 占空比；`devclk` 为 10 ns 周期、25% 占空比，上升沿相对 `sysclk` 延后 2.5 ns。周期和波形一旦定义，工具就会按这些边沿关系分析寄存器到寄存器路径，以及后续输入输出偏移约束的参考边沿。

## 10.5 Virtual Clocks（虚拟时钟）

虚拟时钟（Virtual Clocks）没有对应的物理时钟源，也不驱动设计中的任何寄存器。它只提供一个时序参考，用来约束输入或输出端口，通常用于以下两类情形：

- 外部器件的 I/O 参考时钟不是设计中的某个时钟；
- FPGA 的 I/O 路径与一个内部生成的时钟相关，而该内部生成时钟无法与其派生的板级时钟正确对齐，或者外部板级时钟无法在 FPGA 内部直接获得。

在这种情况下，与其强行把外部时钟定义到某个内部节点，不如建立一个周期和波形与外部时钟一致的虚拟时钟，再用它作为 `set_input_delay` 或 `set_output_delay` 的 `-clock` 参考。虚拟时钟不会进入时钟树，也不会给内部寄存器提供时钟，它只参与端口时序关系的计算。

典型场景是：上游器件内部有一个寄存器，其输出经焊盘送到 FPGA 的 `dina` 输入，再进入 FPGA 内部寄存器；FPGA 内部寄存器由主时钟驱动；上游器件侧的时钟路径带有一个 1 ns 的延迟单元，虚拟时钟的周期和相位与 `sysclk` 相同。

**图 10-3　虚拟时钟用于输入延迟约束的场景**

![虚拟时钟用于输入/输出延迟约束的典型场景](/static/fpga-design-basics/ch10-ch11a-virtual-clock-scenario.svg)

对应的 XDC 示例为：

```tcl
create_clock -name sysclk -period 10 [get_ports clkin]
create_clock -name virclk -period 10
set_clock_latency -source 1 [get_clocks virclk]
set_input_delay -clock virclk -max 4 [get_ports ain]
set_input_delay -clock virclk -min 2 [get_ports ain]
```

逐行看：

1. 第一行在端口 `clkin` 上创建周期为 10 ns 的主时钟 `sysclk`，作为 FPGA 内部寄存器的参考。
2. 第二行创建周期为 10 ns 的虚拟时钟 `virclk`。命令没有指定物理对象，所以它不会驱动任何寄存器。
3. 第三行通过 `set_clock_latency -source 1` 为虚拟时钟设置 1 ns 的源延迟，用来模拟时钟在 FPGA 外部、到达源端之前的延迟。
4. 第四、五行用 `virclk` 作为 `-clock` 参考，分别约束端口 `ain` 的最大输入延迟 4 ns 和最小输入延迟 2 ns。

这里要区分“虚拟时钟的周期”和“源延迟”。周期描述时钟边沿的重复关系；源延迟描述这个时钟的边沿相对理想时间原点的偏移。上游器件时钟路径上的 1 ns 延迟，正是通过 `-source 1` 进入分析的。`-max` 和 `-min` 分别对应建立一侧的最晚到达和保持一侧的最早到达，后续还会结合输入路径进一步展开。

虚拟时钟也可以用于输出约束：当 FPGA 把数据送到一个由外部时钟采样的器件，而该外部时钟不是 FPGA 内部时钟时，可以用虚拟时钟作为 `set_output_delay` 的参考。它的价值在于把“板级时序关系”与“片内时钟网络”分开描述，既不让工具误以为外部时钟在片内，也避免为了约束端口而人为制造一条不真实的时钟路径。

## 10.6 Generated Clocks（生成时钟）

生成时钟（Generated Clocks）由主时钟经过时钟修改逻辑产生。主时钟与生成时钟之间的关系可以是以下任意一种：

- 简单的分频；
- 简单的倍频；
- 倍频与分频的组合，以获得非整数比，通常由 MMCM 和 PLL 完成；
- 相移或波形反转；
- 占空比变换；
- 以上方式的组合。

生成时钟的定义点应放在产生它的逻辑输出端，而不是放在经过后续全局时钟缓冲之后的节点。定义时要说明主时钟源和生成关系，工具才能沿时钟树传播正确的边沿。

一个典型例子是：`clkin` 经 `IBUF`、`BUFG` 进入 `mmcm0/CLKIN`；`CLKOUT` 经一个 `BUFG` 后送到 `REGA`、`REGB` 的时钟端；`CLKFBOUT` 经一个 `BUFG` 反馈到 `CLKFBIN`。生成时钟的定义点在 `mmcm0/CLKOUT`，主时钟源在 `mmcm0/CLKIN`。

对应的 XDC 示例为：

```tcl
create_clock -name clkin -period 10 [get_ports clkin]
create_generated_clock -name clkshift -source [get_pins mmcm0/CLKIN] -edges {1 2 3} \
  -edge_shift {2.5 0 2.5} [get_pins mmcm0/CLKOUT]
# First rising edge:   0ns + 2.5ns = 2.5ns
# Falling edge:        5ns + 0ns = 5ns
# Second rising edge:  10ns + 2.5ns = 12.5ns
```

这里 `-source [get_pins mmcm0/CLKIN]` 指定主时钟的源点，`-edges {1 2 3}` 依次选取主时钟的第一个上升沿、第一个下降沿和第二个上升沿，`-edge_shift {2.5 0 2.5}` 分别对这三个边沿施加偏移。主时钟 `clkin` 的周期为 10 ns，因此：

- 第一个上升沿：0 ns + 2.5 ns = 2.5 ns；
- 第一个下降沿：5 ns + 0 ns = 5 ns；
- 第二个上升沿：10 ns + 2.5 ns = 12.5 ns。

生成时钟的周期仍为 10 ns，高电平宽度为 2.5 ns，占空比为 25%，整体相位右移了 2.5 ns。

**图 10-4　生成时钟示例波形**

![Generated Clock 示例时钟波形](/static/fpga-design-basics/ch10-ch11a-generated-clock-waveforms.svg)

生成时钟与主时钟的关系也可以通过 `-divide_by`、`-multiply_by` 等参数描述。需要相移、波形反转或非整数比关系时，`-edges` 与 `-edge_shift` 更直接。无论用哪种方式，都应保证生成时钟的定义点、源点和主时钟定义形成一条可追踪的链路；同一时钟不要在多处重复定义，否则工具可能把同一条路径当成多个不同的时钟关系来分析。

## 10.7 输入偏移约束：set_input_delay（公式2）

输入偏移约束用来描述输入数据在有效时钟沿之后何时到达，对应命令是 `set_input_delay`。它约束的是端口之外的部分，FPGA 内部的输入路径由工具在分析时自动加上。

**图 10-5　输入偏移约束的时序路径**

![输入偏移约束的时序路径](/static/fpga-design-basics/ch10-ch11a-input-delay-path.svg)

图中上游器件的寄存器在时钟沿之后经过 $T_{\mathrm{cko}}$、$T_{\mathrm{output}}$ 和连接路径延时 $T_{\mathrm{logic}}$，把数据送到开发中器件的输入引脚；这个时刻记为 $T_{\mathrm{arrival}}$。数据进入器件后，还要经过输入路径延时 $T_{\mathrm{input}}$，才能到达捕获寄存器的 D 端，并满足 $T_{\mathrm{setup}}$。

### 10.7.1 路径与公式

输入数据到达数据边界（当前器件的输入引脚）的时刻为：

$$
T_{\mathrm{arrival}} = T_{\mathrm{cko}} + T_{\mathrm{output}} + T_{\mathrm{logic}}
\qquad \text{（公式2）}
$$

这里 $T_{\mathrm{cko}}$ 是上游器件的时钟输出时间，$T_{\mathrm{output}}$ 是上游器件从寄存器到输出引脚的输出路径延时，$T_{\mathrm{logic}}$ 是两器件之间的连接路径延时。$T_{\mathrm{arrival}}$ 就是数据到达当前器件输入引脚的累计时刻。

把公式2代入周期公式1，得到输入路径的建立条件：

$$
T_{\mathrm{arrival}} + T_{\mathrm{input}} + T_{\mathrm{setup}}
- T_{\mathrm{clk\_skew}} \le T_{\mathrm{clk}}
$$

即：

$$
T_{\mathrm{arrival}} + T_{\mathrm{input}} + T_{\mathrm{setup}}
\le T_{\mathrm{clk}} + T_{\mathrm{clk\_skew}}
$$

其中：

- $T_{\mathrm{input}}$ 是接收端器件从输入引脚到捕获寄存器的输入路径延时，包含输入缓冲/PAD、内部布线和输入侧的组合逻辑；
- $T_{\mathrm{setup}}$ 是捕获寄存器的建立时间。

当 $T_{\mathrm{clk\_skew}} = 0$ 时，上式退化为 $T_{\mathrm{arrival}} + T_{\mathrm{input}} + T_{\mathrm{setup}} \le T_{\mathrm{clk}}$。时钟偏移为正时，捕获沿相对发射沿更晚，右侧等效放宽；偏移为负时，要求更严格。因此不能脱离偏移符号直接断言“偏移为负才成立”，真正需要满足的是上面带符号的不等式。

**图 10-6　输入偏移约束的时序关系**

![输入偏移约束的时序关系示意](/static/fpga-design-basics/ch10-ch11a-input-delay-timing.svg)

图中时钟周期取 16 个相对时间格，$T_{\mathrm{cko}} = 2$、$T_{\mathrm{output}} = 3$、$T_{\mathrm{logic}} = 2$、$T_{\mathrm{input}} = 5$、$T_{\mathrm{setup}} = 3$。这些段长用于说明公式2与建立不等式的相对关系，不对应具体器件的时序参数。

### 10.7.2 约束命令与用法

`set_input_delay` 的基本形式是：

```tcl
set_input_delay -clock <clock> -max <value> [get_ports <port>]
set_input_delay -clock <clock> -min <value> [get_ports <port>]
```

`-max` 用于建立检查，描述外部数据最晚到达的时间；`-min` 用于保持检查，描述外部数据最早到达的时间。它们约束的是 $T_{\mathrm{arrival}}$ 这一外部部分，不包含片内的 $T_{\mathrm{input}}$；工具会在分析时把片内输入路径和捕获寄存器的建立/保持时间叠加进去。

从公式2可以得到建立一侧的时间预算：

$$
T_{\mathrm{input}} + T_{\mathrm{setup}}
\le T_{\mathrm{clk}} + T_{\mathrm{clk\_skew}} - T_{\mathrm{arrival,max}}
$$

$T_{\mathrm{arrival,max}}$ 越大，留给片内输入路径和建立时间的时间越少。保持一侧则关注 $T_{\mathrm{arrival,min}}$：数据不能早到越过捕获寄存器的保持窗口。实际约束值应来自外部器件的数据手册、输出延时参数、板级走线延时和时钟关系，不能只看一个经验数字。

当外部参考时钟不是设计中已有的时钟时，`-clock` 应指向虚拟时钟，而不是随意绑定到某个内部时钟。输入偏移约束和虚拟时钟配合，才能把“外部器件何时发数据”和“FPGA 内部何时采样”放到同一个分析框架里。

## 10.8 输出偏移约束：set_output_delay（公式3）

输出偏移约束用来描述输出数据必须满足的稳定时间，对应命令是 `set_output_delay`。它约束的是当前器件输出引脚之外的部分，用来把下游器件的建立时间要求翻译成当前器件输出端的要求。

**图 10-7　输出偏移约束的时序路径**

![输出偏移约束的时序路径](/static/fpga-design-basics/ch10-ch11a-output-delay-path.svg)

### 10.8.1 路径与公式

数据从当前器件的源寄存器出发，经过 $T_{\mathrm{cko}}$ 和输出路径 $T_{\mathrm{output}}$，到达当前器件的输出引脚；之后还要经过连接路径 $T_{\mathrm{logic}}$、下游器件的输入路径 $T_{\mathrm{input}}$，才能在下游捕获寄存器处满足 $T_{\mathrm{setup}}$。为满足下一级的建立时间要求，当前设计输出的数据必须在输出引脚之后经过 $T_{\mathrm{stable}}$ 稳定下来：

$$
T_{\mathrm{stable}} = T_{\mathrm{logic}} + T_{\mathrm{input}} + T_{\mathrm{setup}}
\qquad \text{（公式3）}
$$

这里的 $T_{\mathrm{stable}}$ 是当前器件输出引脚到下游捕获寄存器之间所需的稳定时间预算。将公式3代入周期关系：

$$
T_{\mathrm{cko}} + T_{\mathrm{output}} + T_{\mathrm{stable}}
\le T_{\mathrm{clk}} + T_{\mathrm{clk\_skew}}
$$

即：

$$
T_{\mathrm{cko}} + T_{\mathrm{output}} + T_{\mathrm{stable}}
- T_{\mathrm{clk\_skew}} \le T_{\mathrm{clk}}
$$

在临界情况下取等号：

$$
T_{\mathrm{cko}} + T_{\mathrm{output}} + T_{\mathrm{stable}}
- T_{\mathrm{clk\_skew}} = T_{\mathrm{clk}}
$$

其中：

- $T_{\mathrm{output}}$ 是当前器件从源寄存器到输出引脚的输出路径延时，包含输出侧组合逻辑、内部布线和输出缓冲/PAD；
- $T_{\mathrm{stable}}$ 是当前器件输出引脚之后，为满足下游采样所需的稳定时间；
- $T_{\mathrm{clk\_skew}}$ 同样是捕获时钟支路相对发射时钟支路的偏移。

与输入路径相同，偏移为正会放宽建立要求，偏移为负会收紧要求。输出路径的检查重点从“数据何时到”变成“数据必须多早稳定”；在保持一侧，则要保证输出数据在捕获沿之后不会过早变化。

**图 10-8　输出偏移约束的时序关系**

![输出偏移约束的时序关系示意](/static/fpga-design-basics/ch10-ch11a-output-delay-timing.svg)

图中时钟周期取 16 个相对时间格，$T_{\mathrm{cko}} = 2$、$T_{\mathrm{output}} = 4$、$T_{\mathrm{logic}} = 3$、$T_{\mathrm{input}} = 3$、$T_{\mathrm{setup}} = 2$、$T_{\mathrm{stable}} = 8$。这些数值用于说明公式3与输出建立条件的相对关系，不对应具体器件的时序参数。

### 10.8.2 约束命令与用法

`set_output_delay` 的基本形式是：

```tcl
set_output_delay -clock <clock> -max <value> [get_ports <port>]
set_output_delay -clock <clock> -min <value> [get_ports <port>]
```

`-max` 用于建立检查，描述下游要求的最晚稳定时间；`-min` 用于保持检查，描述下游允许的最早变化时间。它们约束的是公式3中的 $T_{\mathrm{stable}}$，不包含当前器件的 $T_{\mathrm{output}}$；工具会把当前器件的输出路径和下游预算叠加起来，检查是否满足周期关系。

如果输出端口由外部时钟采样，而这个时钟不在当前设计中，可以用虚拟时钟作为 `-clock` 参考。这样，`set_output_delay -max` 表达的是“下游捕获沿之前，当前器件输出必须提前稳定多少时间”，而不是把下游器件内部的逻辑强行放进当前设计的时钟树。

### 10.8.3 符号汇总

为了避免同一符号在不同路径中含义漂移，下面统一约定各符号的边界：

- $T_{\mathrm{cko}}$ 始终指发送端源寄存器的时钟输出时间；
- $T_{\mathrm{output}}$ 始终指发送端从源寄存器到发送端输出引脚的延时；
- $T_{\mathrm{input}}$ 始终指接收端从输入引脚到接收端捕获寄存器的延时；
- $T_{\mathrm{logic}}$ 在公式1中指片内组合逻辑延时，在公式2、3中指器件之间的连接路径延时；
- $T_{\mathrm{net}}$ 专指片内布线延时；
- $T_{\mathrm{stable}}$ 始终指当前器件输出引脚之后、为下游采样所需的稳定时间。

**表 10-3　时序约束中的主要符号**

| 符号 | 含义 | 出现位置 |
|---|---|---|
| $T_{\mathrm{clk}}$ | 时钟周期 | 公式1、输入与输出建立条件 |
| $T_{\mathrm{cko}}$ | 发送端源寄存器的时钟输出时间 | 公式1、公式2、公式3 |
| $T_{\mathrm{logic}}$ | 片内组合逻辑延时（公式1）；器件间连接路径延时（公式2、公式3） | 公式1、公式2、公式3 |
| $T_{\mathrm{net}}$ | 片内布线延时 | 公式1 |
| $T_{\mathrm{setup}}$ | 捕获寄存器建立时间 | 公式1、公式2、公式3 |
| $T_{\mathrm{hold}}$ | 捕获寄存器保持时间 | 保持关系 |
| $T_{\mathrm{cd1}}$ | 时钟源到发射寄存器时钟引脚的支路延时 | 公式1、保持关系 |
| $T_{\mathrm{cd2}}$ | 时钟源到捕获寄存器时钟引脚的支路延时 | 公式1、保持关系 |
| $T_{\mathrm{clk\_skew}}$ | 时钟偏移，$T_{\mathrm{cd2}} - T_{\mathrm{cd1}}$ | 公式1、输入与输出建立条件 |
| $T_{\mathrm{output}}$ | 发送端从源寄存器到输出引脚的输出路径延时 | 公式2、公式3 |
| $T_{\mathrm{input}}$ | 接收端从输入引脚到捕获寄存器的输入路径延时 | 公式2、公式3 |
| $T_{\mathrm{arrival}}$ | 输入数据到达当前器件输入引脚的累计时刻 | 公式2 |
| $T_{\mathrm{stable}}$ | 当前器件输出引脚之后、为下游采样所需的稳定时间 | 公式3 |

## 10.9 时钟例外（Timing Exceptions）

默认情况下，工具按单周期路径检查寄存器到寄存器的关系：发射沿和下一个捕获沿配对，数据必须在一个周期内完成传播。时钟例外用于告诉工具：某些路径不按这个默认规则检查，或者需要改变检查的周期数、起止时间。

**表 10-4　常用时序例外命令**

| Command | Function | 中文含义 |
|---|---|---|
| `set_multicycle_path` | Indicates the number of clock cycles required to propagate data from the start to the end of a path. | 指示数据从路径起点传播到终点所需的时钟周期数。 |
| `set_false_path` | Indicates that a logic path in the design should not be analyzed. | 指示设计中某条逻辑路径不参与时序分析。 |
| `set_max_delay`<br>`set_min_delay` | Sets the minimum and maximum path delay value. This overrides the default setup and hold constraints with user specified maximum and minimum delay values. | 设置路径延迟的最小值和最大值；用指定的最大/最小延迟覆盖默认的建立/保持约束。 |
| `set_case_analysis` | Performs timing analysis using logic constants or logic transitions on ports or pins to restrict the signals propagated through the design. | 利用端口或引脚上的逻辑常量、逻辑跳变进行时序分析，以限制信号在设计中的传播。 |

下面给出这些命令的典型用法。命令中的对象选择需要按实际设计改写，这里只表达结构。

```tcl
# 多周期路径：允许两个周期完成，并配套设置保持沿
set_multicycle_path 2 -setup -from [get_cells src_reg*] -to [get_cells dst_reg*]
set_multicycle_path 1 -hold  -from [get_cells src_reg*] -to [get_cells dst_reg*]

# 假路径：不参与时序分析的路径
set_false_path -from [get_ports rst_n]

# 最大/最小延迟：覆盖默认的建立/保持检查
set_max_delay 5 -from [get_ports din] -to [get_ports dout]
set_min_delay 1 -from [get_ports din] -to [get_ports dout]

# 模式常量分析：把模式端口固定为指定电平后再分析
set_case_analysis 0 [get_ports test_mode]
```

几条命令的侧重点不同：

- **`set_multicycle_path`** 用于数据需要多个周期才能稳定的路径。设置建立检查的周期数后，保持检查的默认边沿也会随之移动；通常需要再显式设置 `-hold`，把保持沿放回期望的位置。多周期约束必须与真实的数据有效节拍一致，不能为了“让报告变好”而随意放宽。
- **`set_false_path`** 用于确实不需要做时序分析的路径，例如已经做了同步处理的异步跨域路径、静态配置路径，或经过复位同步器后的复位释放路径。假路径不是“跳过设计检查”的许可证：异步跨域路径必须先有正确的同步结构，再用假路径或异步时钟组声明关系，而不是用假路径掩盖未同步的路径。
- **`set_max_delay` / `set_min_delay`** 用指定的最大/最小延迟覆盖默认的建立/保持检查，适合纯组合逻辑的输入到输出路径、异步接口，或者需要统一延迟预算的路径。它们不改变时钟周期，只改变这条路径的检查值。
- **`set_case_analysis`** 用端口或引脚上的逻辑常量、逻辑跳变限制信号传播，常用于模式选择、测试模式和配置引脚。它不是对硬件的约束，而是告诉分析工具“在当前分析模式下，这个信号应被视为固定值”。设置错模式，分析结果就会与实际工作状态不符。

异步时钟域之间的路径，在确认同步结构之后，通常用时钟组声明异步关系：

```tcl
set_clock_groups -asynchronous \
  -group [get_clocks clk_a] \
  -group [get_clocks clk_b]
```

与逐条 `set_false_path` 相比，时钟组把“两个时钟组之间不要求时序关系”这一设计意图表达得更完整，也更不容易漏掉路径。同步时钟域之间则不能这样处理，应根据生成时钟、相位或周期关系做正常分析。

## 10.10 时序约束的策略和方法

实施时序约束的一般策略是：先建立全局约束，再对快速或慢速的例外路径实施专门的约束。

**第一步：建立全局约束。** 把设计中的各时钟域分组，分别进行周期约束；为 MMCM、PLL、分频器和逻辑生成的时钟定义生成时钟；为需要约束外部接口的时钟建立虚拟时钟；对异步时钟组声明关系。全局约束建立后，工具才能对寄存器到寄存器路径形成完整的时间预算。

**第二步：约束输入输出边界。** 对 FPGA 的输入输出管脚进行偏移约束，用 `set_input_delay` 和 `set_output_delay` 描述外部到达和外部稳定时间。对纯组合逻辑的输入管脚到输出管脚路径，需要单独设置最大/最小延迟，因为这条路径两端都没有寄存器，默认的寄存器到寄存器检查覆盖不到它。端口约束的参考时钟要选对：外部参考时钟在设计中不存在时，用虚拟时钟；由内部时钟直接采样时，用对应的内部时钟。

**第三步：处理特殊路径。** 检查不同时钟域之间的路径、多周期路径、假路径、模式常量路径和需要统一延迟预算的接口。对确实异步的路径，先保证同步结构正确，再用时钟组或假路径声明；对多周期路径，建立和保持两侧的约束要配套；对纯组合路径，最大/最小延迟要覆盖所有工作模式。

**第四步：验证与迭代。** 约束写完后，要检查是否存在未约束的路径、没有时钟驱动的寄存器、未定义的时钟关系、输入输出延迟参考时钟不匹配等问题。时序报告要结合时钟交互报告、未约束路径报告和关键路径报告一起看，不能只看某一个最差余量。发现路径不满足时，先确认约束是否准确，再决定是调整约束、修改代码还是调整实现策略。

在约束组织上，有几个实用原则：

- **先定义时钟，再引用时钟。** `set_input_delay`、`set_output_delay`、多周期约束都依赖时钟对象；时钟未定义就引用，约束可能落在错误的边沿或直接失效。
- **对象尽量精确。** 使用明确的端口、引脚、寄存器或时钟名，少用范围过大的通配符；例外路径越精确，越不容易误伤其他路径。
- **全局约束与局部例外分层。** 顶层负责时钟、虚拟时钟、时钟组和 IO 偏移；模块或接口层负责该范围内的多周期、假路径和最大/最小延迟。避免在多个层级重复定义同一条路径的约束而造成冲突。
- **约束与系统协议一致。** 输入/输出延迟值来自外部器件时序、板级走线和时钟关系；多周期路径的周期数来自数据有效节拍；假路径来自真正的异步或静态性质。约束是对协议的量化，不是对报告的修饰。
- **留出合理余量。** 时钟抖动、工艺/电压/温度变化和实现差异都会影响结果，约束应给这些因素留出空间。过度约束会让工具为了不可能达到的目标消耗面积和功耗，甚至使实现结果变差；约束过松则会把风险留到板级调试阶段。
- **工具语法不同，方法相通。** 具体命令名和选项会因工具软件不同而有差异，但周期、主时钟、虚拟时钟、生成时钟、输入输出偏移、时钟例外这些概念和推导关系是一致的。理解了时序关系，换工具只是语法映射问题。

时序约束的最终目标，是让工具在正确的时间预算下做正确的优化，并让设计者能根据报告找到真正需要修改的路径。全局约束给出基准，边界约束描述系统接口，时钟例外处理特殊协议；三者配合，才构成一套可验证、可维护的约束方案。

---

[← 上一篇：模块划分](/books/fpga-design-basics/Module_Partitioning/index.html) · [返回系列导读](/books/fpga-design-basics/Series_Guide/index.html) · [下一篇：时序优化 →](/books/fpga-design-basics/Timing_Optimization/index.html)
