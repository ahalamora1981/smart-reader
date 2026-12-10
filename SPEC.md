# Smart Reader — 产品与技术规格说明书 (SPEC.md)

| 项目 | 内容 |
|---|---|
| 产品名 | Smart Reader（工作名） |
| 版本 | v1.1-draft（一期）· 变更：新增 GLM 供应商、文档改名、URL 规范化细化 |
| 日期 | 2026-12-08 |
| 状态 | 待审阅 |
| 交付形态 | 本地纯前端 Web App（Vite + React + TS） |
| 设计基准 | `claude-DESIGN.md`（暖米色画布 / 珊瑚色强调 / 深色产品面 / 衬线展示字） |
| 模型供应商 | Mimo · Qwen · GLM（构建期由 `.env` 注入，设置中可增删自定义供应商） |
| 一期格式 | PDF、Markdown、纯文本（.txt/.md） |

---

## 目录

1. [决策记录（对齐你的回答）](#1-决策记录对齐你的回答)
2. [产品定义](#2-产品定义)
3. [成功指标与验收标准](#3-成功指标与验收标准)
4. [信息架构与页面结构](#4-信息架构与页面结构)
5. [设计系统](#5-设计系统)
6. [交互规格](#6-交互规格)
7. [上下文与提示词工程](#7-上下文与提示词工程)
8. [数据模型](#8-数据模型)
9. [技术架构](#9-技术架构)
10. [风险与对策](#10-风险与对策)
11. [里程碑](#11-里程碑)
12. [验收清单](#12-验收清单)
13. [一期不做（Non-goals）](#13-一期不做non-goals)
14. [后续版本](#14-后续版本)
15. [附录 A · 提示词全文](#附录-a--提示词全文)
16. [附录 B · 交互速查表](#附录-b--交互速查表)

---

## 1. 决策记录（对齐你的回答）

| 编号 | 议题 | 你的决定 | 本文档落地位置 |
|---|---|---|---|
| A1 | 触发方式 | A + B（改）+ C：拖选/双击都**只浮出小工具条**，不立即查询；预扫描术语带虚线下划线 | §6.1 |
| A2 | 答案容器 | 浮动卡片起步 → 追问/钉住转右侧面板 | §6.2 §6.3 |
| A3 | 键盘流 | 不需要；以鼠标为主（保留 Esc / ⌘E 等最小集） | §6.9 |
| A4 | 整段求助 | 需要 | §6.5 |
| B1 | 输出语言 | 跟随 App 语种（中/EN toggle）；中文模式下英文术语酌情保留原文 | §6.8 §7.3 |
| B2 | 卡片内容 | 全称/定义、此处含义、原文依据、要点、类比/机制（按需）、相关术语；**"其他领域义"仅在该词有极其明显的通用另义时出现** | §6.2.2 |
| B3 | 长度 | 短卡片 3–5 行（可展开详情） | §6.2.2 |
| B4 | 下钻 | 卡片/面板内的术语点击 → **在右侧 AI 面板开新对话线程** | §6.3.4 |
| C1 | 上下文 | 默认 = 句子+段落+标题+章节；追问可逐级升级 | §7.1 |
| C2 | 隐私 | 不作限制 | §13 |
| C3 | 不确定性 | 明确说出"语境不足，可能是 X 或 Y"，禁止编造 | §7.4 |
| C4 | 术语一致性 | 需要，同文档同词释义保持一致 | §7.5 |
| D1 | 正文留痕 | 极细（珊瑚色实线）下划线标记"已解释" | §6.4 |
| D2 | 词汇表 | 需要，可浏览/搜索/导出 Markdown | §6.7 |
| D3 | 缓存 | **文档内**缓存（删除文档即清理） | §7.6 |
| D4 | 阅读进度 | 记住页码、缩放、滚动位置、已查术语 | §8 |
| E1 | 文件入口 | 拖拽 / 选择本地文件 | §6.10 |
| E2 | 书架 | 需要 | §4.2 |
| E3 | PDF 阅读 | 连续上下滚动翻页；默认适宽但**不占满**（页宽上限 900px）；缩放/跳页/目录齐备 | §6.10 |
| E4 | 双栏 / 扫描版 | 接受跨栏选择不完美；扫描版不做 OCR，给出明确提示 | §6.10.5 |
| E5 | 视觉 | 无深色模式；PDF 叠加**轻微米色滤镜**且与整体配色协调 | §5.2 §6.10.3 |
| E6 | 文本渲染 | 纯文本/MD 用衬线阅读排版；MD 支持代码块、表格、公式（KaTeX） | §6.11 |
| F1 | 形态 | 纯前端本地 App（IndexedDB），Key 不进前端包（见 §9.3 说明） | §9.3 |
| F2 | 模型 | 默认 Mimo（mimo-v2.6-flash），下拉可切 Qwen（qwen4-35b-a3b）/ GLM（glm-4.7-flash），未来可增供应商 | §6.8.2 §9.3 |
| F5 | 文档命名 | 标题默认取 PDF metadata，**支持手动改名**（就地编辑，改名后不被 metadata 覆盖） | §4.2 §6.6 |
| F3 | 技术栈 | Vite + React + TS + Tailwind + pdf.js + Zustand | §9.1 |
| F4 | 设备 | 桌面 1920×1080 优先；移动端适配（非同等体验，但可用） | §6.12 |
| G1 | 范围 | 认可提案（见 §13 明确不做项） | §13 |
| G2 | 验收 | 质量与速度并重（见 §3 量化指标） | §3 |

---

## 2. 产品定义

### 2.1 问题陈述

阅读学术文献时，遇到生僻术语或英文缩写会被"卡住"。离开阅读器去浏览器查阅会：

1. **打断心流**——注意力被切换成本吃掉；
2. **慢**——开标签、搜、筛结果、回读，往往 1–2 分钟；
3. **不准**——同一个缩写在不同领域含义完全不同，脱离原文的通用检索无法判断此处究竟是哪一个；
4. **不可追问**——即便查到了一个解释，也很难继续下钻到"为什么这里成立"。

而**把原文上下文一起交给 LLM**，就能一秒钟定位"此处语境下的唯一含义"。这正是本产品的全部立论点。

### 2.2 核心设计原则（贯穿全文的判断依据）

| 原则 | 含义 | 具体体现 |
|---|---|---|
| **P1 零位移** | 解释出现在视口内、不引起正文重排、关闭后视线原点不动 | 卡片浮层；面板浮层不挤压正文；Esc 复位；滚动位置锁 |
| **P2 上下文取证** | 答案必须锚定原文句子，而非词典义 | 卡片固定含"依据"段并引用原文；提示词强制引用 |
| **P3 渐进变简单** | 读过一篇论文，这篇论文对你就不再难 | 已解释术语留细下划线 + hover 秒出释义（走缓存，零成本）+ 词汇表 |
| **P4 安静** | 默认状态下界面几乎不存在；辅助信息一律低对比、可关闭 | 极细下划线、无侧栏常驻、无工具栏堆叠、动效 ≤ 180ms |
| **P5 可升级不求全** | 默认最省最准的路径，需要时逐级下钻 | 上下文三级升级；卡片→面板→下钻新线程 |

### 2.3 目标用户与典型场景

**主用户**：科研/工程背景的中文母语读者，日常读英文论文（PDF），有明确的领域知识但跨领域时术语障碍大；桌面宽屏；不排斥键盘但习惯鼠标。

**叙事场景（验收时的自测脚本）**：

> 拖入一篇 CV 领域的英文论文 → 书架出现卡片 → 点开，自动回到上次位置 → 读到 Introduction 第三段，出现 "SPAD"、"TCSPC" → 鼠标划过，虚线下划线的词弹出半透明小片："single-photon avalanche diode" → 点一下，右侧浮出卡片：
> "**SPAD** · single-photon avalanche diode — 单光子雪崩二极管"
> 「在此处：本文用它指探测器像素单元，配合 TCSPC 做飞行时间测量。」
> 依据引用了原句。要点两条。底部一行输入框「追问…」。
> 用户输入"和 APD 有什么区别？" → 卡片展开为右侧面板，流式回答，正文同时仍在视野里。
> 答案里出现 "afterpulsing"，点它 → 面板换到新线程，面包屑 `SPAD › afterpulsing`。答完点返回 → 回到上一线程。
> Esc 关面板 → 视线回到刚才那行，继续读。SPAD 那处已有一条极细的珊瑚下划线。

### 2.4 产品定位一句话

> **一个不会让你离开原文的释义层**：选中即问、就地得到、追问下钻、读完即留下词汇。

---

## 3. 成功指标与验收标准

### 3.1 体验指标（工程需埋点，开发期显示在 Debug 面板）

| 指标 | 定义 | 目标 |
|---|---|---|
| T-select | 松开鼠标 → 工具条可见 | ≤ 100 ms |
| T-first-token | 点"释义" → 卡片出现第一个字 | **Mimo p50 ≤ 1.3 s**；Qwen（推理模型）p50 ≤ 2.6 s |
| T-card-done | 点"释义" → 卡片流式结束 | p50 ≤ 3.5 s |
| T-扫描 | 当前页进入视口 → 该页术语下划线出现 | ≤ 5 s（后台，不阻塞滚动） |
| T-page | 翻页/滚动上屏 | ≤ 200 ms（虚拟化生效） |
| T-cache-hit | 点已解释术语 → 卡片完整内容 | ≤ 80 ms（无网络请求） |
| 噪声率 | 预扫描标记中"其实我认识"的比例 | ≤ 20%（人工抽检一页 10 个标记） |
| 释义准确率 | 抽查 20 个术语，含义判断正确 | ≥ 18/20 |
| 零浏览器率 | 连续读 10 页，未打开外部浏览器 | 100% |

### 3.2 质量判据（人工验收）

- 释义必须**只讲此处含义**，不写成百科词条；
- 上下文不足以判断时，**必须显式列出候选含义**而不是硬给一个；
- 中文模式：解释为中文，术语/缩写/专有名词保留英文原文；
- 同文档内同一术语两次查询，**结论不得自相矛盾**；
- 卡片信息密度：短卡片默认 3–5 行可见，不滚动即可读完。

---

## 4. 信息架构与页面结构

### 4.1 路由

```
/                       书架 Library
/read/:docId            阅读器 Reader（PDF / MD / TXT 共用）
/settings               设置（也可作全屏 Modal，见 §4.4）
```

无登录、无服务端数据；数据全在本机浏览器。

### 4.2 书架 Library

**布局**（桌面）：顶部通栏 `top-nav` 64px（左侧 spike-mark + "Smart Reader" 词标，右侧语种 toggle、模型选择、设置）；下方内容区最大宽 1200px 居中。

- 标题区：衬线 `display-md`「你的文献」，副行 `body-sm` muted：「N 篇文档 · 共解释 M 个术语」。
- 主操作：`button-primary` 珊瑚色「打开文件」+ 拖拽区（整个内容区可放下文件 = drop zone，拖入时出现珊瑚色虚线描边 + 半透明遮罩 + 居中提示）。
- 文档网格：桌面 3 列 / 平板 2 列 / 移动 1 列，`gap 24px`。
- 空状态：见 §6.13。

**DocCard 结构**（`feature-card` 风格：`surface-card` 背景、`rounded.lg`、padding 24px）：

```
┌─────────────────────────────┐
│  [封面缩略图 3:4, 首屏渲染]   │  ← 顶部，圆角 8px，高 168px，object-fit cover top
│                             │
│  Attention Is All You Need   │  ← serif title-sm 2 行截断
│  PDF · 15 页                  │  ← caption muted
│  ───────────────  68%        │  ← 1px 进度条（canvas 轨道 + coral 已完成）
│  第 10 页   ·   12 个术语     │  ← caption
└─────────────────────────────┘
```

- hover：仅背景由 `surface-card` 变 `surface-cream-strong`（遵循设计系统"不额外加 hover 样式"的克制原则），并浮现右上角圆形 icon 按钮「移除」（`button-icon-circular` 28px）。
- 移除：点击后卡片就地变灰 → 出现「已移除 · 撤销」6 秒（Toast），超时执行删除（连同文件 Blob、缓存、术语、对话）。
- **改名**：hover 卡片标题时标题右侧浮出 14px 铅笔图标；**双击标题**就地进入编辑（标题原位变 `input`，Newsreader 同字号、下划 1px 珊瑚线、无边框，选区自动全选）；`Enter` 保存、`Esc` 取消、失焦保存、置空则回退原题。保存后写 `title` 与 `titleSource: 'user'`，此后不再被 PDF metadata 覆盖。阅读器 TopBar 的标题同样支持双击改名（同一入口，两处同步）。
- 排序：`lastOpenedAt` 倒序，固定；不做手动排序（一期）。
- 计数徽标：`badge-pill` 显示该文档术语数。

### 4.3 阅读器 Reader

**三区结构**：

```
┌───────────────────────────────────────────────────────────────────────┐
│ ← │ 论文标题（serif, truncate 320px）      P 12/34   − 100% +   ⧉目录  │ ✦扫描  ▤术语(12)  中|EN  Mimo⌄  ⚙ │ ← TopBar 56px
├───────────────────────────────────────────────────────────────────────┤
│                                                                       │
│                    ░░░░ 页面容器（surface-soft 更深的米色）░░░░          │
│                    ┌──────────────────────────┐                       │
│                    │                          │      ┌──────────────┐ │
│                    │     PDF 页（米色滤镜）      │      │  AI 面板      │ │
│                    │     selected: 珊瑚底 18%    │      │  (浮层 420px) │ │
│                    │                          │      │              │ │
│                    └──────────────────────────┘      └──────────────┘ │
│                          ↑ 页码浮标 / 页间 gap 24px                     │
│                                                                       │
├───────────────────────────────────────────────────────────────────────┤
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ ← 2px 阅读进度（coral）
└───────────────────────────────────────────────────────────────────────┘
```

- 正文列：页面居中，宽度 = `min(fitWidth, 900px)`，两侧留白随视口变化；1920×1080 下默认页面宽约 860px，左右各余 ~500px 供面板浮出而不遮正文。
- 左侧抽屉（点 ⧉ / ▤ 打开，280px，浮于正文之上、不挤压，带 1px hairline + 柔和阴影）：两个 tab：【目录】【术语】。
- 右侧 AI 面板：浮层，宽 420px（可拖拽 380–560），高 = 视口高 − 48px，右侧 24px 内边距，`rounded.xl`，**用 `--canvas` 底 + hairline + 柔阴影**（保持"阅读器是纸"的整体调性；深色仅用于代码块）。详见 §6.3。
- TopBar 元素优先级：移动端只保留 ← 标题 P x/y ⋯，其余收进 ⋯ 菜单。

### 4.4 设置 Settings

以**居中 Modal（宽 560px，`rounded.xl`，canvas 底）** 呈现，避免额外页面跳转打断阅读。分区（用 hairline 分隔）：

1. **语言**：界面与回答语言（中文 / English）——与 TopBar 的 中/EN 双向同步。
2. **模型**：Provider 下拉（**Mimo / Qwen / GLM** / 自定义…）+ 模型名只读展示 + 「自定义供应商」列表（可添加 name / baseURL / apiKey / model，存 localStorage）。当前选中的 provider 用珊瑚点标记。内置供应商来自 `.env`，只读（新增/修改请改 `.env` 后重启 dev server）；自定义供应商可在此增删。
3. **阅读**：PDF 米色滤镜（开/关）、默认缩放（适宽/适页/固定百分比）、行距（文本模式：紧凑/标准/宽松）。
4. **术语扫描**：自动扫描开关（默认开）、每页最多标记数（6/10/12/16，默认 10）。
5. **数据**：存储占用（MB）、导出全部词汇表、清空本机数据（二次确认）。
6. **关于**：版本、快捷键表、Debug 面板开关（显示 T-select / T-first-token 等指标）。

---

## 5. 设计系统

把 `claude-DESIGN.md` 的 token 落到阅读器语境。所有颜色/字号/间距/圆角**只允许通过 CSS 变量引用**，禁止内联 hex（沿用设计文档"用 token refs everywhere"的规则）。

### 5.1 颜色（`src/design/tokens.css`）

```css
:root {
  /* 品牌 */
  --primary: #cc785c;            /* 珊瑚，仅用于主 CTA / 选中态 / 留痕下划线 / 进度 */
  --primary-active: #a9583e;
  --primary-disabled: #e6dfd8;
  --primary-wash: rgba(204,120,92,0.10);   /* 选区底色、卡片头部淡底 */
  --primary-wash-strong: rgba(204,120,92,0.18);

  /* 文字 */
  --ink: #141413;
  --body: #3d3d3a;
  --body-strong: #252523;
  --muted: #6c6a64;
  --muted-soft: #8e8b82;
  --on-primary: #ffffff;
  --on-dark: #faf9f5;
  --on-dark-soft: #a09d96;

  /* 表面 */
  --canvas: #faf9f5;             /* 页面地板 */
  --surface-soft: #f5f0e8;       /* 阅读区背景（页面外侧） */
  --surface-card: #efe9de;       /* 书架卡片 */
  --surface-cream-strong: #e8e0d2;
  --surface-dark: #181715;       /* 代码块、终端、面板内代码 */
  --surface-dark-elevated: #252320;
  --surface-dark-soft: #1f1e1b;

  /* 线与纸 */
  --hairline: #e6dfd8;
  --hairline-soft: #ebe6df;
  --hairline-strong: #d8d0c3;    /* 预扫描虚线的对比基准 */
  --paper: #fdfbf5;              /* PDF 页底色（米色滤镜目标） */

  /* 语义 */
  --success: #5db872;
  --warning: #d4a017;
  --error: #c64545;
  --accent-teal: #5db8a6;

  /* 阴影（克制：设计系统只允许极低 alpha） */
  --shadow-sheet: 0 8px 32px rgba(20,20,19,0.10), 0 2px 8px rgba(20,20,19,0.06);
  --shadow-card:  0 4px 20px rgba(20,20,19,0.08), 0 1px 3px rgba(20,20,19,0.06);
  --shadow-page:  0 2px 10px rgba(20,20,19,0.07);
  --shadow-toolbar: 0 2px 12px rgba(20,20,19,0.14);

  /* 术语标记 */
  --term-scan: rgba(108,106,100,0.55);       /* 预扫描候选：灰虚线 */
  --term-known: rgba(204,120,92,0.65);       /* 已解释：珊瑚细实线 */
}
```

### 5.2 PDF "纸感"滤镜

目标：白纸 → 米色纸，且与 `--canvas` 协调，不破坏图表配色。

```css
.pdf-page-wrapper { background: var(--paper); }      /* #fdfbf5 */
.pdf-page-wrapper canvas { mix-blend-mode: multiply; display: block; }
```

`multiply` 让纯白 → `--paper`，黑色文字不变，图表颜色轻微暖化（这正是想要的效果，且比 CSS `filter: sepia()` 更可控）。设置中可关闭（关闭即 `mix-blend-mode: normal` + 白底）。

页面容器：`rounded.md(8px)`、`box-shadow: var(--shadow-page)`、页间 gap 24px、页内边距 0（PDF 自带白边）。

### 5.3 字体

| 用途 | 字体（npm `@fontsource/*` 自托管，避免 CDN 不可达） | 字号 / 字重 / 行高 |
|---|---|---|
| 展示标题（书架标题、卡片术语名、面板标题） | **Newsreader** 400（Copernicus/Tiempos 的开源近似） | 36/28/22px，-0.5 ~ -0.3px 字距 |
| 阅读正文（MD/TXT） | **Source Serif 4** 400 | 19px / 1.75 / 字距 0.01em，measure ≤ 68ch |
| UI 正文与标签 | **Inter** 400/500 | 16 / 14 / 13 / 12px |
| 代码与公式 | **JetBrains Mono** 400 | 13.5px / 1.6 |
| KaTeX | `katex` 自带字体 | 继承正文 |

**规则**：衬线只用于"内容性标题与阅读文本"；所有按钮、菜单、徽标、输入框一律 Inter。禁用衬线粗体（weight 只到 500）。中文回退栈：`Source Serif 4, "Noto Serif SC", "Songti SC", serif`（阅读），`Inter, "PingFang SC", "Microsoft YaHei", sans-serif`（UI）。

### 5.4 间距 / 圆角 / 层级 / 动效

- 间距基数 4px；token：4/8/12/16/24/32/48。卡片内 padding 24px，面板内 padding 20px，TopBar 水平 padding 20px。
- 圆角：8px（按钮/输入/工具条）、10px（内嵌卡片）、12px（书架卡、面板）、16px（Modal、AI 面板）、pill（徽标）。
- 层级：正文 < 术语 hover 片（z 30）< 选区工具条（40）< 释义卡片（50）< 抽屉（60）< AI 面板（70）< Modal（80）< Toast（90）。
- 动效（全部 ≤ 180ms，`cubic-bezier(0.2,0.8,0.2,1)`）：
  - 卡片出现：opacity 0→1 + translateY(4px)→0 + scale(0.98)→1，140ms；
  - 面板出现：translateX(12px)→0 + opacity，180ms；**不缩放、不弹跳**；
  - 下划线出现：`background-size` 0→100% 横向生长，120ms（逐词轻微错峰，最多 240ms）；
  - 流式文字：不做打字机光标，仅末尾一个 2px 珊瑚竖条 600ms 呼吸；
  - `prefers-reduced-motion: reduce` 时全部退化为瞬时。

### 5.5 组件清单（一期必须实现）

`Button`（primary/secondary/ghost，size sm/md）· `IconButton`（circular，28/32/36）· `Segmented`（中|EN、缩放预设）· `Dropdown`（模型、缩放）· `Pill`（badge-pill / badge-coral）· `Tooltip`（延迟 400ms）· `Popover`（跳页）· `Modal` · `Sheet`（移动端 bottom sheet，带拖拽把手）· `Input` / `Textarea`（auto-grow）· `Skeleton` · `Spinner` · `ProgressBar`（1px / 2px 两档）· `Toast` · `Divider` · `EmptyState` · `Breadcrumb` · `ContextChip`

---

## 6. 交互规格

### 6.1 触发：选区工具条（A + B + C）

#### 6.1.1 触发源与统一模型

三种入口最终都汇聚到**一个"查询意图对象"**：

```ts
interface LookupIntent {
  docId: string;
  term: string;            // 规范化后的术语（见 6.1.4）
  rawSelection: string;    // 原始选中文本
  pageNo: number;          // PDF 页码 / 文本模式为 null
  sentence: string;        // 所属句子（用于上下文与"依据"）
  paragraph: string;       // 所属段落（截断 1200 字）
  rect: { x: number; y: number; w: number; h: number };  // 视口包围盒，用于定位
  origin: 'select' | 'dbclick' | 'scan' | 'drilldown';
}
```

| 入口 | 行为 |
|---|---|
| **拖选（A）** | `mouseup` 后 **150 ms** 去抖（等 `selectionchange` 稳定）→ 选区可读且长度 ≥ 1 → 在选区上方浮出工具条 |
| **双击/三击（B'）** | 与拖选**完全相同**：只浮出工具条，**不自动查询**。额外做"词边界修正"：剥除首尾标点、合并断行连字符、去掉末尾 `'s` 与括注 |
| **预扫描标记（C）** | 鼠标划过候选术语 → 显示极简一行释义小片（不点击不查询）；点击 → 直接进卡片（`origin:'scan'`） |
| **快捷键** | `⌘/Ctrl + E` = 对当前选区执行"释义"；`Escape` = 撤销当前一切浮层 |

**工具条内容**（canvas 底，`rounded.md`，`shadow-toolbar`，padding 4px，高 36px）：

```
[ ✦ 释义 ]  [ 解析这段 ]  [ ⎘ ]
```

- 当选区长度 > 40 字符 **或** 跨句（含 2 个以上句末标点）→ 主按钮文案变为「解析这段难点」，`⌘E` 同样走段落流程（§6.5）。
- `⎘` = 复制选中文本（静默，不弹 Toast）。
- 工具条定位：选区包围盒顶端上方 8px 居中；若上方空间 < 44px 则落到选区下方 8px；水平方向 clamp 到视口内 12px。
- 消失条件任一条：选区被清空 / 点击工具条外 / 滚动 / 按 Esc / 执行动作后（执行后立刻隐藏，避免视觉残留）。
- `pointer-events` 处理：工具条必须在 `mousedown` 上 `preventDefault`，避免点击时选区被浏览器清空（经典陷阱，必须处理）；意图在工具条出现瞬间已快照到 store。

#### 6.1.2 预扫描（C）

- **触发**：文档打开后，对"进入视口且稳定 600ms"的页发起扫描；队列串行（并发 1），当前页优先，下一页预取。
- **范围**：每页 1 次调用，仅送该页纯文本（PDF 文本层拼接）+ 文档标题 + 语种。
- **产出**：`{term, gloss, confidence}[]`，写入 `scans` 缓存（键 = `${docId}:${pageNo}:${locale}:${providerId}`）。
- **上限**：每页最多 `scanMax`（默认 10）；`confidence < 0.6` 丢弃；长度 > 40 字符丢弃；单字母/纯数字丢弃；已在词汇表中的术语优先标记（直接用缓存释义做 hover）。
- **视觉**：
  - 候选：`text-decoration: underline dashed 1px; text-decoration-color: var(--term-scan); text-underline-offset: 3px;`
  - 已解释：`text-decoration: underline solid 1.5px; text-decoration-color: var(--term-known);`
  - 不用背景色（避免破坏 PDF 观感），**不用高亮块**。
  - 标记**不阻断**原生选择与双击（仅视觉包装，用 `mouseover` 事件委托识别）。
- **关闭**：TopBar 的 ✦ 按钮切换（持久化）。关闭后标记立即移除，hover 片失效。
- **失败**：静默（不弹错误）；Debug 面板记录 warn。**扫描失败永不影响阅读。**

#### 6.1.3 hover 释义小片（`gloss-tip`）

- 停留 **220 ms** 后出现（避免扫过就弹）；离开标记区 120 ms 后消失；进入小片本身则保持。
- 内容：`term`（Inter 500, 12px, ink）+ 一行 gloss（Inter 400, 12.5px, body），最宽 320px，最多 2 行；末尾一个极小的 ↗ 提示可点击查看完整卡片。
- 位置：光标上方 12px 居中，clamp 视口；背景 `--canvas`，1px `--hairline`，`rounded.sm`，`shadow-card`，padding 6px 10px。
- 若该术语已有缓存解释：gloss 直接取缓存首句（不发起请求）。

#### 6.1.4 术语规范化（`normalizeTerm`）

顺序执行：去首尾空白与标点（`,.;:!?"'()[]{}/—–`）→ 合并换行连字符（`coher-\nent` → `coherent`）→ 折叠内部空白 → 保留原始大小写用于展示，生成 `key = term.toLowerCase()` 用于匹配/缓存 → 去除所有格 `'s` → 若结果为空或纯符号则忽略本次意图。全大写 2–12 位视为缩写，额外保留原始形态作为 `displayTerm`。

#### 6.1.5 文本层映射（PDF）

pdf.js 渲染出的文本层由大量 `<span>` 组成，单词可能跨 span。实现 `highlightTerms(containerEl, terms)`：

1. 遍历文本层所有文本节点，建立 `(node, startOffset, endOffset)` 全局字符偏移表；
2. 拼接规范化字符串（折叠空白、去连字符）；
3. 用 `RegExp`（词边界、忽略大小写、转义特殊字符）找出所有匹配；
4. 把匹配区间切回多个 `Range`，用「拆分文本节点 + 包裹 `<span class="term-mark">`」的方式落地；
5. 记录 `Map<normalizedTerm, HTMLElement[]>` 供 hover 委托与"在文中定位"。

> 该模块必须容错：任何异常 → 记录 warn、该页放弃标记（不抛错、不白屏）。

### 6.2 释义卡片（Layer 1：`explain-card`）

#### 6.2.1 定位与尺寸

- 宽 **360px**（内容长时 400px），`max-height: 62vh`，内部滚动。
- 锚点：`origin:'select'|'dbclick'` → 选区右侧 16px 起，垂直与选区顶端对齐（clamp）；`origin:'scan'` → 鼠标点右侧 16px。
- 右侧空间不足 → 翻到左侧；再不足 → 居中悬浮于视口右上（保持不遮选区）。
- 无 backdrop（不遮挡、不抢焦点于正文）。焦点给到卡片头部（可 Tab），**不锁滚动**。
- 关闭：`Esc` / 点卡片外 / 右上 ✕。关闭后焦点回到正文原处，滚动位置不变（P1）。

#### 6.2.2 内容结构（严格按此顺序，缺项自动省略）

```
┌──────────────────────────────────────────────┐
│  SPAD                                    ⤢ ✕ │  ← ⤢=转到侧栏；✕=关闭
│  single-photon avalanche diode     [已解释] │  ← 全称/原文，caption muted；badge 若命中词汇表
├──────────────────────────────────────────────┤
│  在此处                                        │  ← caption-uppercase, 1.5px 字距, muted-soft
│  单光子雪崩二极管，本文用它指单光子探测器像素     │  ← body-md ink，1–2 句
│                                              │
│  ┌ 依据 ───────────────────────────────────┐  │  ← 左侧 2px coral 竖线 + surface-soft 底
│  │ “...由 SPAD 阵列采集光子飞行时间...”      │  │  ← 原文引用，400 字重 + 引号
│  │ 因为下文与 TCSPC 联用，这里只能是探测器…    │  │  ← 半句解释，body-sm muted
│  └────────────────────────────────────────┘  │
│                                              │
│  · 工作于盖革模式，单光子即可触发雪崩           │  ← 2–3 条要点，body-sm，行高 1.55
│  · 与 CMOS 工艺兼容，可做大面阵                  │
│                                              │
│  ▸ 更多（机制 / 类比 / 其他常见含义）           │  ← 折叠，默认收起；有内容才出现
├──────────────────────────────────────────────┤
│  追问…（如：和 APD 有什么区别？）        [↑]  │  ← 单行输入，聚焦后卡片长高 8px
└──────────────────────────────────────────────┘
```

**字段与规则**：

| 字段 | 数据源 | 显示条件 |
|---|---|---|
| 术语名 + 全称 | `##TERM##` | 恒显。全称为空则不显示第二行 |
| 在此处 | `##HERE##` | 恒显；若返回 `##UNSURE##` 则替换为不确定性陈述 + 候选 chip |
| 依据 | `##WHY##`（必须含原文引用） | 恒显。若模型未引用原文 → UI 显示「未能在原文中定位直接依据」并用 `--warning` 小字提示（质检信号） |
| 要点 | `##POINT##` × n | 0–3 条，超过 3 条折叠 |
| 更多 | `##MECH##` / `##ANALOGY##` / `##ALT##` | 三者任一存在才出现折叠区；`##ALT##` **仅当该词有非常不同且广为人知的通用含义时**才允许模型输出 |
| 相关术语 | `##REL##` | pill 形式排在卡片底部（最多 4 个），点击 = 下钻（开新线程 §6.3.4） |
| 追问输入 | 本地 | 恒在底部 |

**行为**：

- 输入并按 Enter → 卡片**升级**为右侧面板：卡片内容作为该线程的"锚点消息"（保留结构化呈现），用户这句话作为第一条 user 消息立即发送。卡片关闭，术语留痕。动画：卡片 opacity→0 120ms，面板滑入 180ms（不并行弹跳）。
- 点 `⤢` → 同上但不发送消息。
- 命中缓存：卡片**立即**以完整内容呈现（无流式、无 skeleton），头部右侧小字 `缓存 · 12:03` + 「重新解释」ghost 按钮。
- 流式期间：`在此处` 之前显示 skeleton（3 行，`--hairline-soft` 呼吸），已到达段落即时上屏；未到达段落不占位（避免跳动）。
- 复制：卡片头部 hover 出现 `⎘`（复制为 Markdown，含依据）。

### 6.3 右侧 AI 面板（Layer 2：`ai-panel`）

#### 6.3.1 形态

- 桌面：右侧浮层，宽 420px（拖拽 380–560，持久化），`top: 76px; bottom: 24px; right: 24px`，`rounded.xl`，背景 `--canvas`，1px `--hairline`，`shadow-sheet`。
- **不挤压正文**（P1）。面板出现时正文不动；仅在视口 > 1680px 时允许「固定」（面板头部图钉）——固定也只表现为正文右内边距增加；否则图钉禁用并 tooltip 说明。
- 移动端：底部 Sheet，高 78vh，`rounded-t-xl`，拖拽把手，遮罩 `rgba(20,20,19,0.18)`。
- 关闭：`Esc`（仅最上层浮层生效）、✕。**点正文空白处不关闭**（避免误触丢失对话）。关闭后保留线程状态，再打开同术语恢复。

#### 6.3.2 结构

```
┌────────────────────────────────────────────────┐
│ ← [面包屑: SPAD › afterpulsing]      ⎘ ⧉ ✕    │  ← 面板头 44px，底部 hairline
│   PDF · 第 12 页   ·   本段 ▾    ·    术语表 ✓   │  ← 上下文行，caption，可交互
├────────────────────────────────────────────────┤
│                                                │
│  [锚点卡片：术语 + 全称 + 在此处 + 依据]         │  ← 结构化，非聊天气泡
│                                                │
│              你为什么这么说？        ← user    │  ← user 消息：右对齐，surface-card 底，rounded.lg
│  ┌──────────────────────────────────────────┐  │
│  │ assistant 答（Markdown + KaTeX 渲染）      │  │  ← 左对齐，无气泡，仅正文（最安静的形态）
│  │                                          │  │
│  │ [ SPAD ] [ TCSPC ] [ jitter ]            │  │  ← 答案中识别出的术语 → 可点 pill
│  └──────────────────────────────────────────┘  │
│                                                │
├────────────────────────────────────────────────┤
│ 更通俗 · 举个例 · 与前文关系 · 数学细节           │  ← Quick asks chips，仅在首轮后显示
│ ┌────────────────────────────────────┐  ┌───┐  │
│ │ 追问…                               │  │ ↑ │  │
│ └────────────────────────────────────┘  └───┘  │
└────────────────────────────────────────────────┘
```

- **锚点卡片**：与 §6.2.2 同构但更紧凑（无追问框、依据默认收起 1 行截断可展开），背景 `--surface-soft`，`rounded.lg`，padding 16px。滚动时吸顶（sticky，top 0，带 canvas 渐变遮罩）。
- **assistant 消息不画气泡**（阅读型 UI 的正确选择），仅正文 + 段间距 12px；代码块用 `surface-dark`；表格 `rounded.md` + hairline；公式 KaTeX。
- **user 消息**右对齐、`surface-card` 底、最大宽 78%。
- **流式**：末尾 2px 珊瑚呼吸竖条；停止按钮（□）替换发送按钮；`Esc` 先停流（第二次 Esc 才关面板）。
- **错误**：消息内联错误块（`--error` 左边线 + 一句话 + 「重试」/「换模型重试」）。
- **消息操作**：hover 显示 `⎘ 复制`、`↻ 重试`（仅最后一条）。分支留到后续版本。

#### 6.3.3 会话组织

- **一线程 = 一个（文档 × 术语）**。同一术语再次追问 → 追加到同一线程末尾。
- 面板头部 `⧉` 打开**线程列表**下拉：按 `updatedAt` 倒序，最多 20 条，显示 `术语 · 第 N 页 · 3 轮`；点击切换。列表底部「清空本篇对话」（二次确认）。
- 线程持久化（IndexedDB），关浏览器重开仍在。
- 点击正文中已有线程的术语标记 → 直接打开该线程（不新建、不重复请求）。

#### 6.3.4 下钻（B4）

- 触发：点击面板答案/卡片中的术语 pill，或按住 `Alt` 点正文里未标记的任意文字（高级路径，一期可选）。
- 行为：**新开线程**，`parentId` 指向当前线程，上下文沿用当前文档 + 当前页 + 该 pill 所在答案的**所在句子**（把"答案里的语境"也送出，这是保证下钻准确的关键）。
- 面包屑 `SPAD › afterpulsing`（最多 3 层，超出折叠为 `›…›`）。`←` 返回父线程（保留父线程滚动位置）。
- 新线程无锚点卡片，改一行"上下文引用"：`来自「SPAD 与 APD 的区别」的解释 · 第 12 页`。

#### 6.3.5 上下文升级（C1）

- 上下文行显示当前级别 chip：`本段` / `本页+摘要` / `±3 页+摘要+术语表`，点击 → 下拉选择，切换后**下一条消息**生效（不重发历史）。
- 升级时弹一次轻提示（`--surface-card` 小条，3 秒自动消失）：「已扩大上下文，回答会更准，但稍慢」。
- 提示词侧按级别裁剪（§7.1）；Debug 面板显示实际送入字符数。

### 6.4 术语留痕

- 每次成功解释后 → 写入 `terms`（`docId + key` 唯一，重复则 `explainCount++`、更新 `updatedAt`）→ 正文标记升级为"已解释"样式（若标记不存在则立即创建）。
- hover 已解释术语 → gloss 直接取缓存（**不发请求**）。
- 点击已解释术语 → 打开卡片，立即显示缓存内容 + 「重新解释」。

### 6.5 段落求助（A4）

- 入口：选中 > 40 字符或跨句 → 工具条「解析这段难点」。
- 送出上下文：选中段落（≤ 1500 字）+ 文档标题 + 前后各一段（随上下文级别）+ 语种。
- 呈现：**直接在右侧面板**开启线程（标题 = 该段前 6 个词 + "…"），内容为：
  1. `##OVERVIEW##`：一段"这段在讲什么"（2–3 句，建立理解框架）；
  2. `##ITEM##` 列表：5–8 个难点术语，每条 `term | 一行 gloss`，以可点 pill 呈现；
  3. 底部 Quick asks：「逐句讲」「这段的论证结构」「还有哪些前置概念」。
- 点击任一 pill → 在该线程内**就地展开**（追加一条"术语卡"消息），**不新开线程**（与 §6.3.4 区别：段落解析的 pill 属于同一话题的下钻）。规则：深度 ≤ 1 就地展开；> 1 新开线程。
- 选中文本写入 `passages` 记录（一期仅存不展示）。

### 6.6 阅读器控件细节

- **跳页**：TopBar `P 12 / 34` 点击 → Popover（宽 200px）：数字输入（自动聚焦）+「跳转」+ 最近 3 个访问页 chip。回车即跳，越界 clamp。
- **缩放**：`−  100%  +`。点百分比 → Dropdown：`适宽` / `适页` / `50% / 75% / 100% / 125% / 150% / 200%`。`⌘/Ctrl + =`、`⌘/Ctrl + -`、`⌘/Ctrl + 0`（适宽）。缩放变化保持视口中心锚定（不让读者"丢失位置"）。
- **目录**：左抽屉【目录】tab。读 `pdf.getOutline()`；无 outline → 空状态「这份 PDF 没有书签」+「可以按页码跳转」。条目按层级缩进 12px/层，当前页对应条目以珊瑚竖线 + ink 文字高亮。
- **术语**：左抽屉【术语】tab，见 §6.7。
- **进度**：底部 2px 条 = `scrollTop / (scrollHeight - clientHeight)`，`--primary`，无过渡（跟手）。
- **页码浮标**：滚动时在页面右侧 12px 处浮出当前页号（`caption`，muted，1.2 秒后淡出）。这是唯一"随滚动出现"的元素。
- **滚动容器**：`scroll-behavior: auto`（不用 smooth，避免与点击定位冲突）；`overscroll-behavior: contain`。

### 6.7 词汇表（D2）

- 位置：左抽屉【术语】tab（桌面）；移动端全屏 Sheet。
- 结构：搜索框（本地过滤 term / 全称 / 释义）→ 按页码升序分组的术语行：

```
第 3 页
  SPAD    single-photon avalanche diode      单光子雪崩二极管…   2 次  ›
  TCSPC   time-correlated single photon …    时间相关单光子计数…  1 次  ›
第 12 页
  ...
```

- 单行：`term`（Inter 500, ink）+ 全称（caption muted，截断）+ 释义首句（body-sm，截断 1 行）+ 次数 badge + `›`。
- 点击 → Popover 显示完整释义 + 「在文中定位」（滚动到该页 + 珊瑚底闪一下 300ms）+ 「打开对话」。
- 底部固定操作条：「导出 Markdown」→ 生成：

```md
# 术语表 · Attention Is All You Need
> 导出时间 2026-12-08 · 共 12 个术语

## 第 3 页
### SPAD
**single-photon avalanche diode**
单光子雪崩二极管...
> 依据：“……”
```

- 空状态：衬线「还没有查过任何词」+ `body-sm`「选中文字即可开始」。

### 6.8 语种与模型

#### 6.8.1 语种 toggle（B1）

- 位置：TopBar 右侧 `Segmented`：`中 | EN`，宽 76px，高 28px，`--surface-card` 轨道，选中项 `--canvas` 底 + ink 文字（沿用设计系统 `category-tab-active` 的逻辑）。
- 作用：① UI 文案全部切换；② LLM 回答语言切换；③ 缓存键包含 locale（中英各存一份）；④ 预扫描重新扫描（标记不变，gloss 换语言）。
- 中文模式硬约束：**术语、缩写、专有名词、方法名保留英文原文**，其余用中文（附录 A）。
- 切换即时生效，不重载文档、不丢滚动位置。已缓存解释若无对应语言版本 → 卡片显示「此术语暂无中文释义，点此生成」，而**不自动发起请求**（避免切语言爆量请求）。

#### 6.8.2 模型选择（F2）

- TopBar `Dropdown`：显示当前 provider 名 + 状态点（`--success` 已连通 / `--muted-soft` 未知 / `--error` 上次失败）。
- 菜单：按 provider 分组，条目 = 模型名 + 供应商名（caption）。当前项珊瑚点。底部「管理模型…」→ 设置 §4.4-2。
- 切换模型：立即生效于**下一次**请求；不影响已缓存内容（缓存键含 `providerId`，命中旧缓存时标注「由 Mimo 生成」）。
- provider 列表来源：构建期从 `.env` 注入（**Mimo / Qwen / GLM**，按 `PROVIDER_n` 序号排序）；用户自定义 provider 存 localStorage，与内置合并（内置在前）。
- 内置供应商的连通性检测：首次进入阅读器时对当前 provider 发一次 `max_tokens: 1` 的探测请求（仅在 Debug 开启时显示耗时），失败则状态点变 `--error` 并在下拉项上标注。

### 6.9 快捷键最小集（A3：鼠标为主）

| 快捷键 | 行为 |
|---|---|
| `⌘/Ctrl + E` | 对当前选区执行释义 / 段落解析 |
| `Esc` | 依次：停止流式 → 关卡片 → 关面板 → 关抽屉/Modal |
| `⌘/Ctrl + F` | 浏览器默认查找（不拦截） |
| `⌘/Ctrl + = / - / 0` | 缩放 + / - / 适宽 |
| `PageUp / PageDown / Space` | 滚动（浏览器原生，不拦截） |
| `↑` / `Enter`（输入框内） | 发送追问 |
| `Shift + Enter` | 输入框内换行 |

不实现 vim 风格导航、不实现命令面板（P4 安静原则）。

### 6.10 文件导入与 PDF 阅读（E1/E3/E4）

#### 6.10.1 导入

- 拖拽（整页 drop zone）或点击「打开文件」→ `<input type="file" multiple accept=".pdf,.md,.txt,.markdown">`。
- 单文件上限 **80 MB**（超出：Toast 错误「文件过大，暂支持 80 MB 以内」）。多选逐个入队。
- 处理流水：
  1. `File` → `ArrayBuffer` → 存 IndexedDB `files`；
  2. PDF：`pdfjsLib.getDocument` → 取 `numPages`、`getMetadata()` → 渲染第 1 页缩略图（宽 480px，JPEG 0.8）存 `covers`；
  3. 文本：读为 UTF-8（BOM 处理）；解码失败则 `TextDecoder('gb18030')` 回退；
  4. 写入 `docs` → 书架卡片插入动画（120ms 淡入）。
- 单文件导入后**自动打开**；多文件时停在书架并高亮新卡片（避免连续打断）。
- 重复导入：以 `name + size + lastModified` 判重 → 已有则直接打开旧记录（Toast：「已存在，已为你打开」）。
- 失败：Toast 错误 + 书架不产生记录。

#### 6.10.2 阅读模式

- **连续滚动**（E3）：所有页竖向堆叠，页间 24px，第 1 页上边距 32px。
- **虚拟化**：只保留视口 ±1 页的 canvas（`IntersectionObserver` + 优先级渲染），canvas 按 `devicePixelRatio`（上限 2）渲染；离开范围的页释放 canvas 但保留占位高度（避免滚动条跳动）。
- **默认缩放**：`适宽`，页面宽度上限 **900px**（1920 宽屏上不铺满，两侧留出阅读边距与面板空间）。`fitWidth = clamp(容器可用宽 - 96, 480, 900)`。
- **文本层**：每页叠加 pdf.js TextLayer，正确设置 `--scale-factor`，保证选择坐标准确。

#### 6.10.3 纸感与容器

- 阅读区背景 `--surface-soft`；页面 `--paper` + `multiply` 滤镜（§5.2）。
- 页面 `rounded.md`、`shadow-page`。
- 选中样式：`::selection { background: var(--primary-wash-strong); color: inherit; }`（必须覆盖 PDF 文本层，浏览器默认蓝色会立刻毁掉整体调性）。

#### 6.10.4 上下文抽取

- `getSentenceAt(term, pageText)`：以 `.!?。！？\n` 切句，找到包含 term 的句子；过长（> 400 字）以 term 为中心截 ±200 字。
- `getParagraphAt(...)`：PDF 文本层无可靠段落 → 用"连续 3 句窗口"近似（并在 Debug 中注明）。
- 章节标题：从 outline 找"包含该页的最近一节标题"；无 outline → 启发式（该页最大字号文本行）→ 再失败则不提供。

#### 6.10.5 扫描版 PDF（E4）

- 检测：`getTextContent()` 文本总长 < 50 字符且页数 > 0 → 视为扫描版。
- 处理：**仍可阅读**，但：① 扫描按钮置灰 + tooltip「扫描版 PDF 无文本层，暂不支持查词」；② 工具条「释义」禁用并显示「此页无文本层」；③ 首次打开时正文顶部一条 `--surface-card` 提示条（可关闭，只出现一次）。
- 双栏跨栏选择：**不修正**，按浏览器原生行为；已知限制写入设置-关于。

### 6.11 文本模式（MD / TXT，E6）

- 布局：单列，正文宽 **min(720px, 可用宽 - 96)** 居中；阅读区背景 `--canvas`（比 PDF 模式更"纸"）。
- 排版：`Source Serif 4` 19px / 1.75 / 68ch；段间距 1.1em；`h1–h4` 用 Newsreader 400 依次 32/26/21/18px；`blockquote` 左侧 2px `--hairline`；`hr` 1px `--hairline-soft` 且上下 40px。
- 行内代码 / 代码块：JetBrains Mono；代码块 `--surface-dark` 底 + `rounded.lg` + padding 20px + 顶栏（语言标签 + 复制按钮，`--on-dark-soft`）+ Shiki 语法高亮（低饱和）。
- 表格：`rounded.md` + `--hairline` 分隔线 + 表头 `--surface-soft`；横向可滚。
- 公式：`remark-math` + `rehype-katex` + `katex/dist/katex.min.css`（行内 `$...$`，块级 `$$...$$`）。
- 术语标记：渲染后用 `TreeWalker` 遍历文本节点（跳过 `code/pre/katex/script`），正则包裹 `<span class="term-mark">`，与 §6.1.5 共用 `highlightTermsInDom`。
- 文本模式"页码"用**滚动百分比**替代（TopBar 显示 `38%`）；术语记录 `offset`；跳页控件替换为「按章节跳转」（由 `h1–h2` 生成目录）。
- TXT：不解析 Markdown，仅按双换行分段 + 保留缩进；同样支持查词。

### 6.12 响应式（F4）

| 断点 | 变化 |
|---|---|
| ≥ 1600px | 页面宽 900px 上限；面板浮层 420px 与正文互不干扰；允许面板「固定」 |
| 1280–1600px | 页面宽 `fitWidth`；面板浮层可能覆盖页面右缘（可接受，正文不重排） |
| 1024–1280px | TopBar 收起「目录/术语」为纯图标；面板默认宽 400px |
| 768–1024px | 书架 2 列；TopBar 只保留 ← 标题 页码 ⋯；面板 = 右侧 88% 宽浮层 |
| < 768px | 书架 1 列；TopBar 单行紧凑；面板/抽屉/卡片 = 底部 Sheet；工具条按钮 44px 高；页面左右 8px；语种/模型/扫描/缩放全部进 ⋯ 菜单；卡片为 full-width sheet（高 70vh） |

移动端不追求同等效率，但**保证可用**：能打开、能读、能查词、能追问、能看词汇表。

### 6.13 状态设计（空 / 载入 / 错误 / 边界）

| 场景 | 呈现 |
|---|---|
| 书架空 | 居中：spike-mark（`--hairline-strong`，48px）→ 衬线 `display-sm`「把文献放进来」→ `body-sm` muted「支持 PDF、Markdown、纯文本 · 文件只存在你的浏览器里」→ `button-primary`「打开文件」+ 一行 caption「也可以直接拖到窗口任意位置」 |
| 导入中 | 书架顶部 1px 珊瑚进度线 + 卡片骨架（`--surface-card` 呼吸） |
| 打开 PDF 中 | 页面区域显示 3 个堆叠页面骨架，首次渲染完成按页淡入 |
| LLM 慢（> 3s） | skeleton 下出现 caption「仍在思考…」+「换个模型试试」link（点击展开 provider 菜单） |
| 请求失败 | 内联错误块：`--error` 1px 左边线 + 「网络或模型返回异常」+「重试」/「换模型」 |
| 模型未配置 Key | 「未检测到 API Key」+「打开设置」 |
| 依据缺失 | 「未能在原文中定位直接依据，以下是该词的通用含义」+ `--warning` 色 caption |
| 选中内容不是术语 | 模型返回 `##NOTERM##` → 极简卡片（一句释义），保持优雅 |
| 离线 | TopBar 状态点变灰 + 提示条「已离线：仅可阅读与查看已缓存的释义」 |
| 存储超限 | Toast 错误 + 引导「设置 · 数据」清理 |

---

## 7. 上下文与提示词工程

### 7.1 上下文分级（C1）

| 级别 | 名称 | 内容 | 估算字符 |
|---|---|---|---|
| L1 | 本段（默认） | term + 所在句 + 所在段落（≤1200）+ 文档标题 + 章节标题 + 文档语言 | ~1.5k |
| L2 | 本页+摘要（追问默认） | L1 + 当前页全文（≤4000）+ 首页/摘要（≤1500）+ 术语表（term: gloss，≤800） | ~7k |
| L3 | ±3页+摘要+术语表 | L2 把页文本换成 `pageNo±3` 拼接（≤10000）+ 完整术语表 | ~13k |

- 默认：卡片 = L1；面板追问 = **L2**（追问多在问"为什么/区别"，更需要上下文；chip 上标注「本页+摘要（追问默认）」，用户可降回 L1）。
- 升级只影响下一次请求；历史消息不重写。
- 预算保护：超过 `maxInputChars`（默认 16000）时按优先级裁剪：段落 > 页文本 > 摘要 > 术语表。
- `contextBuilder.ts` 输出 `{ systemHint, userPayload, meta: { chars, level, included[] } }`；`meta` 用于 Debug 面板。

### 7.2 输出协议（流式标记协议）

选择**行内标记协议**而非 JSON，因为：流式可增量渲染、解析失败可优雅降级、模型更不容易崩。

```
##TERM## SPAD | single-photon avalanche diode
##HERE## 单光子雪崩二极管。本文用它指探测器阵列中的单个像素。
##WHY## “由 SPAD 阵列采集光子飞行时间” —— 下文与 TCSPC 联用，因此这里只能指探测器本身，而非其阵列模块。
##POINT## 工作在盖革模式，单个光子即可触发雪崩
##POINT## 与标准 CMOS 工艺兼容，可做大面阵
##MECH## 反向偏压高于击穿电压，光子触发载流子倍增……
##ANALOGY## 像一个“一旦有人敲门就整栋楼同时开灯”的开关。
##REL## APD, TCSPC, jitter
```

**解析规则**（`parsers.ts`）：

1. 逐块读取流 → 按 `\n` 切分 → 行匹配 `^##([A-Z]+)##\s?(.*)$`；
2. 命中 → 开启新 section（同名 section 已存在则**追加新条目**，用于 `##POINT##` 重复）；
3. 未命中 → 追加到当前 section 的文本缓冲；
4. 首个标记之前若有非空文本 → 归入 `HERE`（容错）；
5. 若 60 字符内完全无标记 → 整段归入 `HERE`，标记 `degraded: true`（卡片仍可读，仅失去结构）；
6. `##UNSURE##` 存在时，`HERE` 渲染为"不确定"变体：`--warning` 小图标 + 候选列表 pill（候选以 `|` 分隔）；
7. `##NOTERM##` 存在 → 极简卡片；
8. `##END##` 可省略。

段落解析新增：`##OVERVIEW##`、`##ITEM## term | gloss`。

### 7.3 提示词清单

| ID | 用途 | 参数 | 位置 |
|---|---|---|---|
| P-SCAN | 页级候选术语 + 一行 gloss | temp 0.2, max 1200 | 附录 A.1 |
| P-EXPLAIN | 术语释义卡片 | temp 0.3, max 1600 | 附录 A.2 |
| P-FOLLOWUP | 面板追问 | temp 0.4, max 2000 | 附录 A.3 |
| P-SEGMENT | 段落解析 | temp 0.3, max 1800 | 附录 A.4 |
| P-PROBE | 设置里的连通性测试 | temp 0.3, max 800 | — |

> **推理模型适配（实测结论，2026-12-08）**：内置三个供应商都是"先思考再回答"的模型，流里先出现 `delta.reasoning_content`，之后才有 `delta.content`，**思考 token 计入 `max_tokens`**。实测（"用一句话解释 attention"，2026-12-08 本机）：Mimo 首个正文字 **0.85–1.2 s**、总耗时 **2.7–3.1 s**（60–100 字回答，22–37 个流块）；Qwen 首个正文字 2.4 s、思考 267 token；GLM 连续多次返回 **429 / code 1305**（供应商限流，非本地问题）。
>
> 因此：① 上述 token 预算按"思考 + 正文"给足（`src/lib/llm/budgets.ts`）；② 若 `finish_reason === 'length'` 且整段没有任何 `content`，判定为"预算被思考吃光"，向用户报明确错误而不是渲染空卡片；③ `reasoning_content` **不渲染**到卡片（会破坏 P4 安静原则），只计入 Debug 面板的 `reasoningTokens`；④ 未来可加"思考中…"轻提示（> 1.5 s 无正文时出现），M0 暂不做。

统一系统约束（所有调用前置）：

- 你是"嵌在论文阅读器里的解释器"，唯一任务是用提供的上下文解释术语；
- 只讲**此处**的含义，不写百科；
- 必须引用原文作为依据，**禁止虚构引用**；
- 上下文不足时输出 `##UNSURE##` 并给 2 个候选；
- 语言按 `locale`；中文模式下术语/缩写/专名保留英文；
- 不寒暄、不重复问题、不加前言后语、不使用 `##TERM##` 以外的标题层级。

### 7.4 不确定性策略（C3）

- 明确要求：段落内不足以判定 → `##UNSURE##` + 两个候选 + 一句"缺什么信息可判定"。
- UI：`--warning` 竖线小卡；两个候选各带「查这个」按钮（以该候选为 term 重新解释，携带同上下文）。
- 质检：依据缺失时卡片显示提示（§6.2.2），保证用户能看出模型在猜。

### 7.5 术语一致性（C4）

- 请求前查 `terms`（同 doc、同 key）→ 存在则注入「已确立释义：…」，并指令"必须保持一致；若你认为它错了，输出 `##CORRECTION##` 说明理由"。
- 返回 `##CORRECTION##` → 卡片顶部 `--surface-soft` 提示条「这可能与之前的解释不同」+「查看上次」/「采用新的」（采用则覆盖 `definition` 并记录 `revisions[]`）。
- `explainCount++` 用于词汇表计数与"第几次遇到它"。

### 7.6 缓存（D3：文档内）

| 缓存 | 键 | 失效 |
|---|---|---|
| 页扫描 | `${docId}:${pageNo}:${locale}:${providerId}` | 文档删除 / 手动重新扫描 |
| 释义 | `${docId}:${normTerm}:${locale}:${providerId}:${ctxHash}` | `ctxHash = hash(句+段+标题)` 前 8 位；同词不同上下文视为不同缓存（语境义可能不同），但 UI 优先展示同词最近一次，并标注「此处上下文与上次略有不同」 |
| 对话 | 持久化线程（非 LLM 缓存） | 文档删除 |

- 命中即秒开（≤ 80ms），不发网络请求。
- 「重新解释」强制 bypass（`fresh=1`），覆盖写回。
- 全部 IndexedDB，文档删除时级联清理。

---

## 8. 数据模型

### 8.1 类型定义（`src/types/models.ts`）

```ts
export type DocKind = 'pdf' | 'text';
export type TextFormat = 'md' | 'txt';
export type Locale = 'zh' | 'en';

export interface DocMeta {
  id: string;                 // nanoid
  kind: DocKind;
  format?: TextFormat;
  title: string;              // PDF metadata.title || 文件名（去扩展名）；可被用户改写
  titleSource: 'metadata' | 'filename' | 'user';   // 'user' 后不再被 metadata 覆盖
  fileName: string;
  sizeBytes: number;
  pageCount: number | null;
  charCount?: number;
  createdAt: number;
  lastOpenedAt: number;
  progress: {
    page: number;
    ratio: number;            // 滚动比例 0..1
    zoom: number | 'fit-width' | 'fit-page';
    scrollTop: number;
  };
  coverDataUrl?: string;
  termCount: number;
  hasTextLayer: boolean;      // PDF 是否为扫描版
}

export interface TermEntry {
  id: string;
  docId: string;
  key: string;                // normalized lower-case
  term: string;               // 展示形态
  expansion?: string;
  definition: string;         // 此处含义（一句话）
  gloss?: string;             // 极短（hover 用）
  pageNo: number | null;
  charOffset?: number;
  sentence: string;           // 首次出现句（依据用）
  source: 'scan' | 'query';
  explainCount: number;
  createdAt: number;
  updatedAt: number;
  revisions?: Array<{ definition: string; at: number }>;
}

export interface PageScan {
  docId: string;
  pageNo: number;
  locale: Locale;
  providerId: string;
  items: Array<{ term: string; gloss: string; confidence: number }>;
  createdAt: number;
}

export interface ExplainSections {
  term?: { name: string; expansion?: string };
  here?: string;
  why?: string;
  points: string[];
  mech?: string;
  analogy?: string;
  alt?: string;
  rel: string[];
  unsure?: string;
  noterm?: string;
  correction?: string;
  overview?: string;
  items: Array<{ term: string; gloss: string }>;
  degraded?: boolean;
}

export interface ExplainRecord {
  id: string;
  docId: string;
  key: string;
  locale: Locale;
  providerId: string;
  model: string;
  ctxHash: string;
  sections: ExplainSections;
  raw: string;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  status?: 'streaming' | 'done' | 'error' | 'aborted';
  meta?: { providerId: string; model: string; locale: Locale; level: 1|2|3; chars: number; ms?: number };
}

export interface Conversation {
  id: string;
  docId: string;
  key: string;                // 术语 key 或 'segment:<hash>'
  kind: 'term' | 'segment' | 'drilldown';
  title: string;
  parentId?: string;
  anchor?: {
    term: string; expansion?: string; here?: string; why?: string;
    pageNo: number | null; quote?: string;
  };
  messages: ChatMessage[];
  contextLevel: 1 | 2 | 3;
  createdAt: number;
  updatedAt: number;
}

export interface ProviderConfig {
  id: string; label: string; baseUrl: string; model: string;
  source: 'env' | 'custom';
}

export interface Settings {
  locale: Locale;
  providerId: string;
  scanEnabled: boolean;
  scanMax: number;
  pdfTint: boolean;
  defaultZoom: 'fit-width' | 'fit-page' | number;
  textLineHeight: 'compact' | 'normal' | 'loose';
  panelWidth: number;
  debug: boolean;
  customProviders: Array<ProviderConfig & { apiKey: string }>;
}
```

### 8.2 IndexedDB（`smart-reader`，version 1）

| Store | keyPath | 索引 |
|---|---|---|
| `docs` | `id` | `lastOpenedAt` |
| `files` | `docId` | — |
| `terms` | `id` | `[docId+key]`(unique), `docId`, `pageNo` |
| `explains` | `id` | `[docId+key+locale+providerId+ctxHash]`(unique), `docId` |
| `scans` | `[docId+pageNo+locale+providerId]` | `docId` |
| `conversations` | `id` | `docId`, `updatedAt` |
| ~~`covers`~~ | — | 已并入 `docs.coverDataUrl`（见 §11 M1 取舍） |
| `kv` | `key`（settings / schemaVersion） | — |

- 封装 `db.ts`（基于 `idb`）+ 每实体一个 repo。
- 迁移：`kv.schemaVersion`，一期只写 v1，预留 `migrations` 数组。
- PDF 以 `ArrayBuffer` 存 `files`（避免 Blob URL 生命周期问题），打开时重建 `Uint8Array`。
- 估算：80MB PDF + 缓存文本 → 本地 200–500MB 量级；设置中显示 `navigator.storage.estimate()` 占用。

---

## 9. 技术架构

### 9.1 技术栈（F3）

| 层 | 选型 | 说明 |
|---|---|---|
| 构建 | Vite 6 + TypeScript 5 (strict) + React 19 | |
| 样式 | Tailwind CSS 4 + CSS 变量 tokens | 设计系统落地为 `:root` / `@theme`；禁止内联 hex |
| 状态 | Zustand（多 store，`persist` 存 settings） | |
| PDF | `pdfjs-dist`（ESM worker，`?url` 引入） | |
| MD | `react-markdown` + `remark-gfm` + `remark-math` + `rehype-katex` + `katex` | |
| 高亮 | `shiki`（懒加载，语言按需） | MD 代码块 |
| DB | `idb` | |
| 字体 | `@fontsource/newsreader`、`@fontsource/source-serif-4`、`@fontsource/inter`、`@fontsource/jetbrains-mono` | 自托管，离线可用 |
| 图标 | `lucide-react`（stroke 1.5，`currentColor`） | 唯一图标源，禁止 emoji 作图标 |
| 工具 | `nanoid`、`clsx`、`tailwind-merge` | |

### 9.2 目录结构

```
smart-reader/
├─ SPEC.md
├─ .env                       # PROVIDER_n / BASE_URL_n / API_KEY_n / MODEL_n（n=1..9，键名大小写不敏感）
├─ index.html
├─ vite.config.ts             # 含 llmProxy 插件
├─ src/
│  ├─ main.tsx  App.tsx
│  ├─ routes/ Library.tsx  Reader.tsx
│  ├─ design/ tokens.css  global.css  motion.css
│  ├─ components/
│  │  ├─ ui/        Button IconButton Segmented Dropdown Pill Tooltip Popover Modal Sheet
│  │  │              Input Textarea Skeleton Spinner Progress Toast EmptyState Breadcrumb Divider
│  │  ├─ library/   DocCard DocGrid DropZone ImportButton
│  │  ├─ reader/    ReaderTopBar PageStack ReaderControls ZoomControl PageJump TocDrawer ProgressRail
│  │  ├─ pdf/       PdfDocument PdfPage TextLayer termHighlight.ts
│  │  ├─ text/      MarkdownDoc PlainTextDoc textHighlight.ts
│  │  ├─ lookup/    SelectionToolbar GlossTip ExplainCard ExplainCardMore UnsureBlock
│  │  ├─ ai/        AiPanel PanelHeader ThreadList MessageList MessageItem Composer QuickAsks ContextChip
│  │  └─ glossary/  GlossaryDrawer TermRow TermDetailPopover ExportMenu
│  ├─ lib/
│  │  ├─ llm/       client.ts sse.ts providers.ts prompts/*.ts parsers.ts cache.ts perf.ts
│  │  ├─ db/        db.ts repos/*.ts migrations.ts
│  │  ├─ pdf/       loader.ts textExtract.ts anchors.ts thumbnails.ts
│  │  ├─ text/      loader.ts md.ts anchors.ts
│  │  ├─ context/   contextBuilder.ts sentence.ts paragraph.ts section.ts
│  │  ├─ store/     settings.ts reader.ts lookup.ts ai.ts glossary.ts scan.ts
│  │  ├─ i18n/      index.ts zh.ts en.ts
│  │  └─ utils/     normalizeTerm.ts hash.ts debounce.ts clamp.ts format.ts
│  └─ types/ models.ts
└─ server/llmProxy.ts         # Vite 插件：/api/providers + /api/chat（SSE 转发）
```

### 9.3 LLM 网关（F1 / F2）

**约束**：Mimo 与 DashScope 均不保证浏览器 CORS 允许；且 Key 不应进入前端包。

**方案（默认，proxy 模式）**：Vite 插件 `llmProxy`：

- `config(_, env)` 阶段用 `loadEnv(mode, cwd, '')` 读取**全部** `.env`（不加 `VITE_` 前缀，因此 Key 不进客户端 bundle）；
- 解析 `PROVIDER_n / BASE_URL_n / API_KEY_n / MODEL_n`（n = 1..9，缺项跳过），组装服务端 provider 表。**键名大小写不敏感**（当前 `.env` 中写作 `Model_3` 也能识别）：读取时把所有环境变量键统一 `toUpperCase()` 后再匹配 `^MODEL_(\d+)$` 等模式；同序号缺 `LABEL`/`KEY` 时跳过该条并打印一条 warn（不崩溃）；
- `GET /api/providers` → `[{id,label,model}]`（**绝不含 Key**）；
- `POST /api/chat` → body `{providerId, model, messages, temperature, max_tokens}` → 服务端校验 URL → `fetch` 上游（`stream: true`）→ 逐块 pipe 回浏览器（`Content-Type: text/event-stream`，`Cache-Control: no-cache`，`X-Accel-Buffering: no`）；
- URL 规范化（三家端点风格不同，必须按序判断）：
  1. 去尾部 `/`；
  2. 已含 `/chat/completions` → 原样（Mimo：`…/v1/chat/completions`）；
  3. 以版本段结尾（`/\/v\d+[a-z0-9]*$/`）→ `+ '/chat/completions'`（Qwen：`…/compatible-mode/v1`；GLM：`…/api/paas/v4`）；
  4. 其余 → `+ '/v1/chat/completions'`；
  5. 解析结果写入 Debug 面板（`provider → 实际 URL`），便于排查；
- 错误：上游非 2xx → 透传状态码 + `{error:{message}}`；60s 超时中止；
- 同时实现 `configurePreviewServer`（`pnpm preview` 也能用）。

**内置供应商表（构建期解析结果，用于自检）**：

| id | label | `.env` 原文 `BASE_URL` | 规范化后请求端点 | model |
|---|---|---|---|---|
| `p1` | Mimo | `https://api.xiaomimimo.com/v1/chat/completions` | 同原文（已含 `/chat/completions`） | `mimo-v2.6-flash` |
| `p2` | Qwen | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `…/compatible-mode/v1/chat/completions` | `qwen4-35b-a3b` |
| `p3` | GLM | `https://open.bigmodel.cn/api/paas/v4/` | `…/api/paas/v4/chat/completions`（**不带 `/v1`**，尾部斜杠需先去掉） | `glm-4.7-flash` |

- `id` 固定为 `p{序号}`（不随 label 变化），因为缓存键含 `providerId`；改 label 或 model 不会清空缓存。
- 已知隐患：当前 `.env` 第 3 段写作 `Model_3`（大小写不一致）→ 由「键名大小写不敏感」规则兜住；顺手改成 `MODEL_3` 更稳。
- 三家均为 OpenAI 兼容 `chat/completions`，请求体与 SSE 解析完全一致，**无需 provider 特化代码**。

**降级（直连模式）**：若 `GET /api/providers` 返回 404（静态托管 `dist` 时）→ App 自动切直连，使用 localStorage 中用户自填的 provider（含 Key）。设置中标明「直连模式：Key 存在本机浏览器」。

> 结论：**仍是纯前端应用**（无业务后端、无数据库服务）；proxy 只是构建期便于本地运行的 20 行转发中间件。静态托管时用直连模式。此实现细节需你知晓。

### 9.4 流式客户端

```ts
export async function* streamChat(req: ChatRequest, signal: AbortSignal): AsyncGenerator<string> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  });
  if (!res.ok) throw new LlmError(res.status, await safeText(res));
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop()!;
    for (const line of lines) {
      const t = line.trim();
      if (!t || t.startsWith(':') || t.startsWith('event:')) continue;
      if (!t.startsWith('data:')) continue;
      const data = t.slice(5).trim();
      if (data === '[DONE]') return;
      try {
        const j = JSON.parse(data);
        const d = j.choices?.[0]?.delta?.content;
        if (typeof d === 'string' && d) yield d;
      } catch { /* 忽略半包 */ }
    }
  }
}
```

- `AbortController` 绑定停止按钮与面板关闭（**关闭即中止**，避免用户看不到却烧 token）。
- 重试：网络错误/5xx 指数退避 1 次；4xx 不重试并显示明确原因。

### 9.5 PDF 渲染管线

1. `loader.ts`：`getDocument({ data, cMapUrl, cMapPacked: true, useSystemFonts: true })`；设置 `GlobalWorkerOptions.workerSrc`。
2. `PdfPage`：`IntersectionObserver`（rootMargin 120%）决定是否渲染；`renderTask` 可取消；`dpr = min(devicePixelRatio, 2)`。
3. 文本层：pdf.js `TextLayer`，容器 `position:absolute; inset:0`，需引入 pdf.js 文本层基础样式并覆盖 `--selection-background-color`。
4. 尺寸：页面容器 `width = pageWidth * scale`，高度同比例；缩放时记录锚点页 + 页内相对位置，按新高度重算 `scrollTop`。
5. 缩略图：`scale = 480 / pageWidth`，`toDataURL('image/jpeg', 0.8)`，只做一次。

### 9.6 文本渲染管线

- `loader.ts`：读 `ArrayBuffer` → `TextDecoder('utf-8', { fatal: true })`，失败则 `TextDecoder('gb18030')`。
- MD：`react-markdown` + 插件；组件映射到设计系统（`h1` → Newsreader 32px 等）。
- 术语标记：渲染后 `useEffect` 执行 `highlightTermsInDom(container, terms)`；重渲染前 `restore()`（把 `<span class="term-mark">` 还原为纯文本）防止嵌套包裹。

### 9.7 状态管理

| Store | 内容 |
|---|---|
| `settingsStore` | Settings + persist(localStorage) |
| `readerStore` | 当前 doc、当前页、缩放、滚动锚点、页渲染状态、hasTextLayer |
| `lookupStore` | 当前 intent、工具条状态、卡片状态（`closed\|streaming\|ready\|error\|cached`）、当前 sections |
| `aiStore` | 线程 map、当前线程 id、面包屑栈、streaming 状态、contextLevel |
| `glossaryStore` | 术语 map（docId 维度）、搜索词、抽屉开关 |
| `scanStore` | 页扫描队列、每页 scan 状态 |

原则：LLM 调用只出现在 `lib/llm`；UI 层不直接 `fetch`。

### 9.8 i18n

- `zh.ts` / `en.ts`：扁平 key（`reader.lookup`、`card.here`、`panel.followupPlaceholder`…），约 130 条。
- `t(key, vars?)` + `useLocale()`；**所有**用户可见文案走 i18n（含 Toast、错误、tooltip、空状态）。
- 切换语言不刷新页面：组件订阅 `settings.locale`。
- 模型侧语言由 prompt 变量 `{{locale}}` 注入，与 UI 文案解耦。

### 9.9 埋点 / Debug

`lib/llm/perf.ts` 记录每次请求 `{kind, provider, model, chars, firstTokenMs, totalMs, ok}` 到内存环形缓冲（50 条）。开启 Debug 后右下角出现可折叠小面板（`--surface-dark`），显示每张卡片的上下文级别与字符数。不做远程上报。

---

## 10. 风险与对策

| # | 风险 | 影响 | 对策 |
|---|---|---|---|
| R1 | Mimo/DashScope 不允许浏览器跨域 | 直连失败 | §9.3 proxy 为默认路径；直连降级仅在静态托管启用 |
| R2 | 预扫描带来成本与延迟 | 每次翻页都发请求 | 每页 1 次、cap 10 词、串行、缓存、可关闭；失败静默 |
| R3 | 扫描噪声（标出不认识的词） | 视觉干扰，破坏 P4 | confidence ≥ 0.6、长度过滤、每页 cap、用户可关；噪声率作为验收指标 |
| R4 | PDF 文本层跨 span，术语标记失败 | 标记缺失或错位 | `termHighlight` 严格容错 + 单测（跨行连字符、上下标、双栏）；失败即放弃该词 |
| R5 | 点击工具条导致选区丢失 | 无法触发查询 | `onMouseDown preventDefault`；意图在工具条出现瞬间已快照 |
| R6 | 大 PDF（>300 页）内存 | 卡顿/崩溃 | 虚拟化 + canvas 释放 + `renderTask.cancel()` |
| R7 | flash 级模型判断力不足 | 释义不准 / 结构崩 | 标记协议 + 低温度 + 强制引用 + 显式不确定 + 可切 Qwen 重试 |
| R8 | 选中词在句中出现两次 | 依据引用错误 | 取与选区包围盒垂直中心最近的那次出现 |
| R9 | IndexedDB 配额 | 导入失败 / 数据丢失 | 导入前 `estimate()` 检查；写操作 try/catch + Toast，不静默失败 |
| R10 | 面板遮挡正文 | 需反复开关 | 面板宽可调；页面宽上限 900px 已在 1920 屏留出空间 |
| R11 | 中文模式术语翻译过度 | 失去可检索性 | 提示词硬约束保留英文，UI 不做二次翻译 |
| R12 | 关闭面板时请求未中止 | token 浪费 | 关闭即 abort（§9.4） |
| R13 | 推理模型把 token 预算吃光 | 卡片空白，误判为"无答案" | 预算给足（§7.3）；`finish=length` 且无正文 → 明确报错 |
| R14 | 供应商限流（实测 GLM 返回 429 / code 1305） | 查词失败 | 错误原文透传到卡片，带「重试」与「换模型」；Debug 记录 provider 与状态码 |

---

## 11. 里程碑

### 实施进度

| 里程碑 | 状态 | 备注 |
|---|---|---|
| M0 骨架与设计系统 | ✅ 完成 | token + 组件 + i18n + LLM 网关（Mimo / Qwen / GLM 实测连通），`/design` 为可视验收页 |
| M1 书架 + 导入 | ✅ 完成 | PDF / MD / TXT 拖拽与选择导入、封面缩略图、重命名、删除与撤销、去重、配额检查、进度占位 |
| M2 阅读器（PDF） | ✅ 完成 | 连续滚动 + 虚拟化、文本层、缩放/跳页/目录、纸感滤镜、进度记忆、扫描版提示 |
| M3 查词闭环 | ✅ 完成 | 选区工具条、上下文抽取 L1、P-EXPLAIN、流式释义卡片、缓存与留痕 |
| M4 面板与追问 | ✅ 完成 | 右侧面板、线程持久化、L1/L2/L3 上下文、下钻与面包屑 |
| M5 预扫描 + 词汇表 | ✅ 完成 | P-SCAN、虚线下划线、hover 释义、术语表、Markdown 导出 |
| M6 文本模式 + 打磨 | 进行中 | MD/TXT 渲染、KaTeX、移动端、空/错状态、Debug 面板 |

### M1 实现取舍（与本文档的差异）

- 封面缩略图存于 `DocMeta.coverDataUrl`（JPEG dataURL），**不再单独建 `covers` store**——一份数据一个位置，避免双写。
- IndexedDB **v1 只建 `docs` / `files` / `kv`** 三个 store；`terms` / `explains` / `scans` / `conversations` 在 M3 / M4 上线时以 **v2 upgrade** 增量创建（不新建库、不丢数据）。
- 纯文本 / Markdown 的封面用 **DOM 排版版式封面**（而非生成图片），以复用 Newsreader 与纸感样式。
- 卡片改名：**双击标题**进入编辑；单击标题仍会打开（延迟 220 ms 等待双击），封面区域单击立即打开。阅读器页标题旁另有铅笔按钮，便于发现。
- 扫描版 PDF 仍可导入（`hasTextLayer=false`），卡片上标「扫描版」，查词将在 M3 按 §6.10.5 禁用。

### M2 实现取舍（与本文档的差异）

- **视口策略**：fit-width 取 `min(900, 容器宽 - 96)`；宽度 ≤640px 时留白降到 16px（移动端一页铺满，不出现横向滚动）；fit-page 取宽高比例的较小值。
- **虚拟化**：IntersectionObserver（`rootMargin: 700px`）决定是否挂载 canvas，未挂载的页保留等比占位与极淡页码。实测 24 页文档常驻 **1–2 个 canvas**，快速拖滚动条时也只多渲染相邻页。
- **进度保存**：滚动 600 ms 防抖写 IndexedDB，卸载时再写一次。恢复规则：缩放值相同用 `scrollTop`，不同则用 `ratio` 重建位置。
- **缩放锚定**：记录「当前页索引 + 页内比例」，缩放后按新高度回算 `scrollTop`，视线落点不跳。首次测量到的 scale 不算缩放，否则会把恢复好的位置冲掉（这是实测踩到的坑）。
- **pdf.js 运行时资源**：`cmaps` / `standard_fonts` / `wasm` / `iccs` 由 `server/pdfAssets.ts` 在 dev 与 preview 下以 `/pdfjs-assets/*` 直供，build 时复制进 `dist/pdfjs-assets/`。缺这些资源时中日韩 PDF 会缺字、JPX 图片会渲染失败。
- **目录**：解析 `getOutline()` 的嵌套结构，支持字符串 dest 与引用 dest；当前位置 = 最后一个 `pageNo ≤ 当前页` 的条目。
- **页码与缩放控件**：手写 popover（需要输入框与预设列表），未复用通用 Dropdown。
- **阅读器顶栏**：返回 / 标题（双击改名）/ 页码 / 缩放 / 目录 / 设置；移动端隐藏 ± 缩放按钮，保留百分比菜单与页码跳转。
- **纸感滤镜**：canvas 以 `mix-blend-mode: multiply` 叠在 paper 底色上，白纸即变米色；设置里可关闭，关闭后是纯白页面。

### M3 实现取舍（与本文档的差异）

- **纸面色**：新增 `--color-page`（`#fffefb`）专供 PDF 纸面，比 `--canvas` 亮 5 个色阶——第一版直接用 `--color-paper`（`#fdfbf5`）偏黄，实测在 1920 屏上明显发黄。
- **行/段重建**：`readPageText()` 遍历文本层 span，按 `getBoundingClientRect()` 的垂直位置分行（容差 2px）、按行距 >0.55 行高切段，水平间隙 >0.22 行高补空格。二栏排版天然被行分组处理。
- **句界判定**：除 `。！？` 外，`.` 需后接空白，且排除小数（`0.85`）与常见缩写（e.g. / i.e. / et al. / Fig. / Eq. / Sec. / No. / pp. …）。
- **章节标题**：取 PDF 书签中「pageNo ≤ 当前页」的最后一条；没有书签时留空。
- **流式解析**：每收到一个 chunk 就对累计文本整体重解析（输出 ≤2k 字符，成本可忽略），换来实现简单与天然的容错；无标记时整段进 `HERE` 并标 `degraded`。
- **`##TERM##` 容错**：同时接受 `术语 | 全称` 与 `术语（全称）` 两种写法（实测模型经常用后者）。
- **依据接地检查**：把模型引用与段落做归一化（去引号/空白/大小写）子串比对；长引用允许前 70% 命中即算通过；不通过时卡片显示黄字「未能在原文中定位到这段引用」。
- **术语一致性（§7.5）**：已注入「已确立释义」，模型返回 `##CORRECTION##` 时卡片顶部出现提示条；「采用新的」的对比 UI 留到 M4。
- **留痕**：`terms` 以 `[docId+key]` 唯一，重复解释只 `explainCount++` 并把旧释义压进 `revisions`（保留 5 条）；文档卡片上的术语计数即时更新。
- **IndexedDB v2**：增量建 `terms` / `explains` / `scans`，保留 v1 数据；`conversations` 在 M4 以 v3 补建（避免空表先占位）。
- **实测（2026-12-09 本机，Mimo）**：选中 → 首个正文段落 **1.2s**，整卡 **5.9s**；缓存命中 **40ms**；中文模式的术语与英文原词混排正常。
- **本里程碑未做**：段落解析 P-SEGMENT、追问输入框（M4）、扫描虚线下划线（M5）、KaTeX 公式（M6，当前 `$...$` 以等宽字体呈现）。

### M4 实现取舍（与本文档的差异）

- **面板形态**：`fixed` 右 24 / 上 76 / 下 24 / 宽 420，不挤压正文（P1）；移动端 `calc(100vw - 32px)`。
- **升级路径**：卡片右上 ⤢ 或卡片底部追问 → 建线程，卡片内容成为 anchor 块（术语 + 在此处 + 依据），卡片随即关闭。
- **线程模型**：IndexedDB **v3** 增 `conversations`（`id` / `docId` / `updatedAt` 索引）；`kind: 'term' | 'drilldown'`，`parentId` 串起面包屑 `A › B`，返回按钮回父线程。
- **同词复访复用线程**：按 `docId + key + kind='term' + 无 parentId` 查找，存在则续聊，不堆重复线程。
- **上下文分级**：面板内下拉实时切换 L1 / L2 / L3，只影响下一次请求。L2 = 本页全文（≤4k）+ 首页/摘要（≤1.5k）+ 术语表（≤800）；L3 把本页换成 ±3 页（≤10k）。
- **页文本来源**：用 pdf.js 的 `getTextContent()` 取，而不是读文本层 DOM——面板可能在页面滚出视口后提问，此时 DOM 里没有该页。
- **答案渲染**：`[[term]]` → 珊瑚 pill，点击开子线程；其余走 `InlineText`（粗体 / 行内代码 / 公式）。
- **实测（Mimo）**：L2 追问首字 **4.0s**、整段 **8.5s**；L1 卡片首字 **1.2s**。首字慢主要来自 L2 的输入体积。
- **未做（留到 M5 打磨）**：最近线程列表（现在只有"同词复访"能回到旧线程）、面板宽度拖拽、钉住固定。
- **纸面改为纯白**：`--color-page: #ffffff`。纸感滤镜改成**默认关闭**的可选项——开启时页面背景透明、canvas 以 multiply 叠在暖色画布上，得到原来的米色纸；关闭时是纯白。设置持久化键升到 `sr.settings.v2`。

### M5 实现取舍（与本文档的差异）

- **三页窗口**：只扫「当前页 ± 1」，共最多三页；翻到新页时再扫它周围三页。停留 700ms 才触发，快速划过不花钱。每页最多扫一次（`scans` 行存在即永不重扫）。
- **一页只扫一次**（旧的全篇扫描已废弃）：`scans` 行存在 = 这一页永不再花 token。打开文档时按 `docId + locale + providerId` 读索引，只把**没有缓存行**的页排进队列；≤30 页的文档首次打开即整篇后台扫完，之后打开零请求。超过 30 页退回「翻到哪页扫哪页」，同样每页只扫一次。
- **眼前优先**：视口内的页先直接读缓存（命中约 200ms 出标记），不排在后台队列后面等。
- **失败不落缓存**：单页失败下次打开会重试；没有文本层的页写一条空记录，避免反复检查。单次请求 90s 超时，避免上游卡死堵住队列。
- **扫描时机**：页面挂载后**停留 600ms** 才发请求；快速翻页不扫（实测连翻 4 页只扫了停留的那一页）。队列并发 1，长度上限 4，超出丢最新的——避免快速滚动攒下一小时的后台任务。
- **缓存**：`scans` 表键 `[docId,pageNo,locale,providerId]`（v2 已建），命中直接复用，不发请求。
- **标记实现**：`applyMarks()` 只在文本层 span 内部做 inline 包裹，**不改 span 几何**，所以不会破坏 M3 的选区对齐修正；重渲染后按 store 状态重新贴。
- **视觉**：候选术语虚线 1px（珊瑚 55%），已解释的术语实线 1.5px（珊瑚 80%）；不用背景块。
- **交互**：悬停 220ms 出小片、离开 140ms 消失；点一下直接开释义卡片（`origin: 'scan'`），上下文照样从文本层几何抽取。
- **术语表**：合并 `terms`（已解释，带圆点）与 `scans`（候选），按页排序；点条目直接在面板开线程；可导出 Markdown（文件名取自文档标题）。
- **顶栏**：新增 ✦ 预扫描开关（移动端隐藏，设置里仍可切）与术语表入口（有术语时带小圆点）。
- **实测（Mimo）**：单页扫描 ~8s（10 条 JSON）；首屏首个标记约 10s；都是后台行为，不阻塞阅读。
- **未做**：扫描失败的重试、术语表搜索与筛选、Anki 导出。

### 浮层锚定在正文上（M5 补）

释义卡片和划词工具条不再是 `fixed` 的视口浮层，而是 `createPortal` 进 `.reader-scroll` 的 `absolute` 元素：

- 打开时把视口坐标换算成**内容坐标**（`toContentPoint`：减去容器 rect、加上 scrollLeft/Top），之后随正文一起滚动；
- 术语滚出屏幕，卡片也一起滚出去——不再出现"滚动后卡片离术语很远"的错位；
- `.reader-scroll` 因此必须是 `position: relative`；
- 翻转/夹取仍按打开那一刻的视口计算，滚动后不再重算（重算反而会打断阅读）；
- 面板、术语表、设置这些**不属于正文**的界面仍然是 `fixed`。

已知小副作用：卡片绝对定位在滚动容器里，靠近文末打开时会给容器多撑出一点滚动空间。

### 已解释的词也标记（M5 补）

- `terms` 表里保存的释义（`gloss`，纯文本、≤90 字）就是悬停时显示的内容——**扫过的词和查过的词共用同一套标记机制**。
- 视觉区分：预扫描 = 虚线 1px，已解释 = **实线 1px**（同粗细，只是线型不同）。
- 已解释的词在整个文档的所有页都会标出来，不限于当初查询的那一页。
- 术语列表放在 `useTerms` 内存 store（`byDoc`），查询完成 / 术语表升格 / 清空后都会刷新，页面标记随之更新。
- 存 `gloss` 时先剥掉 `**`、`_`、反引号，避免悬停提示里出现 markdown 星号。

### 术语表分组（M5 补）

- 两组用**线型**区分，和正文标记一一对应：**划词的词** = 实线珊瑚竖条 + 卡片底（`bg-surface-soft` + 描边）、术语用 ink；**预扫描的词** = 虚线珊瑚竖条 + 每行左侧虚线、术语用 body、释义更淡。
- 点预扫描的词会先 `upsertTerm`（`source: 'scan'`）再开面板，于是它立刻升格进第一组。
- 清空（垃圾桶）会删掉该文档的 terms / explains / scans，并重置正文标记；需要二次确认，因为它意味着下次重新花 token。
- 打开预扫描要二次确认（会花钱），关闭不确认、立即停。

### 目录抽屉（M5 补）

- 抽屉从顶栏**下方**开始（`top-14 / sm:top-[76px]`），不遮挡菜单栏。
- 目录开关**不在顶栏**，而是正文左上角一个 40px 的浮动按钮（`left-4 top-[72px] / sm:top-[92px]`），开合时**位置不变**。抽屉为它让位：标题栏高 72px（让标题与按钮垂直居中对齐，实测两者中心都是 y=112）、`pl-[68px]` 让出横向位置。
- 只有这个按钮（或抽屉里的 ×）能开合，点正文空白处不再关闭；Esc 仍可关。
- 层级支持折叠：有子项的条目左侧有 chevron，点击只切换展开，不跳页；打开抽屉时会自动展开当前所在位置的所有祖先。

### 浮层层级（M5 补）

顶栏是 `z-[70]`，页码跳转/缩放弹层在它内部（`z-[71]`），因此**后打开的弹层永远压住右侧面板**（`z-[60]`）。顺序：正文 < 目录抽屉(56) < 目录按钮(57) < 面板(60) < 顶栏(70) < 弹层(71) < 术语表(75) < 弹窗(80) < toast(90)。

### 文档级对话（M5 补）

阅读器右下角有一个圆形入口（面板打开时隐藏），点开是**文档级线程**，不需要先划词。

- 线程 `kind: 'doc'`、`key: 'document'`，每个文档只保留一条，再次点开复用。
- 没有选区，所以**页面本身就是 Passage**：L1 = 当前页全文（面板里这一档显示为「当前页」），L2 = 加首页/术语表，L3 = ±3 页。
- 提示词里 `Term in focus` 为空时改写成「读者问的是文档本身」，避免出现「术语：」后面空着。
- 划词、点术语标记仍然走原来的 term 线程，互不干扰。

### 阅读器 UI 字号基准（M5 调整）

原先按 1440 宽设计，在 1920 / 4K 上显得过小。现在以 **1920×1080、浏览器缩放 100%、DPR 1** 为验收基准：

| 区域 | 尺寸 |
|---|---|
| 阅读器顶栏 | 高 76px（<640px 时 56px）；书名 19px（移动 15px） |
| 页码 / 缩放 | 16px mono（移动 14px），控件高 44px（移动 36px）；档位 50/75/100/125/150/200/250/**300%** |
| 顶栏图标 | 24px，按钮 44px 圆形（移动 21px / 36px） |
| 顶栏顺序 | 返回 · 书名 · 页码 · 缩放 · 预扫描开关 · 术语表 · 设置 · **对话（最右）** |
| 目录抽屉 | 宽 340px，标题 17px，条目 15.5px，层级缩进 14px |
| 术语表 | 宽 660px，标题 26px，术语 17.5px，释义 14.5px，页码 12.5px mono |
| 设置弹窗 | 标题 27px，行标题 17px，说明 14.5px，分段控件 14.5px |
| 释义卡片 | 术语 27px，正文 17px，依据引文 16px，小标题 12px 大写 |
| 右侧 AI 面板 | 宽 460px，锚点标题 22px，正文 15.5px，输入 15.5px |
| 书架 | 页面标题 38px（空状态 54px），卡片标题 19px，元信息 14px |
| 设置 / 通用 | 分段控件 14.5px 且不换行；弹窗标题 27px |
| 目录一键展开/收起 | 标题右侧图标按钮（`ChevronsDownUp` / `ChevronsUpDown`）；只要有任一可折叠节点展开点它就是「全部收起」，全收起后变「全部展开」。只对真有子节点的行生效（Attention 论文 22 行 ↔ 7 行）。 |
| 目录层级 | 一律 15.5px；**顶层 depth 0 用 500 字重 + ink**，其余 400 + body。用字重而不是字号区分层级，行高不变、缩进仍按 depth × 14px。 |
| 滚动条 | 阅读器用自己的 `ScrollRail`（原生滚动条已隐藏）。原生滑块长度严格等于"视口/内容"，15 页和 86 页都会缩到同样一截；这里改用 **`track × ratio^0.7`** 并夹在 **[36px, 55% 轨道]** 之间：15 页 86px、86 页 36px、200 页仍是 36px，永远抓得住。可见宽 9px（元素 17px、内缩 4px），悬停/拖动变深色，整条轨道可点击跳转。 |
| 指针 | 全局兜底：`button / [role=button|switch|tab] / summary / a[href] / label[for]` → `pointer`，禁用 → `default`，正文与文本层 → `text`。Tailwind v4 不再给 button 加手形，必须在 base 层补。 |
| 顶栏统一 | 书架顶栏与阅读器顶栏同一套尺寸：**h-14（56px）移动 / sm:h-[76px] 桌面**，品牌与书名 **15px / sm:19px**，右侧控件统一 **36px / sm:44px** 高，provider 触发器 **14px / sm:15.5px**。书架内容仍居中于 max-w-1200，阅读器顶栏通栏。 |
| 模型健康 | 应用启动时自动测三个供应商（`useProviderHealth`，每个一次极短请求）；行右侧显示 ✓ 延迟 / 连接失败（title 里是原始错误）。「测试连接」并行重测全部，不逐个测。 |
| 按钮 | sm 高 36px / 14.5px；xs 高 32px / 13px |

预扫描开关是**带文字的左右滑块**（"预扫描" + Toggle），不再是裸图标——裸图标没人认得出来（真实反馈：点了以为没反应）。

**Ctrl / ⌘ + 滚轮**：在阅读器里劫持为**文档缩放**（`preventDefault` + 非 passive 监听，80ms 节流，每格 ×1.1，夹在 50–300%）。普通滚轮不受影响。注意：`Ctrl + =` / `Ctrl + -` 属于浏览器级快捷键，网页无法拦截，所以键盘缩放仍是浏览器缩放。缩放锚点沿用「页索引 + 页内比例」，所以滚轮缩放时视线位置不跳。

**文本层对齐（第三次修正 · 墨迹吸附）**：`letter-spacing` 只能把整行宽度调对，同一个词仍会因替身字体与 PDF 字体的**单个字形宽度差异**左右摆动几像素（实测同一行内 -10px ~ +1px 不等，正是用户看到的"有时偏左、有时偏右"）。CSS 层面无解，故改为**读画布像素**：`snapToInk()` 在词框附近取 `getImageData`，按列统计墨迹、合并成簇，取与词框相交的簇并集作为真实范围。下划线画在 `.ink-underlines` 覆盖层（不再用 `text-decoration`，因为变形后的 div 会成为绝对定位的包含块）；选区高亮同样由 `SelectionInk` 重绘（`.textLayer ::selection` 设为透明）。**吸附算法是"整框滑动匹配"而不是"取相交簇的并集"**：把词框在 ±24px 内逐像素平移，取"框内墨迹最多、框外墨迹最少"的那个位移，再在框内裁到实际墨迹。并集会因为词框整体右移而把前一个词的尾部吞进来（表现为整块高亮偏左）。**垂直方向同样从墨迹算**：词框高度是行盒高度（`line-height` 决定，可能比字高大 40%），按下划线会被推到下一行；改为取墨迹行分布，把"仍有 35% 以上列覆盖"的最后一行当基线（绕过 g/p 的下伸部）。选区高亮用墨迹的 top/height，所以是紧贴字面的高亮而不是行盒。整页 21 个标记约 100ms；选区超过 8 行退回原始框，避免拖动时反复读 GPU。

**文本层对齐（第二次修正）**：不能靠 `scaleX` 把整行等比压扁。PDF 若用「字符间距压缩」（`Tc`）收窄一行，字符本身宽度没变——按比例压扁会让行首行尾对上、中间每个词逐渐偏移（实测该 ICH 文档在 `scaleX: 0.823` 下，行中段的词偏右约 11px，下划线直接落到第二个字母上）。改为用 `letter-spacing` 补偿差值（`(target - natural) / chars`），单字符的 div 才退回 `scaleX`。修正后同一词的左端偏差 < 0.5px。另外 `--total-scale-factor` 取自 **canvas 实际盒子宽度** 而不是 `viewport.scale`，避免快速缩放时画布与文本层分属两次渲染。

**缩放语义**：`scale = zoom / 100`，即 100% = PDF 点尺寸（Letter 612pt → 612px）。`fit-width` 填满阅读区但**上限 1400px**（原先是 900，导致 1920 屏幕上永远填不满）；`fit-page` 取宽高较小者。300% 时 612pt 页面 = 1836px，1920 屏幕上基本铺满。

**测试约定**：Playwright 截图统一 1920×1080 + `deviceScaleFactor: 1`，不要用 2 倍图判断大小。

**图标统一**：设置入口在书架顶栏和阅读器顶栏都用 `Settings2`（滑块造型），不要混用 `Settings`（齿轮）。

**追问上下文默认值**：默认「本段」（L1），可在设置里改；面板内的下拉只改当前线程，不回写设置。卡片本身始终是 L1。

### 文本层对齐修正（M3 期间，M5 复发过一次）

M5 加术语标记时踩到两个坑，都出在「文本层里多了 span」：

**坑一（选择器）**：`.textLayer :is(span, br)` 是**后代**选择器，包在文本层里的 `.term-mark` 也被套上 `position: absolute`，整段文字被抽出行内流 → 选区高亮整体右偏。改法是把它收成直接子元素 `.textLayer > :is(span, br)`，并对 `.term-mark` 显式写回 `position: static; color: inherit; white-space: inherit; transform: none`。**给文本层加任何 DOM 包裹时，先确认没有新的 span 吃到这条规则。**

**坑二（取证）**：`readPageText()` 用 `.textLayer span` 抓元素重建文本，标记 span 嵌在文本层 span 里，会被重复抓一遍 → 页面文本被污染 → 引用接地检查误判「未能在原文中定位这段引用」。修法是过滤 `el.closest('.term-mark')`。**任何从文本层读文本的地方，都要排除标记 span。**

### 文本层对齐修正（M3 原始记录）

pdf.js v6 用 `--scale-x` 把每个文本段拉伸到 PDF 的推进宽度，这个系数由 canvas `measureText` 估算。实测在本机（Chrome 142 / dpr 2）估算值偏大约 **7%**：24 页论文里整行文本层宽 626px，而真实推进宽度是 582px，于是选区高亮比字宽出去半句。

修法：`TextLayer` 渲染完成后，用浏览器真实排版宽度反算系数——`factor = item.width × scale / span.offsetWidth`，直接写回 `--scale-x`（偏差 <0.4% 时不动）。这样不依赖 pdf.js 的测量，缩放后每次重渲染都会重算。代价是文本层改用 `getTextContent()` 一次性取内容（原来是流式），首帧多几毫秒，换来选区与字形严格对齐。


| # | 里程碑 | 交付物 | 完成判据 |
|---|---|---|---|
| M0 | 骨架与设计系统 | Vite 工程、tokens.css、UI 基础组件、路由、i18n 骨架、llmProxy | 能跑起来；组件 demo 可见；`/api/providers` 返回两供应商 |
| M1 | 书架 + 导入 | DropZone、DocCard、IndexedDB、封面缩略图、删除/撤销 | 拖入 PDF 出现卡片，刷新后仍在 |
| M2 | 阅读器（PDF） | 连续滚动、虚拟化、文本层、缩放/跳页/目录、纸感滤镜、进度记忆 | 15 页论文流畅滚动；重开恢复位置 |
| M3 | 查词闭环 | 选区工具条、术语规范化、上下文抽取、P-EXPLAIN、流式卡片、留痕 | 选中→卡片 ≤ 3.5s；Esc 复位 |
| M4 | 面板与追问 | AI 面板、线程持久化、上下文分级、下钻、段落解析 | 追问可用；下钻面包屑正确 |
| M5 | 预扫描 + 词汇表 + 缓存 | P-SCAN、虚线下划线、hover 片、词汇表抽屉、导出、缓存命中 | hover 秒出；导出 Markdown 正确 |
| M6 | 文本模式 + 响应式 + 打磨 | MD/TXT 渲染、KaTeX、Shiki、移动端 Sheet、空/错状态、Debug 面板 | 移动端可完成"读+查+问"；指标达标 |

每完成一个里程碑我停下来给你看，不一次性丢出全部。

---

## 12. 验收清单

**阅读器**
- [ ] 拖入 PDF → 书架卡片出现封面、标题、页数；刷新后仍在
- [ ] 打开文档 → 恢复上次页码与滚动位置（误差 < 半页）
- [ ] 双击书架卡片标题可改名（Enter 保存 / Esc 取消 / 置空回退）；阅读器 TopBar 标题同样可改，两处同步，且重启后不被 metadata 覆盖
- [ ] 连续滚动流畅；快速滚过大范围不白屏、不跳高度
- [ ] 缩放 适宽/适页/50–200% 正确；缩放后位置不丢
- [ ] 跳页输入越界自动 clamp；目录点击定位准确；当前章节高亮
- [ ] PDF 米色滤镜开启时与整体配色协调；关闭后为纯白
- [ ] `⌘A` 全选、跨页选择、双栏选择不崩（允许不完美）
- [ ] MD 渲染：标题层级、列表、表格、代码块（高亮+复制）、公式（行内/块级）均正确
- [ ] TXT 正常分段；中文不乱码（含 GBK 回退）

**查词（核心）**
- [ ] 拖选单词 → 150ms 内出现工具条（位置正确，上下翻转正确）
- [ ] 双击单词 → 只出现工具条，**不**自动发起请求
- [ ] 双击时自动剥离首尾标点、连字符、`'s`
- [ ] `⌘E` 对选区生效
- [ ] 点「释义」→ 卡片流式渲染，结构正确（术语/全称/在此处/依据/要点）
- [ ] 依据段确实引用了原文句子
- [ ] 卡片 3–5 行内可读完，不出现大段百科
- [ ] `Esc` 关闭后滚动位置与视线原点不变
- [ ] 中文模式下解释为中文、术语保留英文；切 EN 后重查为英文
- [ ] 上下文不足时显示不确定块 + 两个候选可点
- [ ] 同词第二次查询与第一次结论一致（一致性注入生效）

**面板与追问**
- [ ] 卡片内输入追问 → 转为右侧面板并自动发送
- [ ] 面板浮出不挤压正文
- [ ] 追问自动采用 L2 上下文；可手动降到 L1
- [ ] 答案中的术语 pill 可点击 → 新线程 + 面包屑 `A › B`，返回保留父线程位置
- [ ] 流式中可停止；`Esc` 先停流后关面板
- [ ] 关面板后重开恢复线程
- [ ] 线程列表可切换、可清空

**预扫描 / 留痕 / 词汇表**
- [ ] 翻到新页 ≤ 5s 内出现灰色虚线候选（不超过 cap）
- [ ] hover 候选 → 220ms 后出现一行 gloss，不污染版面
- [ ] 点击候选 → 卡片（origin=scan）
- [ ] 解释过的术语变为珊瑚细下划线
- [ ] hover 已解释术语 → 立即（无请求）显示 gloss
- [ ] 词汇表按页分组、可搜索、可定位、可导出 Markdown
- [ ] 关闭扫描后所有标记消失、hover 失效

**段落解析**
- [ ] 选中 > 40 字符 → 主按钮变「解析这段难点」
- [ ] 输出概述 + 5–8 个术语 pill
- [ ] 点 pill 就地展开术语卡（深度 ≤ 1）

**鲁棒性**
- [ ] API 报错 → 卡片内联错误 + 重试/换模型
- [ ] 三个内置供应商（Mimo / Qwen / GLM）均能在下拉中看到，选中后请求打到正确的 URL（含 GLM 的 `/api/paas/v4` 不带 `/v1`）
- [ ] Key 未配置 → 明确引导到设置
- [ ] 扫描版 PDF → 可读，查词禁用并给出一次性提示
- [ ] 离线 → 可读 + 可看缓存释义，TopBar 状态点变灰
- [ ] 删除文档 → 文件/术语/对话/缓存全部清理（存储占用下降）

**体验指标**
- [ ] T-select ≤ 100ms；T-first-token p50 ≤ 1.3s（Mimo）/ ≤ 2.6s（Qwen）；T-card-done p50 ≤ 4s；T-cache-hit ≤ 80ms
- [ ] 推理模型把预算吃光时不出现空白卡片，而是给出可操作的错误提示
- [ ] 连续读 10 页不打开外部浏览器

**外观**
- [ ] 全局无纯白画布、无冷灰、无蓝色强调
- [ ] 珊瑚色仅出现在：主按钮、选中底色、留痕下划线、进度条、术语计数点
- [ ] 衬线仅用于内容标题与阅读正文，UI 全 Inter
- [ ] 无 emoji 图标；图标 stroke 1.5 统一
- [ ] 动效 ≤ 180ms，无弹跳、无弹窗式打断

---

## 13. 一期不做（Non-goals）

- OCR / 扫描版文字识别
- URL 导入（arXiv 链接、网页正文抽取）
- 多设备同步、账号体系
- RAG / 向量检索 / 全文问答（"这篇论文讲了什么"不在一期）
- EPUB / DOCX / HTML / LaTeX 等其他格式
- Anki / 生词本导出（仅导出 Markdown 词汇表）
- 手动高亮/批注工具（只有系统留痕）
- 深色模式
- 全文搜索、多文档检索
- 联网查证术语来源
- 对话分支、分享链接、协作

> C2 隐私：按你的决定，不做脱敏、不做本地模型，文档片段会发送至所选 provider。

---

## 14. 后续版本（方向，不在本 SPEC 范围）

1. **全文问答 / 章节总结**（分块 + 摘要树，非向量亦可）
2. **OCR**（`tesseract.js` 或本地服务），配合扫描版提示条
3. **URL / arXiv 导入**（PDF 直链 + 元信息抓取）
4. **导出 Anki / CSV**，术语复习（间隔重复）
5. **"看懂这张图"**（页面区域截图 + 多模态模型）
6. **对话分支、跨文档术语合并**（同一缩写在不同论文的不同义，形成"领域词典"）
7. **EPUB / DOCX / HTML**（抽象 `SourceAdapter`：`getText` / `locate` / `render`）
8. **深色模式**（独立 token 集；PDF 反色与图表冲突需单独设计）
9. **本地模型 / Ollama** provider 接入

---

## 附录 A · 提示词全文

> 变量用 `{{ }}`；`locale` = `zh` | `en`。中文模式 `{{langRule}}` = "用简体中文解释，但术语、缩写、方法名、专有名词一律保留英文原文，不要翻译"；英文模式 = "Explain in English; keep the technical term itself verbatim."

### A.0 通用系统提示（所有请求前置）

```
You are a reading assistant embedded in a PDF reader. A researcher is reading the document below and
hit a term they do not understand. Your ONLY job is to explain what the term means **at this exact
place in this document**, and get them back to reading immediately.

Hard rules:
1. Ground every claim in the provided context. Quote the original text verbatim when you cite it.
   Never fabricate a quotation. If you cannot find direct support, say so plainly.
2. Do NOT write an encyclopedia entry. No history, no "in recent years", no closing summaries,
   no restating the question. Prefer the shortest correct answer.
3. Respect the domain of this document. A term with several meanings must be resolved by the
   context, not by its most common meaning.
4. If the context is genuinely insufficient to decide, output ##UNSURE## and give exactly two
   candidate readings, each with what would disambiguate it. Do not guess silently.
5. Output ONLY the marker protocol described below. No preamble, no headings other than those
   markers, no code fences around the whole answer.
6. Language: {{langRule}}
7. Markdown is allowed INSIDE a section (bold, inline code, $math$). Never use # headings.

Document: {{docTitle}} ({{docKind}}, {{docLang}})
Section: {{sectionTitle}}
```

### A.1 P-SCAN（页级候选）

```
Task: list the terms on this page that a cross-domain reader is likely to get stuck on.

Criteria (be strict — a false mark is worse than a missed one):
- acronyms (2–12 capital letters), domain jargon, method names, symbol-heavy phrases,
  or non-obvious compound terms;
- skip: common words, author names, citation/figure numbers, units (ms, Hz), and anything the page
  itself defines inline with "i.e." / "—" / "(...)".
- Max {{scanMax}} items. Only include items you are >= 0.6 confident about.

For each item give a gloss of at most 12 words: the meaning AS USED ON THIS PAGE.

Return STRICT JSON only, no prose, no code fence:
[{"term":"SPAD","gloss":"single-photon avalanche diode","confidence":0.94}]

Page text:
"""{{pageText}}"""
```

### A.2 P-EXPLAIN（释义卡片）

```
Task: explain "{{term}}" as it is used in the passage below.

Output protocol (each marker starts a new line; omit any section you have nothing real to say):

##TERM## {{term}} | <full form / expansion, or leave empty>
##HERE## <1–2 sentences. What it means HERE. This is the answer the reader needs.>
##WHY## "<verbatim quote from the passage>" — <half a sentence on why that fixes the meaning>
##POINT## <essential detail that helps reading continue>        (0–3 lines, each its own ##POINT##)
##MECH## <only if a mechanism/formula is needed to follow the paper>    (optional, 1–3 sentences)
##ANALOGY## <only if it genuinely clarifies in one sentence>            (optional)
##ALT## <ONLY if this exact abbreviation/word has a very common meaning in a different field that
        the reader might wrongly import. One line, format: field = meaning>               (optional)
##REL## <2–4 related terms the reader may meet next, comma separated>    (optional)
##NOTERM## <if the selection is not actually a term (e.g. a verb, a name), explain it in one line
           and stop>                                                                    (optional)
##UNSURE## <if the context is insufficient: two candidates separated by " | ", plus what is
            missing>                                                                     (optional)

Style: dense and concrete. No filler. {{langRule}}

Passage (context):
"""{{context}}"""
```

### A.3 P-FOLLOWUP（追问）

```
You are continuing a conversation about "{{term}}" in this document. Answer the user's follow-up
using the context below. Be concise (<= 150 words unless a derivation is needed). Cite the original
text when it supports your answer. If something is not in the context, say so plainly (in Chinese
mode: "文章中没有直接说明") rather than inventing it.

Reuse the established explanation for this document:
{{establishedDefinition}}          (may be empty)

You may wrap any technical term in [[double brackets]] so the reader can drill into it — at most 4
terms, and only terms that genuinely need their own explanation.

Context (level {{level}}):
"""{{context}}"""

Conversation so far:
{{history}}
```

### A.4 P-SEGMENT（段落解析）

```
Task: help the reader understand this passage. Two parts.

##OVERVIEW## <2–3 sentences: what this passage is doing (claim / method / result / transition).
             Plain language, do not echo the jargon.>
##ITEM## <term> | <gloss of at most 12 words, as used here>       (5–8 lines, hardest first)

Order by "most likely to block reading" first. Do not include terms already defined in the passage.
{{langRule}}

Passage:
"""{{context}}"""
```

### A.5 输出示例（P-EXPLAIN，中文模式）

```
##TERM## SPAD | single-photon avalanche diode
##HERE## 单光子雪崩二极管。本文用它指探测器阵列中的单个像素单元，而非整块阵列模块。
##WHY## “由 SPAD 阵列采集光子飞行时间” —— 与“阵列”并列出现，说明 SPAD 是阵列的最小单元，下文再接 TCSPC 做计时。
##POINT## 工作在盖革模式：反向偏压高于击穿电压，单个光子即可触发雪崩电流
##POINT## 与标准 CMOS 工艺兼容，因此可以做成大面阵
##REL## APD, TCSPC, jitter, fill factor
```

---

## 附录 B · 交互速查表

| 你的动作 | 系统反应 | 层次 |
|---|---|---|
| 拖选文本 | 150ms 后浮出工具条（✦释义 / 解析这段 / ⎘） | 0 |
| 双击单词 | 同上（自动修正词边界，不自动查询） | 0 |
| `⌘E` | 对选区执行释义 / 段落解析 | 0 |
| 鼠标划过灰虚线术语 | 220ms 后弹出单行 gloss | 0 |
| 点灰虚线术语 | 释义卡片 | 1 |
| 点工具条「释义」 | 释义卡片（流式） | 1 |
| 卡片内输入追问 + Enter | 卡片升级为右侧面板并发送 | 2 |
| 点卡片 `⤢` | 内容移到右侧面板（不发送） | 2 |
| 点答案里的术语 pill | 新线程 + 面包屑下钻 | 2 |
| 面板 `←` | 返回父线程 | 2 |
| 面板上下文 chip | L1 / L2 / L3 切换（下一问生效） | 2 |
| 点面板 `⧉` | 线程列表（本文件内） | 2 |
| 选中长段落 → 解析这段 | 面板开启段落线程（概述 + 术语 pills） | 2 |
| 点珊瑚细下划线术语 | 卡片（缓存秒开）+「重新解释」 | 1 |
| hover 珊瑚细下划线术语 | 立即显示 gloss（无请求） | 0 |
| `Esc` | 停流 → 关卡片 → 关面板 → 关抽屉 | — |
| TopBar 中|EN | UI + 回答语言切换（缓存按语言分离） | 全局 |
| TopBar 模型下拉 | 下一请求换模型（缓存仍可命中，标注来源） | 全局 |
| ✦ 按钮 | 关闭/开启预扫描标记 | 全局 |

---

## 已确认事项（v1.1）

| # | 问题 | 决定 | 落地 |
|---|---|---|---|
| 1 | 文档重命名 | **支持**：默认取 PDF metadata，用户可双击就地改名，改名后不被 metadata 覆盖 | §4.2、§6.6、§8.1 `titleSource`、§12 验收 |
| 2 | 面板默认宽 420px | **先按 420px 做，原型看过再定**（代码中读 `settings.panelWidth`，随时可调） | §6.3.1、§4.4 |
| 3 | 提示文案语气 | **平实短句**（不堆术语、不卖萌、不客套） | §6.13 全部文案 |

### v1.1 变更摘要

- 供应商增加 **GLM**（`https://open.bigmodel.cn/api/paas/v4/`，`glm-4.7-flash`），并给出内置供应商表与 URL 规范化四步规则。
- `.env` 解析改为**键名大小写不敏感**（兼容 `Model_3` 这类写法）。
- 新增文档改名能力（书架卡片标题 + 阅读器 TopBar 标题，两处同步）。
- 慢响应时的「换模型」文案改为通用表述，不再硬编码 Qwen。

---

**审阅通过后，我将按 M0 → M6 逐里程碑实施，每个里程碑交付可运行版本供你验收。**
