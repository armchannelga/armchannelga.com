# 系列导读：十二个主题，一条从“写对”到“做稳”的路径

![FPGA 基础教程封面](/static/cover/fpga.jpg)

FPGA 设计的基本功，不是孤立地写出一段能仿真的 RTL，而是让这段逻辑在真实的时钟、布线、接口、反压和约束下仍然成立。仿真通过只是起点：跨时钟域的信号可能在某个采样沿进入亚稳态，关键路径可能在布局布线后忽然差了几百皮秒，一个看似正确的缓存策略可能在往返延迟面前丢包，一个没有预留观测手段的设计可能在现场出问题后无从下手。

这个系列用十二篇文章走完这条链路。它不按语法、菜单或器件型号组织，而是按一个设计从想法走到交付所经过的环节组织：先把代码和时钟写对，再让数据流与控制转起来，接着学会复用和切分，最后用时序约束、时序优化和可测性设计把结果收住。

## 主题定位：从一段 RTL 到一个可交付的设计

十二个主题覆盖三件反复出现的事。

- **数据是否可靠。** 时钟域怎么划分，单 bit 与多 bit 信号怎么跨域，复位怎么释放，状态机怎么保证不进入死状态，靠的是第 01、02、03、07、12 篇讨论的约束和结构。
- **吞吐与面积如何交换。** 乒乓操作、串并转换、流水线、缓存 IP 和逻辑映射，本质上都在拿空间、运算单元或延迟去换吞吐与资源，对应第 04、05、06、08、11 篇。
- **工具如何验证你的意图。** 模块边界、时钟网络、时序约束和例外，决定了综合、布局布线和静态时序分析能不能按照你设想的路径工作，对应第 03、06、09、10、11 篇。

所以这套文章的目标不是把所有知识点铺成百科，而是让每个主题都落到一个可判断的问题上：什么时候该用，前提是什么，代价在哪里，什么现象说明用错了。

## 适合读者

这套文章适合以下读者：

- 正在学习数字电路或 FPGA 的本科生、研究生，已经能写简单的组合逻辑和时序逻辑，正在从“模块能跑”走向“系统能交”；
- 刚进入 FPGA、数字 IC 或嵌入式硬件岗位的工程师，希望补上学校里较少系统训练的设计方法；
- 从 MCU 或软件转向硬件的开发者，已经会写 Verilog，但对时钟域、约束、时序收敛和可测性还缺少整体框架；
- 需要复习某个主题、准备技术面试或做设计评审的工程师，可以把这里当作一份带判断线索的索引。

读之前最好能读写基本的 Verilog，知道触发器、建立时间和保持时间的概念，并且至少亲手跑过一次“综合—布局布线—看时序报告”的流程。没有完整跑过工具也不影响理解，但建议边读边用一个小工程复现文中的结构。如果你还没写过时序逻辑，先完成一个能综合、能上板的基础工程，再回来读这套文章会更顺畅。

文章里的代码示例以 Verilog 为主，约束和器件原语主要采用 Xilinx 工具中的常见写法。遇到 `BUFG`、`MMCM`、`Block RAM`、`XDC` 这些名称时，先看它在解决什么问题；原语的具体端口和参数，可以在用到时再查器件手册。概念本身不绑定某一家厂商。

## 学习路径

最省力的读法还是按编号顺序。十二篇之间有明显的依赖关系：不了解同步时序，读时钟设计和时序约束就只能记住命令；不了解数据流，读模块划分和时序优化就容易把结构当作模板。如果时间有限，可以按下面四段推进，每段完成一个小目标再进入下一段。

| 阶段 | 篇目 | 这一段要解决的问题 | 完成的标志 |
|---|---|---|---|
| 一、先让每一拍可信 | 01–03 | 代码怎么写、跨时钟域怎么处理、时钟怎么组织 | 拿到一个跨域信号，能先判断它属于哪类问题，再选择同步器、FIFO 或握手；看到时钟结构，能说清为什么不用门控 |
| 二、让数据流和控制转起来 | 04–07 | 缓冲、并行、流水和状态机如何组成一条连续的数据通路 | 能把一个处理流程拆成流水，能说清乒乓为什么省空间，能写出带默认状态和初始状态的三段式状态机 |
| 三、学会复用与切分 | 08–09 | 缓存 IP 怎么选，模块边界怎么划 | 能按深度、宽度、读写时钟和带宽选择 FIFO 或 RAM；能沿着存储、时钟域和关键路径给一个中等规模设计划分模块 |
| 四、收敛与维护 | 10–12 | 约束怎么写、时序不满足怎么办、怎么让问题可查 | 能为核心路径写出主时钟和 IO 约束，能从时序报告反查约束和结构，知道可测性接口应该在什么时候预留 |

