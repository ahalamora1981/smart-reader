# Smart Reader

在论文里选中一个词，就地得到它**在这一段里的意思**——不开新标签页，不丢失阅读位置，追问可以继续往下钻。

Reading assistant for PDF / Markdown / plain text. Select a term, get its meaning *in this context*, without leaving the page.

- 产品与工程规格：[SPEC.md](./SPEC.md)
- 设计参考：[claude-DESIGN.md](./claude-DESIGN.md)

---

## 它解决什么

查词这件事有两个长期没被解决的小痛点：

1. **打断心流**。切标签页、输入、扫结果、切回来——三秒的查证变成三十秒的迷路。
2. **脱离语境查不准**。同一个词在论文里是行话，在通用词典里是另一回事。

所以这里的每一条设计约束都来自这两点：

| 原则 | 落到实现上 |
|---|---|
| **P1 零位移** | 释义浮层不挤压正文；关掉后滚动位置和视线原点一格不动 |
| **P2 上下文取证** | 答案必须引用原文句子作依据；上下文不够就明说「可能是 A 或 B」 |
| **P3 渐进变简单** | 默认只浮一条工具条，点「解释」才调用模型 |
| **P4 安静** | 默认界面几乎不存在，辅助信息低对比度 |
| **P5 可升级不求全** | 一期只做 PDF / MD / TXT，不做 OCR、同步、Anki 导出 |

## 功能

**阅读**
- PDF 连续滚动 + 虚拟化（只渲染视口附近 3 页），文本层可选中
- 缩放 50–300%、适应宽度 / 适应整页、**Ctrl / ⌘ + 滚轮缩放文档**（不缩放浏览器）
- 目录抽屉：多级书签、单节点折叠、一键全部展开/收起、当前章节高亮
- 页码直跳、进度记忆（同缩放用 `scrollTop`，换缩放用页内比例）
- 纸面纯白，可选纸感滤镜；扫描版 PDF 明确提示「无文本层」

**查词**
- 拖选或双击 → 浮出工具条 → 解释（`⌘E` / `Ctrl+E`）
- 释义卡片流式输出：术语、此处含义、为什么要提它、机制、类比、易混项、相关
- 上下文分级 L1 本段 / L2 本页 + 摘要 / L3 ±3 页，可随时切换
- 同一术语同一文档复用线程，卡片 → 右侧面板继续追问，答案里的术语可继续下钻（面包屑 `A › B`）

**预扫描 + 术语表**
- 停留 700ms 后扫描**当前页 ±1**（最多三页），每页只扫一次，结果落库复用
- 扫到的词以虚线下划线出现，悬停出释义片，点击升格为查过的词（实线）
- 术语表分两组（划过的词 / 预扫描的词）、Markdown 导出、清空
- 预扫描开关在阅读器顶栏；**打开要二次确认**（会花钱），关闭立即停

**其他**
- 中 / EN 切换，回答语言跟随界面；中文模式下术语保留英文原文
- 三家供应商并行健康检查（启动时自动跑，设置里可重测，10 秒超时判不可用）
- 书籍导入：PDF / MD / TXT 拖拽或选择，封面缩略图、重命名、删除 6 秒内可撤销、去重、配额检查

## 技术栈

Vite 6 · React 19 · TypeScript strict · Tailwind CSS 4 · Zustand · pdf.js · KaTeX · IndexedDB（`idb`）

设计系统全部走 token（暖米色画布 `#faf9f5`、珊瑚 `#cc785c`、纯白纸面），衬线展示字 + Inter + JetBrains Mono，图标统一 lucide-react stroke 1.5–1.9，动效 ≤180ms。**组件里不写十六进制颜色。**

## 运行

```bash
pnpm install
cp .env.example .env      # 填入你自己的 API Key
pnpm dev                  # http://127.0.0.1:5183
```

```bash
pnpm build                # typecheck + production build
pnpm preview              # http://127.0.0.1:4173
pnpm typecheck
```

需要 Node 20+ 与 pnpm。首次安装如果 esbuild 报 postinstall 被拦：`pnpm approve-builds --all`。

### 配置

`.env` 里最多配 9 家 OpenAI 兼容供应商，每家四个键（`n` = 1..9，键名大小写不敏感）：

```ini
PROVIDER_1="Mimo"
BASE_URL_1="https://api.xiaomimimo.com/v1/chat/completions"
API_KEY_1="sk-..."
MODEL_1="mimo-v2.6-flash"
```

