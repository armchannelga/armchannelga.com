# 同步时序设计

一个设计里出现两个时钟，跨时钟域问题就随之而来。信号从 `clk_a` 域产生、要送到 `clk_b` 域使用时，不能简单地拉一根线过去：接收端的触发器只认识自己的时钟沿，如果采样沿正好落在信号跳变附近，它可能进入亚稳态，输出在一段时间内既不是 0 也不是 1；如果脉冲太窄，它甚至可能一脚都踩不到。跨时钟域处理的核心，就是让“不确定”不进入后续逻辑。

按信号宽度和信号位宽，常见情况可以分成几类：单 bit 信号按源域脉冲宽度分两种情况，分别用脉宽延长和两级同步器；多 bit 并行数据一般交给 DPRAM 或 FIFO；变化很慢的多 bit 信号可以连续采样两次再比较；最后，时钟上升沿和下降沿混用会把组合逻辑的可用时间压缩到半个周期，直接影响 Fmax。下面依次展开。

## 2.1 单 bit 跨时钟域的两个困难

先看一个单 bit 输入信号从 `clka` 域送进 `clkb` 域。它有两个典型问题。

第一是漏采。如果脉冲高电平的宽度小于 `clkb` 的一个周期，那么有可能整个脉冲都落在两个相邻的 `clkb` 采样沿之间，`clkb` 域的寄存器根本看不到它。第二是不稳定。即使脉冲足够宽、必然会被采到，采样沿仍可能正好撞上信号从 0 变 1 或从 1 变 0 的瞬间，此时触发器输出会在一段时间内处于不确定状态，也就是图中标出的 `not stable` 区间。

![单 bit 输入信号跨时钟域采样的两种情况](/static/fpga-design-basics/ch01-ch02-single-bit-cdc-timing.svg)

*图 2-1　单 bit 输入信号跨时钟域采样的两种情况：上组为源信号宽度小于 `clkb` 一个周期，下组为大于 `clkb` 一个周期*

图 2-1 按源信号宽度与 `clkb` 周期的关系分成上下两组。上组中 `sig_a` 的宽度小于 `clkb` 的一个周期，采样结果可能完全错过这个脉冲；下组中 `sig_a` 的高电平持续超过一个 `clkb` 周期，肯定能被采样到，但采样沿落在跳变附近时，`sig_b` 会先出现一段 `not stable` 的不确定区间，之后才稳定到某个值。前者是“采不到”，后者是“采到了但值不可靠”，两者需要不同的处理。

把这两种情况列成表，会更清楚后面的做法为什么不同：

| 情况 | 源信号宽度与 `clkb` 周期的关系 | 后果 | 处理 |
|---|---|---|---|
| 情况一 | 小于一个周期 | 可能完全采不到 | 先延长脉宽，再进入同步器 |
| 情况二 | 大于一个周期 | 一定能采到，但可能采到不稳定值 | 直接使用两级同步器 |

## 2.2 两种处理方式

先给出两种情况共用的两级同步器。它在 `clkb` 域连续打两拍，第一级负责接收可能不稳定的输入，第二级用完整的一个时钟周期让第一级的输出稳定下来：

```verilog
module cdc_sync2 (
    input  wire I_clk,
    input  wire I_rst_n,
    input  wire I_d,
    output wire O_q
);
    (* ASYNC_REG = "TRUE" *) reg sync_ff1;
    (* ASYNC_REG = "TRUE" *) reg sync_ff2;

    always @(posedge I_clk or negedge I_rst_n) begin
        if (!I_rst_n) begin
            sync_ff1 <= 1'b0;
            sync_ff2 <= 1'b0;
        end else begin
            sync_ff1 <= I_d;
            sync_ff2 <= sync_ff1;
        end
    end

    assign O_q = sync_ff2;
endmodule
```