每读一篇，可以用三个问题检查自己：它解决什么问题，它依赖什么前提，它的代价是什么。能用自己的话答出来，再进入下一篇。第一遍按顺序读，第二遍可以带着工程里的具体问题跳读，例如时序差了好几纳秒时回到第 10、11 篇，跨域数据出错时回到第 02 篇，缓存空满异常时回到第 08 篇。

## 十二篇文章

下面按编号列出每篇的入口和一句话导读。

1. [01 编码基本规范](/books/fpga-design-basics/Basic_Coding_Standards/index.html) — 从端口命名、注释、位宽、锁存器和组合环入手，说明怎样把设计意图写在代码表面，并给出可直接套用的三段式状态机骨架。
2. [02 同步时序设计](/books/fpga-design-basics/Synchronous_Sequential_Design/index.html) — 按单 bit 脉冲、慢变多 bit 总线和并行数据流分别给出同步器、两次采样比较与 DPRAM/FIFO 的适用边界，最后解释正负沿混用为什么会压缩 Fmax。
3. [03 时钟设计策略](/books/fpga-design-basics/Clock_Design_Strategy/index.html) — 讨论全局时钟、时钟使能、缓冲原语与 PLL/MMCM 的取舍，核心是让时钟网络保持完整，把“这一拍是否更新”交给使能而不是门控。
4. [04 乒乓操作](/books/fpga-design-basics/Ping-Pong_Operation/index.html) — 用两块缓冲和两个选择器把写入与读出错开，解释它怎样实现无缝处理、节省缓冲，并让两个较低速的模块并行处理高速数据流。
5. [05 串并转换](/books/fpga-design-basics/Serial-to-Parallel_Conversion/index.html) — 从移位拼接讲到用状态机处理复杂的位序要求，再用 4 路并行 IFFT 与 1 路串行 IFFT 展示面积和时延的互换。
6. [06 流水线操作](/books/fpga-design-basics/Pipelining/index.html) — 说明流水线的单流向前提、级间划分与吞吐/延迟的关系，以及前级快于或慢于后级时该缓存、分流还是复制。
7. [07 状态机设计](/books/fpga-design-basics/State_Machine_Design/index.html) — 比较 Moore/Mealy、Binary/Gray/One-Hot/Johnson 编码和一段、二段、三段写法，给出状态机“一个模块、参数化状态名、默认状态与初始状态”的落地准则。
8. [08 IP使用之缓存](/books/fpga-design-basics/IP_Usage_Cache/index.html) — 围绕 FIFO 的 Standard/FWFT 读时序、RAM 的单口/简单双口/真双口和配置选项，说明缓存 IP 选型真正要看的是读写时钟、延迟和空满语义。
9. [09 模块划分](/books/fpga-design-basics/Module_Partitioning/index.html) — 从可复用性、输出寄存、存储与时钟域边界，到 500–5000 行的规模建议，讨论模块边界如何影响综合、布局布线和后面的约束。
10. [10 时序约束](/books/fpga-design-basics/Timing_Constraints/index.html) — 从周期公式开始，讲主时钟、虚拟时钟、生成时钟、输入/输出延迟和时钟例外，重点是如何让约束与设计意图一致。
11. [11 时序优化](/books/fpga-design-basics/Timing_Optimization/index.html) — 先检查过约束和例外，再调整工具参数，最后落到增加寄存器层、并行结构、展平逻辑、寄存器平衡、重排路径、逻辑复制和 RAM 映射七种 RTL 方法。
12. [12 设计的可测性和可维护性](/books/fpga-design-basics/Design_Testability_and_Maintainability/index.html) — 从闪灯、版本号、测试寄存器、环回、告警和在线抓数出发，把“出了问题能定位”做成设计的一部分。

