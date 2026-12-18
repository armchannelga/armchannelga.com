# 编码基本规范

代码是写给两类读者看的：综合器，以及几个月后回来修改设计的人。前者只关心逻辑是否等价、时序是否收敛；后者要在成百上千行 RTL 里迅速判断某个信号由谁驱动、起什么作用、边界条件在哪里。编码规范真正解决的，是后一种读者的阅读成本，同时顺带避免一些让综合工具无从下手、让仿真结果难以解释的写法。

下面几条规则看似琐碎，但它们共同指向同一个目标：让端口、位宽、组合逻辑和状态机的意图都写在代码表面，不需要靠猜。

## 1.1 端口命名

端口前缀直接标明信号方向，是整份规范里最容易被外部调用者感知的一条。约定如下：

| 端口方向 | 命名形式 |
|---|---|
| 输入 | `I_xxx` |
| 输出 | `O_xxx` |
| 双向 | `IO_xxx` |

方向前缀之后的名称应当“望文生义”，能一眼看出数据内容或控制含义，并采用适度的缩写。例如时钟写成 `I_clk`，低有效复位写成 `I_rst_n`，串口接收写成 `I_uart_rxd`，串口发送写成 `O_uart_txd`，双向 I2C 数据线写成 `IO_i2c_sda`。缩写是为了短，但不应短到需要翻文档才能解释，例如把 `I_uart_rxd` 压成 `I_ur` 就失去了可读性。

方向前缀还有一个实际好处：读端口列表时不需要来回查声明。看到 `I_` 就知道这个信号由上一层驱动，看到 `O_` 就知道本模块负责产生它，看到 `IO_` 就必须进一步确认三态使能和数据方向由谁控制。下面这个双向引脚缓冲器把三类端口放在一起：

```verilog
module pad_buffer (
    input  wire I_clk,
    input  wire I_rst_n,
    input  wire I_oe,
    input  wire I_tx,
    output wire O_rx,
    inout  wire IO_pad
);
    reg oe_r;

    always @(posedge I_clk or negedge I_rst_n) begin
        if (!I_rst_n)
            oe_r <= 1'b0;
        else
            oe_r <= I_oe;
    end

    assign IO_pad = oe_r ? I_tx : 1'bz;
    assign O_rx  = IO_pad;
endmodule
```

`IO_pad` 的驱动方向由 `oe_r` 决定：使能有效时把 `I_tx` 推到引脚，无效时释放为高阻；无论哪种状态，`O_rx` 都直接读回引脚上的实际电平。这里将输出使能打一拍再控制三态门，是为了避免组合使能切换时在引脚上产生一个短暂的方向毛刺。端口名、内部寄存器和三态赋值之间的关系，不依赖注释也能读出来。

## 1.2 注释与代码排版

注释以 `//` 开头，行注释的有效注释率应当达到 30% 以上。有效注释指的是能增加信息的说明，例如接口时钟关系、信号的物理含义、某个分支为什么必须存在、复位后第一拍为什么不能直接采样；把 `O_valid <= 1'b1;` 旁边再写一句“输出有效”并不算有效注释。注释率之所以是一个可度量的下限，是因为它迫使设计者在写代码时留下判断过程，而不是只留下结果。

代码排版统一使用四个空格缩进，不使用 TAB。不同编辑器对 TAB 的显示宽度理解不同，同一份文件在不同环境下打开，缩进会错位；版本控制中的 diff 也会因为空白字符差异变得难以阅读。四空格是一个折中：既能清楚地表示层级，又不会像八空格那样让多层嵌套迅速超出屏幕。

多条件判断中，每个子条件用括号隔开。例如：

```verilog
if (((S_a == S_b) && (S_a != S_c)) || (S_b == S_d))
```

这里有三层关系：`S_a == S_b` 与 `S_a != S_c` 先做逻辑与，其结果再与 `S_b == S_d` 做逻辑或。即使读者熟悉 Verilog 的运算符优先级，也不应该强迫他在心里展开表达式；给每个子条件加括号，可以明确优先级、突出逻辑分组，也避免在后续增删条件时引入微妙的优先级错误。括号不改变综合结果，却显著降低误读概率。

## 1.3 位宽、锁存器与组合反馈环

这三项是综合和仿真中最常见的“不报错但结果不对”的原因。它们有一个共同点：工具往往只给警告，甚至完全沉默，而错误要等到仿真波形或板级现象才暴露出来。

### 1.3.1 位宽匹配

Verilog 的位宽规则允许不同宽度的信号直接连接和运算，这会自动截断或扩展。多数情况下综合器只给出警告，于是进位、溢出或高位数据就在赋值时安静地丢掉了。写代码时应让参与运算的每一个操作数与结果位宽都明确对齐：

```verilog
module width_match_demo (
    input  wire [7:0] I_a,
    input  wire [3:0] I_b,
    output wire [7:0] O_sum,
    output wire       O_cout
);
    wire [8:0] sum_full;

    // 两个操作数都显式扩展到 9 位，结果也放进 9 位
    assign sum_full = {1'b0, I_a} + {5'd0, I_b};
    assign {O_cout, O_sum} = sum_full;
endmodule
```

`I_a` 是 8 位，`I_b` 是 4 位，两者相加最多得到 9 位。先用拼接把两个操作数都补到 9 位，再把 9 位结果拆成进位和 8 位和，读者一眼就能看出进位从哪里来、在哪个位宽上被保留。若把加法结果直接写进 8 位的 `O_sum`，进位会在赋值前被截掉；如果设计本来就不需要进位，那也应当把这种意图写在端口上，而不是让读者面对一个隐藏的截断。