`BASE_URL` 的规范化分四步：去尾斜杠 → 已含 `/chat/completions` 原样使用 → 以 `/v<数字>` 结尾补 `/chat/completions` → 其余补 `/v1/chat/completions`。缺 `PROVIDER_n` / `BASE_URL_n` / `API_KEY_n` 任一项的段落会被跳过，所以只配一家也能跑。

**Key 不会进前端包**：`server/llmProxy.ts` 是一个 Vite 插件，在 Node 侧持有 Key、转发请求、把 SSE 原样流回浏览器，同时规避 CORS。改完 `.env` 需重启 dev server。

## 架构

```
server/llmProxy.ts              Vite 插件：供应商配置 + SSE 转发（Key 留在 Node）
server/pdfAssets.ts             Vite 插件：dev/preview 供 /pdfjs-assets/*，build 时复制进 dist
src/design/index.css            设计 token（@theme）与全局样式
src/components/ui/              基础组件（Button / Modal / Toggle / Segmented / Toast…）
src/components/shell/           顶栏、语言、供应商、设置、健康检查
src/components/pdf/             页面槽位、canvas 渲染、文本层对齐、术语标记
src/components/lookup/          选区工具条、hover 释义片、释义卡片（绝对定位在滚动容器内）
src/components/ai/              右侧 AI 面板：线程、追问、下钻、清空
src/components/glossary/        术语表面板
src/lib/llm/                    SSE 客户端、provider hook、token 预算
src/lib/lookup/                 规范化、上下文抽取、提示词、解析（流式标记 + 扫描 JSON）
src/lib/scan/                   marks.ts（不改几何的内联标记）、扫描队列
src/lib/store/                  zustand：docs / reader / lookup / chat / scan / terms / settings
src/lib/db/                     IndexedDB 仓储层
src/lib/i18n/                   中英文案
src/pages/                      LibraryPage / ReaderPage / DesignPage
```

### 数据

IndexedDB `smart-reader` **v3**，增量升级、不重建库：

| store | key | 索引 |
|---|---|---|
| `docs` | `id` | `lastOpenedAt` |
| `files` | `docId` | — |
| `kv` | — | — |
| `terms` | `docId + key` | `docKey`(unique) / `docId` |
| `explains` | `cacheKey`（文档+词+上下文+语言+供应商） | `cacheKey`(unique) |
| `scans` | `[docId, pageNo, locale, providerId]` | `docId` |
| `conversations` | `id` | `docId` / `updatedAt` |

### 流式协议

模型按行内标记组织答案，前端边流边解析，先出术语和「此处含义」，其余段落陆续补上：

```
##TERM## ##HERE## ##WHY## ##POINT## ##MECH## ##ANALOGY##
##ALT## ##REL## ##NOTERM## ##UNSURE## ##OVERVIEW## ##ITEM## ##CORRECTION##
```

预扫描走另一条路：要求严格 JSON，confidence ≥ 0.6，去重后最多 10 条。

## 快捷键

| | |
|---|---|
| `⌘E` / `Ctrl+E` | 解释当前选区 |
| `Esc` | 逐层关闭：卡片 → 面板 → 抽屉 |
| `⌘+` / `⌘-` / `⌘0` | 缩放（浏览器级，网页无法拦截；滚轮缩放请用 Ctrl+滚轮） |

## 进度

| | 状态 |
|---|---|
| M0 骨架与设计系统 | ✅ |
| M1 书架 + 导入 | ✅ |
| M2 PDF 阅读器 | ✅ |
| M3 查词闭环 | ✅ |
| M4 面板与追问 | ✅ |
| M5 预扫描 + 术语表 | ✅ |
| M6 文本模式 + 打磨 | 进行中：KaTeX 已接入，MD/TXT 渲染、移动端收尾、Debug 面板待做 |

## 已知限制

- 一期不做 OCR：扫描版 PDF 只有提示，没有文本层。
- 推理模型的思考 token 计入 `max_tokens`（预算见 `src/lib/llm/budgets.ts`）；`finish_reason=length` 且无正文时会明确报错，而不是渲染空卡片。
- 供应商限流（如 429）会把原始错误透传到界面。
- 移动端可用但未做专门的信息架构优化，桌面 1920 为主要目标。