`sync_ff1` 的输出有可能在采样沿后短暂振荡，但它不直接参与后续逻辑；`sync_ff2` 在下一个 `I_clk` 上升沿采样 `sync_ff1`，此时第一级已经稳定，于是送到设计中的 `O_q` 是一个干净的逻辑值。这两级触发器之间不应插入组合逻辑，布局时也应尽量靠近，所以代码中给它们加上 `ASYNC_REG` 属性，提醒综合和布局工具把这两级当作同步链处理。两级同步器不能消除亚稳态出现的概率，它只是把输出进入设计的时间推迟一拍，让亚稳态有足够时间收敛；工程上通过增加级数来改善 MTBF，而常规数据路径通常两级就够用。

### 2.2.1 情况一：脉宽延长

如果源信号太窄，先把它在 `clka` 域展宽，再交给 `cdc_sync2`。下面的代码在 `clka` 域对输入连续打两拍，得到 `sig_a` 和 `sig_ad`，两者相或后作为展宽信号 `sig_a_ext`：

```verilog
module cdc_pulse_extend (
    input  wire I_clk_a,
    input  wire I_rst_n_a,
    input  wire I_sig_a,
    input  wire I_clk_b,
    input  wire I_rst_n_b,
    output wire O_sig_b
);
    reg sig_a;
    reg sig_ad;

    always @(posedge I_clk_a or negedge I_rst_n_a) begin
        if (!I_rst_n_a) begin
            sig_a  <= 1'b0;
            sig_ad <= 1'b0;
        end else begin
            sig_a  <= I_sig_a;
            sig_ad <= sig_a;
        end
    end

    // 两拍相或，高电平至少展宽一个 clk_a 周期
    wire sig_a_ext = sig_a | sig_ad;

    cdc_sync2 u_sync2 (
        .I_clk   (I_clk_b),
        .I_rst_n (I_rst_n_b),
        .I_d     (sig_a_ext),
        .O_q     (O_sig_b)
    );
endmodule
```

展宽后的 `sig_a_ext` 要保证高电平宽度大于 `clkb` 的一个完整周期，否则仍然可能漏采。图中两拍相或只把宽度增加到约两个 `clka` 周期，这适用于 `clka` 周期与 `clkb` 周期接近、或 `clka` 较慢的场合；如果 `clka` 远快于 `clkb`，两个 `clka` 周期可能还不到一个 `clkb` 周期，就需要增加延迟级数，或者用一个计数器把高电平保持到足够长。展宽只是把“可能漏采”变成“必定被采到”，采样结果是否稳定仍由后面的两级同步器负责，所以 `sig_a_ext` 必须继续进入 `cdc_sync2`，不能直接接到 `clkb` 域逻辑。

![单 bit 跨时钟域的信号同步结构](/static/fpga-design-basics/ch01-ch02-synchronizer-pulse-extend.svg)

*图 2-2　单 bit 跨时钟域的信号同步结构：（a）脉宽延长；（b）基本同步器（打两拍）*

图 2-2(a) 画出的是前面这段展宽逻辑：`clka` 域两个寄存器分别保存原信号和延迟一拍后的信号，经二输入或门合成，再送入 `clkb` 域。图 2-2(b) 是基本同步器：源端一级寄存器之后，接收端用两个 `clk_2` 触发器连续采样，最后输出到设计中。实现时把 (a) 的输出接到 (b) 的输入，就得到既展宽又同步的完整链路。

### 2.2.2 情况二：直接两级同步

源信号宽度已经大于 `clkb` 一个周期时，不需要延长，直接把它接到 `cdc_sync2` 的输入即可。这个连接可以写成：

```verilog
cdc_sync2 u_sync_sig_a (
    .I_clk   (I_clk_b),
    .I_rst_n (I_rst_n_b),
    .I_d     (sig_a_from_clk_a),
    .O_q     (sig_b)
);
```