## 收尾：十二个基本概念与十二个常见技巧

十二篇读完后，最容易留下印象的是一个个技巧，真正沉淀下来的是判断力。下面这张知识地图把全系列压成两栏：左栏是基本概念，右栏是常见技巧。概念是后面所有结构共享的语言，技巧则是这些概念在具体场景里的组合。

![十二个基本概念与十二个常见技巧组成的知识地图](/static/fpga-design-basics/ch11-ch12-review-map.svg)

*系列知识地图：左栏为十二个基本概念，右栏为十二个常见技巧。*

### 十二个基本概念清单

| # | 基本概念 | 一句话理解 | 展开 |
|---|---|---|---|
| 1 | 同步电路和异步电路 | 同步电路让所有寄存器服从同一时钟，路径延迟可以在确定周期内比较；异步电路存在彼此独立的时钟域，跨域信号必须显式处理。 | [02](/books/fpga-design-basics/Synchronous_Sequential_Design/index.html)、[03](/books/fpga-design-basics/Clock_Design_Strategy/index.html) |
| 2 | 竞争和冒险 | 同一信号经过不同路径到达的逻辑时间不同，会让组合输出出现短暂毛刺；控制逻辑、时钟和复位路径要特别防。 | [01](/books/fpga-design-basics/Basic_Coding_Standards/index.html)、[02](/books/fpga-design-basics/Synchronous_Sequential_Design/index.html) |
| 3 | 亚稳态 | 触发器在建立/保持窗口附近被采样时，输出可能短时间停在中间值；同步器的作用是给它留出恢复时间，而不是“消除”它。 | [02](/books/fpga-design-basics/Synchronous_Sequential_Design/index.html) |
| 4 | 同步复位和异步复位 | 同步复位在时钟沿生效，时序可分析；异步复位立即生效，但释放沿要同步到目标时钟域，避免复位撤除时的竞争。 | [01](/books/fpga-design-basics/Basic_Coding_Standards/index.html)、[02](/books/fpga-design-basics/Synchronous_Sequential_Design/index.html) |
| 5 | DFT | 这里指 Design for Testability（可测性设计），让逻辑可控制、可观测、可激励，以较低成本完成测试、诊断和自检；不要和信号处理里的离散傅里叶变换混淆。 | [12](/books/fpga-design-basics/Design_Testability_and_Maintainability/index.html) |
| 6 | PPA | Power、Performance、Area 的缩写；实际设计里通常落在资源、面积、吞吐和时序之间的取舍。 | [09](/books/fpga-design-basics/Module_Partitioning/index.html)、[11](/books/fpga-design-basics/Timing_Optimization/index.html) |
| 7 | harden 划分 | 把芯片中固定的硬核区域、接口和跨区域路径作为架构约束；跨 harden 的接口会引入额外延迟，协议和缓冲要按往返延迟设计。 | 本导读的综合练习 |
| 8 | 触发器、锁存器、寄存器 | 触发器边沿敏感，锁存器电平敏感，寄存器通常由一组触发器构成；RTL 里意外推断锁存器，往往意味着组合逻辑没有覆盖全部分支。 | [01](/books/fpga-design-basics/Basic_Coding_Standards/index.html) |
| 9 | Skew 和 Jitter | Skew 是同一时钟到不同寄存器的时间差，Jitter 是时钟边沿位置的随机抖动；两者一起压缩时序余量。 | [03](/books/fpga-design-basics/Clock_Design_Strategy/index.html)、[10](/books/fpga-design-basics/Timing_Constraints/index.html) |
| 10 | 建立时间和保持时间 | 数据在采样沿前必须稳定足够久（setup），采样后还要保持足够久（hold）；它们共同组成同步路径的时序窗口。 | [10](/books/fpga-design-basics/Timing_Constraints/index.html) |
| 11 | 系统的最高频率 Fmax | 由最差的寄存器到寄存器路径决定，可以写成 `Tclk = Tcko + Tlogic + Tnet + Tsetup - Tclk_skew`；缩短组合逻辑与布线延迟、减小建立时间和 skew，才能换来更高频率。 | [10](/books/fpga-design-basics/Timing_Constraints/index.html)、[11](/books/fpga-design-basics/Timing_Optimization/index.html) |
| 12 | 全局时钟、门控时钟和生成时钟 | 全局时钟走专用的低 skew 网络；门控时钟用组合逻辑直接切断时钟，容易产生毛刺；生成时钟由 PLL/MMCM 或逻辑分频得到，需要单独约束。 | [03](/books/fpga-design-basics/Clock_Design_Strategy/index.html)、[10](/books/fpga-design-basics/Timing_Constraints/index.html) |

