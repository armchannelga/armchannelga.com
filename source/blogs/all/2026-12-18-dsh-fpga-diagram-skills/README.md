# 让 AI 画出可维护的 FPGA 图：我给 DSH 做了两个 Skill

<div class="blog-tags" aria-label="文章标签">
  <span>DSH</span>
  <span>AI Agent</span>
  <span>FPGA</span>
  <span>AsciiDraw</span>
  <span>WaveDrom</span>
  <span>文档工程</span>
</div>

写 FPGA 设计文档时，真正耗时间的经常不是正文，而是图。

改一个信号名，框图要重画；多一个等待周期，时序图要重新对齐；图从画图软件导出来以后，源文件过几天就找不到了。AI 写 RTL 已经越来越顺手，但让它画图，通常只能得到一张看起来不错、却没法继续维护的示意图。

我在本地使用的 DeepSeek Harness（DSH）里做了两个 Skill，专门解决这一类问题。它们不是“让 AI 输出一张图”，而是让 AI 产出**可编辑的图源**，再经过校验、渲染，变成文档和网页都能使用的 SVG。

## 为什么做成 Skill，而不是写一段提示词

如果只是在对话里说“帮我画一张时序图”，结果通常不可控：图的格式、周期、命名和排版每次都不一样，也没法验证。

Skill 把这些东西收敛成了一套固定流程：

- 什么场景用哪种图；
- 源文件应该是什么结构；
- 哪些字段可以写、哪些组合不合法；
- 渲染器如何生成 SVG；
- 改图时应该改哪一层。

它输出的不只是图片，而是一份可以进 Git、可以 diff、可以重新生成的图源。

## AsciiDraw：把框图画成真正的矢量图

第一个 Skill 叫 `asciidraw`，主要处理框图、结构图、状态机结构和各种不规则形状。

它可以创建官方 AsciiDraw 的 `.asciidraw` 文件，包含矩形、连接线、箭头和分组；同时提供了独立的扩展矢量格式 `.dshdiagram.json`，支持三角形、圆、椭圆、多边形、折线和自由路径。读取、修改、校验、导出都可以通过本地脚本完成，不需要打开网页或桌面应用。

早期用字符拼 SVG 的做法已经弃用。现在 SVG 中的矩形、连线、箭头、圆形和路径都是真正的矢量图元，中文标签和图形线条分离，不会因为字体替换出现断线。

这张两级触发器的同步时序路径图，就是用 AsciiDraw 的扩展矢量源文件生成的：数据输入、组合逻辑、两级触发器、时钟反相器和两条时钟路径都可以在源文件中找到对应元素。

<figure style="max-width:800px;margin:24px auto 28px;text-align:center;">
  <a href="fpga-sync-timing-path.svg" target="_blank" rel="noopener noreferrer"
    aria-label="查看两级触发器同步时序路径图" style="display:block;">
    <img src="fpga-sync-timing-path.svg" width="960" height="400"
      alt="使用 AsciiDraw Skill 生成的两级触发器同步时序路径图"
      loading="lazy" decoding="async"
      style="display:block;width:100%;max-width:800px;height:auto;margin:0;background:#ffffff;border:1px solid var(--component-border);border-radius:8px;box-shadow:0 4px 18px rgb(15 23 42 / 8%);" />
  </a>
  <figcaption style="margin-top:10px;color:var(--semantic-text);opacity:0.72;font-size:14px;line-height:1.6;">
    图 1：两级触发器之间的同步路径。第二级使用反相后的时钟沿采样，组合逻辑的可用时间随之缩短到半个周期。点击图片可查看大图。
  </figcaption>
</figure>

它真正有用的地方在“修改”环节：把 `Comb` 改个名字、调整一条路径、增加一个反相器，改的是源文件，不是重新拖一遍图形，也不需要猜测上一版的连接线画到了哪里。

## WaveDrom：让时序图变成可校验的数据

第二个 Skill 叫 `wavedrom`，专门处理时序图、寄存器位域图和逻辑示意图。