这里 `sig_a_from_clk_a` 应来自 `clka` 域的一个寄存器输出，而不是一段组合逻辑，以免组合毛刺被当作有效信号送进同步器。信号在 `clkb` 域的有效电平会晚两拍出现，因此下游逻辑必须按“至少两个 `clkb` 周期”的延迟来设计，而不能假设它和 `clkb` 域其他信号同拍。

## 2.3 多 bit 并行数据：DPRAM 与 FIFO

单 bit 可以靠两级同步器逐位搬过去，但多 bit 并行数据不能简单地对每一位都加一个 `cdc_sync2`。原因是每一位到达接收端的时间有先后，采样沿可能落在总线的跳变窗口内：高位已经被采到新值，低位还停留在旧值，结果得到一个从未在总线上出现过的组合。即使每一位都经过两级同步、每一位都消除了亚稳态，也不代表它们组合起来是同一时刻的数据。

为了避免在异步时钟域之间产生错误的采样电平，通常用 RAM 或 FIFO 缓存来完成数据转换，其中 DPRAM 是最常用的缓存单元。DPRAM 有两个独立的时钟端口：输入端用上级时钟写数据，输出端口用本级时钟读数据，读写口分属不同时钟域，由此完成跨时钟域的数据交换。

下面的包装模块实例化一个双口 RAM，两个口分别工作在不同时钟下。地址 10 位、数据 32 位，对应 1024 个 32 位字：

```verilog
module async_dpram_wrapper (
    input  wire        I_clka,
    input  wire        I_ena,
    input  wire [0:0]  I_wea,
    input  wire [9:0]  I_addra,
    input  wire [31:0] I_dina,
    input  wire        I_clkb,
    input  wire        I_rstb,
    input  wire        I_enb,
    input  wire [9:0]  I_addrb,
    output wire [31:0] O_doutb
);
    blk_mem_gen_0 u_blk_mem_gen_0 (
        .clka  (I_clka),
        .ena   (I_ena),
        .wea   (I_wea),
        .addra (I_addra),
        .dina  (I_dina),
        .clkb  (I_clkb),
        .rstb  (I_rstb),
        .enb   (I_enb),
        .addrb (I_addrb),
        .doutb (O_doutb)
    );
endmodule
```

`clka` 域通过 `addra`、`dina` 和写使能 `wea` 写入数据，`clkb` 域通过 `addrb` 读取、从 `doutb` 得到数据。地址和数据都只在各自的时钟域内变化，跨时钟域的是存储器阵列本身，而不是某一根数据线，因此不会出现逐位同步带来的组合撕裂。使用 DPRAM 时要注意读写同一地址的时序关系：写入时钟域完成写入后，读时钟域要等读出的数据真正稳定再使用，不能假设写使能一变，读数据就在下一拍立即更新。

FIFO 解决的是另一类问题。如果数据是顺序产生、顺序消费的数据流，使用异步 FIFO 比在 DPRAM 外面自己维护读写指针更直接：写端口用上级时钟，读端口用本级时钟，空满标志分别告诉两边何时可以读、何时可以写。异步 FIFO 内部对读写指针做跨时钟域处理，并在指针跨过边界时产生空满指示；使用者只需要遵守“非空才读、非满才写”的握手规则。DPRAM 适合按地址共享一块缓冲，FIFO 适合连接一条数据流，两者都是把多 bit 数据的同步问题转化为缓存和指针的同步问题。

## 2.4 慢变多 bit 信号：两次采样再比较

有一类多 bit 信号既不是流，也不方便走 DPRAM/FIFO：它变化很慢，例如一个配置字或一个状态编码，有效时间远长于采样时钟周期。对这类信号，简单打两拍可以消除亚稳态，却仍可能采到某次跳变中途的混合值，所以还要加一层确认：进行两次同步采样，只有两次结果一致，才认为当前采样值是可靠的。

这个做法的前提是信号慢变：它的有效时间必须至少大于被采样时钟的两个周期。这样在信号稳定期间至少能落下两个采样沿，才有机会得到两次相同的采样结果；如果信号变化频繁，两次结果总是不一致，确认逻辑就会一直等不到更新。