### 十二个常见技巧清单

这张表同时可以当作自检：如果某个问题答不上来，就回到对应文章。

| # | 常见技巧 | 关键内容 | 自检问题 |
|---|---|---|---|
| 1 | [编码基本规范](/books/fpga-design-basics/Basic_Coding_Standards/index.html) | 端口方向、位宽匹配、注释率、四空格缩进、锁存器与组合环、三段式 | 不看注释，能否仅凭端口列表和代码结构判断数据方向、复位行为和状态机全貌？ |
| 2 | [同步时序设计](/books/fpga-design-basics/Synchronous_Sequential_Design/index.html) | 单 bit 脉宽延长与两级同步、多 bit DPRAM/FIFO、两次采样比较、避免正负沿混用 | 每个跨时钟域信号都有确定的同步策略，并且没有把多 bit 总线逐位打拍？ |
| 3 | [时钟设计策略](/books/fpga-design-basics/Clock_Design_Strategy/index.html) | 全局时钟、时钟使能替代门控、BUFG/BUFGMUX、PLL/MMCM 分频倍频 | 设计中的每个时钟是否必要，分频倍频是否优先交给 PLL/MMCM？ |
| 4 | [乒乓操作](/books/fpga-design-basics/Ping-Pong_Operation/index.html) | 双缓冲交替读写、无缝处理、节省缓冲、低速模块并行处理高速数据 | 能否画出两块缓冲在相邻周期中的读写角色？ |
| 5 | [串并转换](/books/fpga-design-basics/Serial-to-Parallel_Conversion/index.html) | 移位拼接、状态机控制位序、并行与串行 IFFT 的面积时延取舍 | 串行位序、位宽和拼接方向是否与协议严格一致？ |
| 6 | [流水线操作](/books/fpga-design-basics/Pipelining/index.html) | 单流向流程、级间划分、吞吐优先、前级与后级处理时间匹配 | 级间数据量匹配吗，流水线增加的是吞吐还是延迟？ |
| 7 | [状态机设计](/books/fpga-design-basics/State_Machine_Design/index.html) | Moore/Mealy、Binary/Gray/One-Hot/Johnson、一段/二段/三段、默认与初始状态 | 状态编码、输出类型和三段式是否与目标速度、面积匹配？ |
| 8 | [IP使用之缓存](/books/fpga-design-basics/IP_Usage_Cache/index.html) | FIFO 的 Standard/FWFT、RAM 的单口/简单双口/真双口、参数配置 | FIFO 的首字延迟、空满标志和 RAM 读写时钟关系是否核对过？ |
| 9 | [模块划分](/books/fpga-design-basics/Module_Partitioning/index.html) | 可复用逻辑聚合、同步子模块输出寄存、存储独立、时钟域分离、500–5000 行 | 边界是否沿着时钟域、存储和关键路径切开？ |
| 10 | [时序约束](/books/fpga-design-basics/Timing_Constraints/index.html) | 周期公式、主时钟/虚拟时钟/生成时钟、set_input_delay/set_output_delay、时钟例外 | 每条约束是否都能对应到设计里的时钟、端口或例外？ |
| 11 | [时序优化](/books/fpga-design-basics/Timing_Optimization/index.html) | 过约束检查、工具参数、七种 RTL 方法、Placement Seed 与 Multi-P&R | 动结构之前，是否先看过约束和时序报告的关键路径？ |
| 12 | [设计的可测性和可维护性](/books/fpga-design-basics/Design_Testability_and_Maintainability/index.html) | 闪灯、测试寄存器、版本号、测试源、环回、告警、在线抓数 | 如果现场出问题，能否在不接外部仪器的情况下把范围缩到某一段？ |