有符号数还涉及符号扩展。将一个有符号的窄数送到宽端口时，应显式复制符号位，例如 `{{4{I_s[7]}}, I_s}`，而不是依赖隐式规则。显式扩展让位宽变化成为代码中的可见事件，审阅时不必再回忆 Verilog 的符号规则。

### 1.3.2 避免锁存器

电平敏感锁存器来自组合逻辑中“某些输入组合下输出没有赋值”的写法。综合工具为了保持输出，就只能把它实现成锁存器：

```verilog
// 会推断出锁存器：I_en 为 0 时 O_q 没有赋值，电路只能保持旧值
always @(*) begin
    if (I_en)
        O_q = I_d;
end
```

在同步设计中，这类锁存器通常不是有意设计的：它会让时序分析必须面对电平敏感路径，也容易在门级仿真中产生与 RTL 不一致的行为。避免方法是在组合 `always` 块入口先给所有输出赋默认值，再让各个分支覆盖：

```verilog
module latch_avoid (
    input  wire I_en,
    input  wire I_d,
    output reg  O_q
);
    always @(*) begin
        O_q = 1'b0;
        if (I_en)
            O_q = I_d;
    end
endmodule
```

`O_q` 在进入条件判断前已经有一个确定值，`I_en` 为 0 时它保持默认值而不是“保持旧值”，综合结果就是纯粹的组合逻辑。同样地，`case` 语句应当写全分支并带 `default`，`if` 链应当考虑所有情况；把全部路径补齐，锁存器就没有机会出现。

### 1.3.3 避免组合反馈环

组合反馈环指组合逻辑的输出未经寄存器就回到自己的输入，例如：

```verilog
wire loop_sig;
assign loop_sig = ~loop_sig;
```

这条赋值在逻辑上要求 `loop_sig` 同时等于自己的反相，没有稳定解。综合工具可能报组合逻辑环路，仿真器可能反复迭代而无法收敛，门级电路则可能表现为振荡。普通数据通路中出现组合环，几乎总是代码写错或逻辑层级连错。

如果确实需要“每隔一拍翻转一次”这类反馈行为，应把反馈路径切断在寄存器处：

```verilog
module toggle_ff (
    input  wire I_clk,
    input  wire I_rst_n,
    input  wire I_en,
    output reg  O_q
);
    always @(posedge I_clk or negedge I_rst_n) begin
        if (!I_rst_n)
            O_q <= 1'b0;
        else if (I_en)
            O_q <= ~O_q;
    end
endmodule
```

这里 `O_q` 的输出经过触发器才回到输入端，信号在一个时钟沿更新一次，组合逻辑中没有任何环路。所有普通的“下一状态由当前状态决定”的逻辑，都应当以这种寄存器反馈的形式出现。

## 1.4 状态机三段式

状态机采用三段式组织：第一段只更新状态寄存器，第二段由当前状态和输入计算次态，第三段产生输出。把这三件事分开写，最大好处是每一段都可以单独读懂、单独检查：状态寄存器段只有复位和状态更新；次阶段是一张纯组合的真值表；输出段只关心当前或下一状态如何变成端口值。

下面是一个完整的三段式状态机。它从空闲态出发，检测到 `I_start` 后进入运行态，运行态收到 `I_done` 后进入应答态，应答一拍后回到空闲态：

```verilog
module fsm_three_block (
    input  wire I_clk,
    input  wire I_rst_n,
    input  wire I_start,
    input  wire I_done,
    output reg  O_busy,
    output reg  O_ack
);
    localparam [1:0] S_IDLE = 2'd0;
    localparam [1:0] S_RUN  = 2'd1;
    localparam [1:0] S_ACK  = 2'd2;

    reg [1:0] state;
    reg [1:0] next_state;

    // 第一段：只负责状态寄存器的更新
    always @(posedge I_clk or negedge I_rst_n) begin
        if (!I_rst_n)
            state <= S_IDLE;
        else
            state <= next_state;
    end

    // 第二段：当前状态和输入共同决定次态
    always @(*) begin
        next_state = state;
        case (state)
            S_IDLE: begin
                if (I_start)
                    next_state = S_RUN;
            end
            S_RUN: begin
                if (I_done)
                    next_state = S_ACK;
            end
            S_ACK: begin
                next_state = S_IDLE;
            end
            default: begin
                next_state = S_IDLE;
            end
        endcase
    end

    // 第三段：输出由次态决定，并统一寄存一拍
    always @(posedge I_clk or negedge I_rst_n) begin
        if (!I_rst_n) begin
            O_busy <= 1'b0;
            O_ack  <= 1'b0;
        end else begin
            O_busy <= (next_state == S_RUN);
            O_ack  <= (next_state == S_ACK);
        end
    end
endmodule
```

三个 `always` 块各自只做一件事。第一段只使用非阻塞赋值，保证状态寄存器在时钟沿统一更新。第二段是纯组合逻辑，入口给 `next_state` 赋默认值 `state`，随后每个状态分支只描述“什么时候离开”，`default` 把未使用的编码（这里是 `2'd3`）引回空闲态，避免上电或软错误落入未知状态后无法恢复。第三段用次态来决定输出，使 `O_busy`、`O_ack` 与状态寄存器在同一拍对齐；如果直接使用当前状态，输出会比状态晚一拍，接口时序会多出一个周期的延迟。

三段式的边界划清之后，修改状态跳转只动第二段，增加输出只动第三段，复位行为只动第一段和第三段。代码的可维护性，正来自这种“每一段只有一个职责”的约束。

---

[← 返回系列导读](/books/fpga-design-basics/Series_Guide/index.html) · [下一篇：同步时序设计 →](/books/fpga-design-basics/Synchronous_Sequential_Design/index.html)