先看一个只看单次采样值的错误例子。假设输入 `I_di` 是 8 位，设计希望在 `I_di` 的值为 1 时把标志 `S_do` 置 1，但 `I_di` 与 `I_clk` 不同步：

```verilog
module level_detect_wrong (
    input  wire       I_clk,
    input  wire       I_rst_n,
    input  wire [7:0] I_di,
    output reg        S_do
);
    reg [7:0] S_di_buf;

    always @(posedge I_clk or negedge I_rst_n) begin
        if (!I_rst_n)
            S_di_buf <= 8'd0;
        else
            S_di_buf <= I_di;
    end

    always @(posedge I_clk or negedge I_rst_n) begin
        if (!I_rst_n)
            S_do <= 1'b0;
        else if (S_di_buf == 8'd1)
            S_do <= 1'b1;
    end
endmodule
```

`S_di_buf` 每个时钟沿采样一次 `I_di`，第二个 `always` 块直接判断 `S_di_buf` 是否等于 1，一旦相等就把 `S_do` 置 1 并保持。仿真过程里，`I_di` 从 `00` 变到 `0F` 的时刻，最低位比其它位更早完成翻转，于是总线上出现了一个很短时间的 `01`：

![慢变多 bit 信号的错误采样波形](/static/fpga-design-basics/ch01-ch02-multibit-error-sampling.svg)

*图 2-3　慢变多 bit 信号的错误采样波形*

波形中 `I_di` 最终显示为 `0F`，但 `S_di_buf` 仍为 `01`，随后 `S_do` 被置 1。这个 1 并不是“输入等于 1”的正常检测结果，而是总线从 `00` 向 `0F` 翻转途中经过 `01` 时被单个时钟沿正好采到。各数据位翻转速度不同，采样时刻看到的不是同一时刻的总线值；只采样一次，就无法区分“稳定的 1”和“跳变途中短暂出现的 1”。

修正思路是连续采样两次并比较，只有两次结果相同才更新用于判断的同步值：

```verilog
module level_detect_fixed (
    input  wire       I_clk,
    input  wire       I_rst_n,
    input  wire [7:0] I_di,
    output reg        S_do
);
    reg [7:0] S_di_1d;
    reg [7:0] S_di_2d;
    reg [7:0] S_di_3buf;
    reg [7:0] S_di_syn;

    always @(posedge I_clk or negedge I_rst_n) begin
        if (!I_rst_n) begin
            S_di_1d   <= 8'd0;
            S_di_2d   <= 8'd0;
            S_di_3buf <= 8'd0;
            S_di_syn  <= 8'd0;
        end else begin
            S_di_1d   <= I_di;
            S_di_2d   <= S_di_1d;
            S_di_3buf <= S_di_2d;
            if (S_di_2d == S_di_3buf)
                S_di_syn <= S_di_3buf;
        end
    end

    always @(posedge I_clk or negedge I_rst_n) begin
        if (!I_rst_n)
            S_do <= 1'b0;
        else if (S_di_syn == 8'd1)
            S_do <= 1'b1;
    end
endmodule
```

`S_di_1d` 和 `S_di_2d` 构成两级同步，`S_di_3buf` 再延迟一拍，保留前一次同步采样的结果；比较的是相邻两拍的 `S_di_2d` 与 `S_di_3buf`。只有两者相等，说明最近两个采样点上的值一致，才把 `S_di_3buf` 写入 `S_di_syn`；如果不相等，`S_di_syn` 保持原值，等下一拍继续观察。`S_do` 再由 `S_di_syn == 8'd1` 产生，因此判断所依赖的是经过确认的稳定值，而不是单个采样沿偶然看到的组合。