WaveDrom 的输入本身就是一段描述波形的 JSON。每个字符代表一个时钟周期，`tvalid`、`tready`、`tdata`、`tlast` 在一次握手里的先后关系可以直接在文本中看出来。

这个 Skill 做了三件小事：

- 严格解析 JSON，并同时运行官方 WaveJSON Schema 和语义检查；
- 用本地纯 Node 渲染器输出 SVG，不需要浏览器，也不依赖在线编辑器；
- 校验通过后，可以生成官方编辑器的临时链接，方便需要时再人工微调。

下面这张 AXI-Stream 握手图，`tvalid` 先拉高并等待一拍，`tready` 拉高后连续完成 `D0`、`D1` 两拍传输，最后一拍 `tlast` 为高。图中的时钟、数据和握手关系全部由 WaveJSON 生成，没有在图片上手工补线。

<figure style="max-width:800px;margin:24px auto 28px;text-align:center;">
  <a href="axis-handshake-timing.svg" target="_blank" rel="noopener noreferrer"
    aria-label="查看 AXI-Stream 握手时序图" style="display:block;">
    <img src="axis-handshake-timing.svg" width="740" height="216"
      alt="使用 WaveDrom Skill 生成的 AXI-Stream 握手时序图"
      loading="lazy" decoding="async"
      style="display:block;width:100%;max-width:800px;height:auto;margin:0;background:#ffffff;border:1px solid var(--component-border);border-radius:8px;box-shadow:0 4px 18px rgb(15 23 42 / 8%);" />
  </a>
  <figcaption style="margin-top:10px;color:var(--semantic-text);opacity:0.72;font-size:14px;line-height:1.6;">
    图 2：AXI-Stream 的一次带等待周期的握手。`tvalid` 等待 `tready` 后传输 `D0`，下一拍传输 `D1` 并置位 `tlast`。点击图片可查看大图。
  </figcaption>
</figure>

除了波形，它也能输出 `reg` 位域图和 `assign` 逻辑示意图。对硬件文档来说，这三种图的共同优势是：**可以像代码一样审阅**。

```json
{ "name": "tvalid", "wave": "0110...." }
```

上面这行 WaveJSON 的含义很直接：第 1 拍拉高，保持到第 3 拍，第 4 拍拉低。只要看一眼源文件，就知道波形的语义有没有被改错。

## 两个 Skill 怎么配合

| 对比项 | AsciiDraw | WaveDrom |
| --- | --- | --- |
| 适合图形 | 框图、状态机结构、模块连接、不规则形状 | 时序波形、寄存器位域、逻辑表达式图 |
| 源文件 | `.asciidraw` / `.dshdiagram.json` | 严格 JSON 格式的 WaveJSON |
| 主要能力 | 真实图形元素、箭头校验、多形状渲染 | 周期波形、节点与因果关系、位域与逻辑 |
| 输出 | SVG | SVG |

实际工作流很短：

1. 用自然语言描述图的用途和约束；
2. Skill 选择合适的图种，生成可编辑源文件；
3. 本地校验并渲染 SVG；
4. 插入 Markdown 或 Word 文档；
5. 以后改源文件，重新渲染即可。

这意味着图不再是一张“附件”，而是和代码一样，有来源、有版本、有检查方式的工程资产。

## 已经用在真实文档里

这套流程不是演示用的玩具。本站的 [FPGA 基础教程](/books/fpga-design-basics/index.html) 中，框图、状态机结构、FIFO 读时序、时钟与约束示意等都采用了这两个 Skill 的生成流程。

对读者来说，看到的是清晰的图；对作者来说，图的源文件保存在同一个工程里，下一次修改可以直接从结构上动手，而不是重新找源文件修改。

让 AI 画图，不应只是多了一双“会画图的手”，更应该是多了一套让人能继续维护的图源。这也是我把画图做成 Skill 的原因。

- AsciiDraw：让框图先成为结构化数据，再成为矢量图。
- WaveDrom：让时序图成为可验证、可渲染、可审阅的文本。