## 综合练习：跨 harden 的 32 拍延迟、64B 包与反压缓存

这道题把时钟、延迟、缓冲和反压放在一个小场景里，不需要复杂算法，却容易在“64”这个数字上出错。

### 题目

模块 A 位于 hardenA，模块 B 和模块 C 位于 hardenB。A、B 工作在同一个时钟域，A 到 B 的数据通路和 B 到 A 的反压通路各有 32 拍延迟；B 与 C 在同一个 harden 内，数据和反压是本地连接。A 向 B 发送 64B 的包，B 转发给 C，C 可以随时反压 B。

接口信号都以 B 为参照：

| 方向（相对 B） | 信号 | 位宽 | 说明 |
|---|---|---|---|
| 输入 | `i_data` | `[511:0]` | A 发给 B 的包数据 |
| 输入 | `i_valid` | 1 | A 指示数据有效 |
| 输出 | `o_ready` | 1 | B 是否接收；为 0 表示反压 A |
| 输出 | `o_data` | `[511:0]` | B 发给 C 的包数据 |
| 输出 | `o_valid` | 1 | B 指示数据有效 |
| 输入 | `i_ready` | 1 | C 是否接收；为 0 表示反压 B |
| 输入 | `i_clk` | 1 | A、B 的同一时钟 |
| 输入 | `i_rst_n` | 1 | 低有效复位 |

要求完成模块 B 的 RTL 和 UT（单元测试）仿真，保证功能正确；B 用 RAM 实现缓存，可手写也可由 EDA 工具例化，深度尽量小；C 反压期间 B 不能丢包，C 解除反压后只要 A 仍在发包，B 到 C 的输出就不能出现无数据可发的空拍。

把延迟单独画出来：

```text
hardenA                      hardenB
  A  ── data ──▶  32 拍  ──▶  B  ── data ──▶  C
  A  ◀── ready ──  32 拍  ──  B  ◀── ready ──  C
```

![跨 harden 的 32 拍延迟链路](/static/fpga-design-basics/ch11-ch12-harden-block.svg)

*图：A 与 B 之间的数据、反压各经过 32 拍延迟，B 与 C 位于同一 harden。*

B 和 C 之间没有跨 harden 的 32 拍延迟。A、B 同处一个时钟域，所以这里是链路延迟带来的流控问题，不是跨时钟域的亚稳态问题；一看到 harden 就套同步器，方向就错了。

### 先算清楚，再动手

64B 包在 512 位接口上正好一拍传完，所以这里的“64B”是包的容量，不是 64 拍。真正决定缓存深度的是两个 32 拍：

- 单向在途量：32 个包；
- 往返延迟：32 + 32 = 64 拍；
- 包与拍的换算：64B = 512 bit，在 512 位接口上，一个包就是 1 拍。如果接口位宽变成 64 位，一个包要 8 拍，缓冲深度按拍数会变成 512 拍，但对应的仍是 64 个在途包。先按包算，再按接口位宽换算成拍，不容易被数字带偏。

设 B 在某一拍因为 C 反压而拉低 `o_ready`。此时 A→B 链路上还有 32 个已经发出的包，会在随后 32 拍内到达；而 A 还要再过 32 拍才知道 `o_ready` 变低，这 32 拍里仍可能继续发包，它们会在第 32 到第 63 拍陆续到达。也就是说，从 B 决定反压开始，它还要额外接住 64 个包，缓存深度至少是 64。

反向也是同一个数。B 恢复 `o_ready` 后，A 要 32 拍才看到，数据再走 32 拍才回到 B，共 64 拍。如果 C 每拍都读，B 必须在恢复瞬间有足够的存量跨过这 64 拍，否则就会读空。所谓“C 反压时兜住”和“C 恢复时不断流”，其实由同一份 64 包的容量同时支撑。

所以理想边界下，最小深度是 64 项。如果 B 的 `o_ready`、`o_valid` 或 RAM 读写各多寄存一拍，最坏情况会在 64 的基础上再加 1–2 项；把实现做成 65 或 66 项，或者额外放一个两项的 skid buffer，都比把 64 当成万能数字更稳妥。最终取多少，要按接口的寄存级数逐拍推一遍。64×512 bit 的容量是 32 Kbit，也就是 4 KB，地址只需要 6 位；这个容量本身不大，难的是控制逻辑要把 64 拍前的接收承诺记在账上。