回到前面的例子：`I_di` 从 `00` 到 `0F` 的跳变若在某一拍被采成 `01`，下一拍采到 `0F`，相邻两次结果不相等，`S_di_syn` 不会接受 `01`；只有连续两次都采到 `0F`，`S_di_syn` 才更新为 `0F`。代价是延迟增加了几拍，换来的是总线上短暂的不一致不会传播到输出。这也解释了为什么前提必须是“慢变”：如果两次采样之间信号又变了，确认逻辑就永远无法给出一个确定值。对于有效时间不足两个时钟周期的并行信号，应当改用 DPRAM/FIFO 这类带握手的缓存方案。

## 2.5 上升沿与下降沿不要混用

除非有特殊原因，同步设计应当避免混用上升沿和下降沿触发。原因不在于代码风格，而在于时序预算：上升沿触发和下降沿触发之间的组合逻辑路径只有半个时钟周期。

![时钟上升沿与下降沿混用后的同步路径](/static/fpga-design-basics/ch01-ch02-mixed-edge-fmax.svg)

*图 2-4　时钟上升沿与下降沿混用后的同步路径*

图 2-4 中，数据从左向右经过第一级触发器、组合逻辑 `Comb` 和第二级触发器。系统时钟一路直接触发第一级，另一路经反相器得到 `Sclk`，再触发第二级；反相前的时钟支路标为 `Dclk`。第一级在系统时钟上升沿更新，第二级在 `Sclk` 的上升沿更新，而 `Sclk` 是系统时钟的反相，所以第二级的更新时刻正好是系统时钟的下降沿。两级时序逻辑之间原本有一个完整周期给组合逻辑，现在只剩下半个周期：

$$
\frac{T}{2} = T_{co} + T_{delay} + T_{setup}, \qquad F_{max} = \frac{2}{T}
$$

式中 $T$ 为系统时钟周期，$T_{co}$ 是触发器时钟到输出的延迟，$T_{delay}$ 是中间组合逻辑的延迟，$T_{setup}$ 是第二级触发器的建立时间。这个关系默认时钟占空比为 50%，因为只有高、低电平各占一半，半个周期才是 $T/2$。它给出的结论是：对该电路的频率要求提高了一倍，或者说，同一段组合逻辑现在必须在半个周期内完成，留给逻辑的时序余量被压缩了一半。

把这种路径写成代码，可以看到两个 `always` 块分别使用相反的时钟沿：

```verilog
module mixed_edge_path (
    input  wire I_clk,
    input  wire I_rst_n,
    input  wire I_a,
    input  wire I_b,
    output reg  O_y
);
    reg r_comb_in;

    always @(posedge I_clk or negedge I_rst_n) begin
        if (!I_rst_n)
            r_comb_in <= 1'b0;
        else
            r_comb_in <= I_a ^ I_b;
    end

    always @(negedge I_clk or negedge I_rst_n) begin
        if (!I_rst_n)
            O_y <= 1'b0;
        else
            O_y <= ~r_comb_in;
    end
endmodule
```

`r_comb_in` 到 `O_y` 之间只有一个反相器，看起来延迟很小，但它仍然要满足半周期约束。如果中间换成加法器、比较器或较长的组合逻辑，半周期很快就不够用，Fmax 会明显下降。更麻烦的是，时钟反相引入了额外的时钟支路，占空比偏差会直接变成高、低半周期的偏差，时序分析必须把这条反相时钟当作独立的生成时钟来约束，而不能只检查主时钟。

因此，除非接口协议或外部器件强制要求，RTL 中应统一使用同一个时钟沿。需要隔拍处理时，用时钟使能或流水线寄存器来实现，不要用下降沿去“借半拍”。如果确实无法避免，就应把模型、时钟定义和约束都按半周期路径来处理，并验证占空比在最坏情况下的时序。

---

[← 上一篇：编码基本规范](/books/fpga-design-basics/Basic_Coding_Standards/index.html) · [返回系列导读](/books/fpga-design-basics/Series_Guide/index.html) · [下一篇：时钟设计策略 →](/books/fpga-design-basics/Clock_Design_Strategy/index.html)