### 参考思路

把 B 看成一个带信用额度的弹性 FIFO，而不是一个只看当前空满的 FIFO。

- **入口与存储。** A 侧写、C 侧读，两边同钟。用 64×512 bit 的简单双口 RAM，读写指针各 6 位，维护占用计数 `used`。每个包一拍，不需要拆包和拼包。
- **信用账本。** B 在某一拍发出的 `o_ready`，要经过 32 拍到达 A，再经过 32 拍随数据返回到 B；一个许可从发出到可能变成写入，窗口是 64 拍。用一段长度覆盖实际往返拍数的信用队列记录已经发出的接收许可，每拍发出的许可最多在窗口末端兑现，过了窗口仍未回来的额度就可以释放；只有 `used + 队列中的未兑现许可数 < 深度` 时才继续接收。只在 `used` 接近满时拉低 `o_ready` 是不够的，因为那时还有已经上路的包；这个“在途量”正是本题最容易漏算的部分。
- **读侧与输出。** 读侧在 `used > 0` 时给出 `o_valid`，每个握手减 `used`。C 反压时，B 还要继续接住 A 已授权的包，直到占用达到上限；C 恢复时，B 先把存量送出去，同时把腾出的空间换成新的接收许可。输出端遵守 valid/ready 的稳定性要求：`o_valid` 拉高后，在 `i_ready` 到来之前不能撤下，也不能改数据。
- **FIFO 模式。** 如果用 Standard 模式，读使能后一拍才出数，`o_valid` 要跟着这个延迟走；如果用 FWFT，首字已经在输出端，但输出寄存器仍要保证反压期间数据稳定。两种模式都要把空标志、读使能和输出寄存器对齐，否则恢复瞬间容易出现空拍或重复。
- **深度与正确性的平衡。** 64 是理论最小值，实际实现要按输入输出寄存级数评估 65、66 或加一个小的 skid buffer。不要为了凑“最小”把在途量漏掉，也不要在 64 上叠很多级寄存器却不重新推导。

UT 不要只跑一个“A 持续发、C 持续收”的用例，这种用例会把反压和往返延迟全部藏起来。建议至少覆盖：

- C 持续反压足够长的时间，检查 B 的接收行为、占用计数和 `o_ready` 的收缩；恢复后连续读取，检查输出有没有空拍；
- A 暂停发送、C 继续读取，检查 B 会不会读空、读出重复数据或把旧数据留在接口上；
- 随机拉低 `i_ready`，配合 A 侧随机的 `i_valid`，用带包序号或时间戳的记分板检查包的顺序、数量和内容；
- 在满/空边界、指针回绕和复位之后各跑一遍，并用断言检查 RAM 不溢出、不读空、反压期间输出稳定；
- 让 `o_ready` 在 63、64、65 这几个深度附近来回变化，专门验证信用队列和在途量的对齐关系。

## 延伸阅读

1. *Advanced FPGA Design: Architecture, Implementation, and Optimization*，Steve Kilts 著。这本书把架构、流水线、时序收敛和综合优化放在同一个框架里讨论，适合在读完第 04–06 篇和第 10–11 篇之后回看：许多方法并不是孤立的技巧，而是围绕关键路径和吞吐量做出的结构选择。
2. 《Xilinx 可编程逻辑器件应用与系统设计》。这本书偏器件与系统实现，可以和本系列中全局时钟、块 RAM、I/O 约束和缓存 IP 的内容互相参照；当你想知道某个原语在具体器件里怎么用、某个 IP 的接口为什么这样定义时，可以从这里继续往下查。

## 写在最后

十二篇文章不会替你做设计决策，但可以让你在每次决策时知道自己在交换什么：用面积换吞吐，用寄存器换频率，用约束换确定性，用可观测性换取故障时的排障时间。下次打开一个工程，先别急着写 `always`；把时钟、数据流、状态、存储和边界在纸上画一遍，再落代码，很多问题在动手之前就已经有了答案。
