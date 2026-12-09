import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  BookMarked,
  ChevronDown,
  ChevronRight,
  Copy,
  ListTree,
  Minus,
  Plus,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { AiPanel } from '../components/ai/AiPanel';
import type { Conversation } from '../types/models';
import { ExplainCard, TermPill, type ExplainCardState } from '../components/lookup/ExplainCard';
import { GlossTip } from '../components/lookup/GlossTip';
import { SelectionToolbar } from '../components/lookup/SelectionToolbar';
import { BrandMark } from '../components/shell/BrandMark';
import { Button } from '../components/ui/Button';
import { IconButton } from '../components/ui/IconButton';
import { Pill } from '../components/ui/Pill';
import { Segmented } from '../components/ui/Segmented';
import { Toggle } from '../components/ui/Toggle';
import { cn } from '../lib/utils';

function Section({
  n,
  title,
  desc,
  children,
}: {
  n: string;
  title: string;
  desc?: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-20 first:mt-0">
      <div className="border-t border-hairline pt-6">
        <div className="flex items-baseline gap-4">
          <span className="font-mono text-[10.5px] text-muted-soft">{n}</span>
          <div>
            <h2 className="font-display text-[26px] leading-tight tracking-[-0.012em] text-ink">{title}</h2>
            {desc && <p className="mt-2 max-w-[620px] text-[13px] leading-[1.65] text-muted">{desc}</p>}
          </div>
        </div>
      </div>
      <div className="mt-7">{children}</div>
    </section>
  );
}

function GroupLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-soft">{children}</p>
  );
}

const swatches = [
  { name: 'canvas', value: '#faf9f5', note: '页面地板' },
  { name: 'surface-soft', value: '#f5f0e8', note: '阅读区背景' },
  { name: 'surface-card', value: '#efe9de', note: '书架卡片' },
  { name: 'paper', value: '#fdfbf5', note: 'PDF 纸面' },
  { name: 'hairline', value: '#e6dfd8', note: '分隔线' },
  { name: 'surface-dark', value: '#181715', note: '代码块' },
  { name: 'ink', value: '#141413', note: '主文字' },
  { name: 'body', value: '#3d3d3a', note: '正文' },
  { name: 'muted', value: '#6c6a64', note: '次要' },
  { name: 'muted-soft', value: '#8e8b82', note: '说明' },
  { name: 'primary', value: '#cc785c', note: '珊瑚 · 唯一强调' },
  { name: 'primary-active', value: '#a9583e', note: '按下态' },
];

const types = [
  { token: 'display-xl · 64 / -1.5', cls: 'font-display text-[56px] leading-[1.05] tracking-[-0.022em]', sample: '不离开原文' },
  { token: 'display-lg · 48 / -1', cls: 'font-display text-[40px] leading-[1.1] tracking-[-0.018em]', sample: '把文献放进来' },
  { token: 'display-md · 36 / -0.5', cls: 'font-display text-[30px] leading-[1.15] tracking-[-0.014em]', sample: '术语在这里被解释' },
  { token: 'display-sm · 28 / -0.3', cls: 'font-display text-[25px] leading-[1.2] tracking-[-0.01em]', sample: 'SPAD' },
  { token: 'title-lg · 22 / 500', cls: 'text-[21px] font-medium leading-[1.3] tracking-[-0.01em] text-ink', sample: '在此处的含义' },
  { token: 'body-md · 16 / 400', cls: 'text-[16px] leading-[1.55] text-body', sample: '单光子雪崩二极管，本文用它指探测器阵列中的单个像素单元。' },
  { token: 'body-sm · 14 / 400', cls: 'text-[14px] leading-[1.55] text-body', sample: '与标准 CMOS 工艺兼容，因此可以做成大面阵。' },
  { token: 'caption · 13 / 500', cls: 'text-[13px] font-medium leading-[1.4] text-body', sample: 'PDF · 15 页 · 12 个术语' },
  { token: 'caption-uppercase · 12 / 1.5', cls: 'text-[11px] font-medium uppercase leading-[1.4] tracking-[0.16em] text-muted-soft', sample: '在此处' },
  { token: 'code · 14', cls: 'font-mono text-[13px] leading-[1.6] text-body', sample: 'mimo-v2.6-flash · 900ms · 1.4k chars' },
  { token: 'reading · Source Serif 19 / 1.75', cls: 'font-reading text-[17px] leading-[1.75] text-body', sample: 'Direct time-of-flight imaging relies on SPAD detectors that resolve photon arrival times at picosecond resolution.' },
];

function MockCover() {
  return (
    <div className="relative h-[150px] w-full overflow-hidden rounded-[7px] border border-hairline bg-paper">
      <div className="absolute inset-x-5 top-6">
        <div className="h-[3px] w-[72%] rounded-full bg-ink/20" />
        <div className="mt-2 h-[2px] w-[38%] rounded-full bg-hairline-strong" />
        <div className="mt-4 space-y-[6px]">
          <div className="h-[2px] w-full rounded-full bg-hairline-strong/60" />
          <div className="h-[2px] w-[94%] rounded-full bg-hairline-strong/60" />
          <div className="h-[2px] w-[88%] rounded-full bg-hairline-strong/60" />
          <div className="flex items-center gap-1">
            <div className="h-[2px] w-[32%] rounded-full bg-hairline-strong/60" />
            <div className="h-[2px] w-[14%] rounded-full bg-primary/50" />
            <div className="h-[2px] w-[26%] rounded-full bg-hairline-strong/60" />
          </div>
          <div className="h-[2px] w-[76%] rounded-full bg-hairline-strong/60" />
          <div className="h-[2px] w-[92%] rounded-full bg-hairline-strong/60" />
        </div>
      </div>
    </div>
  );
}

function MockDocCard({
  title,
  meta,
  progress,
  page,
  terms,
}: {
  title: string;
  meta: string;
  progress: number;
  page: string;
  terms: number;
}) {
  return (
    <div className="group w-full rounded-lg bg-surface-card p-4 transition-colors duration-150 hover:bg-surface-cream">
      <MockCover />
      <p className="mt-3.5 line-clamp-2 font-display text-[15.5px] leading-[1.25] tracking-[-0.005em] text-ink">
        {title}
      </p>
      <p className="mt-1 text-[11.5px] text-muted">{meta}</p>
      <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-canvas">
        <div className="h-full rounded-full bg-primary/80" style={{ width: String(progress) + '%' }} />
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
        <span>{page}</span>
        <span className="flex items-center gap-1.5">
          {terms} 个术语
          <ChevronRight size={11} className="text-muted-soft" />
        </span>
      </div>
    </div>
  );
}

function NoteList({ items }: { items: Array<[string, string]> }) {
  return (
    <ul className="space-y-3">
      {items.map(([title, desc]) => (
        <li key={title} className="border-l border-hairline pl-3.5">
          <p className="text-[12.5px] font-medium text-ink">{title}</p>
          <p className="mt-1 text-[11.5px] leading-[1.6] text-muted">{desc}</p>
        </li>
      ))}
    </ul>
  );
}

function PaperMock() {
  return (
    <div className="relative w-full max-w-[520px] rounded-[6px] bg-paper px-8 py-9 shadow-page">
      <p className="font-display text-[17px] leading-[1.2] tracking-[-0.012em] text-ink">
        Single-photon 3D imaging with a SPAD array
      </p>
      <p className="mt-1.5 text-[9.5px] text-muted">A. Researcher, B. Colleague · Institute of Optics</p>

      <p className="mt-3.5 text-[9px] font-medium uppercase tracking-[0.16em] text-muted-soft">Abstract</p>
      <p className="mt-1 font-reading text-[10.5px] leading-[1.85] text-body">
        We present a compact direct time-of-flight sensor in which every pixel combines a{' '}
        <span className="mark-scan">SPAD</span> with in-pixel timing circuitry, achieving
        sub-centimetre depth resolution at video rate.
      </p>

      <p className="mt-3 text-[9px] font-medium uppercase tracking-[0.16em] text-muted-soft">1 · Introduction</p>
      <p className="mt-1 font-reading text-[10.5px] leading-[1.85] text-body">
        Direct time-of-flight imaging relies on <span className="mark-known">SPAD</span> detectors that
        resolve <span className="bg-primary/20">photon arrival times</span> at picosecond resolution. Each
        pixel is paired with <span className="mark-scan">TCSPC</span> electronics, so that the histogram of
        arrival times can be accumulated on chip rather than in an external rack.
      </p>
      <p className="mt-2 font-reading text-[10.5px] leading-[1.85] text-body">
        Two non-idealities dominate at high count rates: <span className="mark-scan">afterpulsing</span>,
        which inflates the measured lifetime, and <span className="mark-scan">pile-up</span>, which biases
        the histogram toward early photons.
      </p>

      <div className="mt-4 rounded-[4px] border border-hairline-soft bg-surface-soft/60 px-3 py-2">
        <p className="font-mono text-[9px] leading-[1.6] text-muted">
          Fig. 3 — depth error vs. photon flux (simulated)
        </p>
      </div>
    </div>
  );
}

const demoConversation: Conversation = {
  id: 'c_demo',
  docId: 'demo',
  key: 'afterpulsing',
  kind: 'drilldown',
  title: 'afterpulsing',
  parentId: 'c_demo_parent',
  anchor: {
    term: 'afterpulsing',
    expansion: 'after-pulse noise',
    here: '探测器在触发一次雪崩后，因缺陷能级释放载流子而出现的二次假计数，会把测得的寿命拉长。',
    quote: 'afterpulsing, which inflates the measured lifetime',
    pageNo: 2,
    sentence: '',
    paragraph: '',
    sectionTitle: '1 Introduction',
  },
  messages: [
    { id: 'm1', role: 'user', content: '为什么它会把寿命拉长，而不是缩短？', createdAt: 0, status: 'done' },
    {
      id: 'm2',
      role: 'assistant',
      content:
        '因为它制造的是「额外的晚到光子」。直方图里真正的信号峰在 t=0 附近，而 afterpulse 落在峰后几十到几百纳秒，被当作真实到达时间统计进去，指数拟合的斜率变缓，τ 就偏大。这也是为什么文中要设 20 ns 的 hold-off——把这段窗口直接丢掉。',
      createdAt: 0,
      status: 'done',
    },
  ],
  contextLevel: 2,
  createdAt: 0,
  updatedAt: 0,
};

const demoExplain: ExplainCardState = {
  status: 'done',
  intent: {
    docId: 'demo',
    docTitle: 'Single-photon 3D imaging with a SPAD array',
    docKind: 'pdf',
    term: 'SPAD',
    key: 'spad',
    rawSelection: 'SPAD',
    pageNo: 3,
    sentence: 'Each pixel pairs a SPAD with in-pixel timing circuitry.',
    paragraph: '',
    sectionTitle: '2 Method',
    rect: { x: 0, y: 0, w: 0, h: 0 },
    origin: 'select',
  },
  parsed: {
    hasMarkers: true,
    whyQuote: '由 SPAD 阵列采集光子飞行时间',
    whyNote: '与「阵列」并列出现，说明 SPAD 是阵列的最小单元；下文再接 TCSPC 做计时。',
    sections: {
      term: { name: 'SPAD', expansion: 'single-photon avalanche diode' },
      here: '单光子雪崩二极管。本文用它指探测器阵列中的单个像素单元，而非整块阵列模块。',
      why: '',
      points: [
        '工作在盖革模式：反向偏压高于击穿电压，单个光子即可触发雪崩电流',
        '与标准 CMOS 工艺兼容，因此可以做成大面阵',
      ],
      mech: '偏压超过击穿电压后，耗尽区电场足以让单个载流子引发碰撞电离链，从而把一次光子事件放大成宏观电流脉冲。',
      analogy: '像一个「一旦有人敲门，整栋楼同时开灯」的开关。',
      alt: '若在生物学语境中，SPAD 也可能指 spinach-associated protein，但本文不适用。',
      rel: ['APD', 'TCSPC', 'jitter'],
      items: [],
    },
  },
  error: null,
  ungrounded: false,
  cachedAt: null,
  priorAt: null,
};

export function DesignPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/92 backdrop-blur-[6px]">
        <div className="mx-auto flex h-14 max-w-[1080px] items-center justify-between px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[12.5px] text-muted transition-colors duration-150 hover:text-ink"
            >
              <ArrowLeft size={13} strokeWidth={1.8} />
              书架
            </Link>
            <span className="h-3.5 w-px bg-hairline" />
            <span className="flex items-center gap-2 text-[12.5px] text-body">
              <BrandMark size={13} />
              设计系统
            </span>
          </div>
          <span className="font-mono text-[10.5px] text-muted-soft">M0 · v1.1</span>
        </div>
      </header>

      <main className="mx-auto max-w-[1080px] px-6 pb-40 pt-16 lg:px-8">
        <div className="max-w-[620px]">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted-soft">
            Design system · M0
          </p>
          <h1 className="mt-4 text-balance font-display text-[34px] leading-[1.08] tracking-[-0.022em] text-ink sm:text-[44px]">
            一块安静的纸
          </h1>
          <p className="mt-4 font-reading text-[16.5px] leading-[1.75] text-body">
            界面学自暖米色的编辑排版：珊瑚色只出现在必须被看见的地方，衬线只用于内容，其余一切退到纸的背后。
            下面每一块都是真实组件，不是图片。
          </p>
        </div>

        <div className="mt-16">
          <Section n="01" title="画布与色彩" desc="三档米色表面 + 一档深色（只给代码）；珊瑚是唯一强调色，克制到近乎吝啬。">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {swatches.map((swatch) => (
                <div key={swatch.name}>
                  <div
                    className="h-[62px] w-full rounded-[7px] border border-hairline/70"
                    style={{ backgroundColor: swatch.value }}
                  />
                  <p className="mt-2 font-mono text-[11px] text-body">{swatch.name}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-muted-soft">
                    {swatch.value} · {swatch.note}
                  </p>
                </div>
              ))}
            </div>
          </Section>

          <Section n="02" title="字体与层级" desc="Newsreader 做展示标题，Source Serif 做阅读正文，Inter 只做界面。字距为负是这套字的性格。">
            <div className="divide-y divide-hairline-soft">
              {types.map((type) => (
                <div key={type.token} className="flex flex-col gap-1.5 py-4 sm:flex-row sm:items-baseline sm:gap-8">
                  <span className="w-[220px] shrink-0 font-mono text-[10px] text-muted-soft">{type.token}</span>
                  <span className={type.cls}>{type.sample}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section n="03" title="控件" desc="高度只有 28 / 32 / 40 三档；圆角只到 8px；不使用阴影表达层级，改用表面色。">
            <div className="rounded-xl border border-hairline p-6">
              <GroupLabel>按钮</GroupLabel>
              <div className="flex flex-wrap items-center gap-3">
                <Button>释义</Button>
                <Button variant="secondary">复制</Button>
                <Button variant="ghost">取消</Button>
                <Button size="sm">解析这段</Button>
                <Button size="sm" variant="secondary">
                  重新解释
                </Button>
                <Button disabled>不可用</Button>
                <div className="flex items-center gap-3 rounded-lg bg-surface-dark px-4 py-2.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-on-dark-soft">
                    on dark
                  </span>
                  <Button variant="onDark" size="sm">
                    代码块内
                  </Button>
                </div>
              </div>

              <div className="mt-7">
                <GroupLabel>输入与选择</GroupLabel>
                <div className="flex flex-wrap items-center gap-4">
                  <Segmented
                    value="fit"
                    onChange={() => {}}
                    items={[
                      { value: 'fit', label: '适宽' },
                      { value: 'page', label: '适页' },
                      { value: '100', label: '100%' },
                    ]}
                  />
                  <Segmented
                    size="sm"
                    value="zh"
                    onChange={() => {}}
                    items={[
                      { value: 'zh', label: '中' },
                      { value: 'en', label: 'EN' },
                    ]}
                  />
                  <span className="inline-flex h-8 items-center gap-2 rounded-[6px] border border-hairline bg-canvas px-2.5 text-[12.5px] text-body">
                    <span className="h-[5px] w-[5px] rounded-full bg-success" />
                    Mimo
                    <ChevronDown size={13} className="text-muted-soft" />
                  </span>
                  <div className="flex items-center gap-2 rounded-[8px] border border-hairline bg-canvas px-2.5 py-1.5">
                    <input
                      placeholder="追问…（如：和 APD 有什么区别？）"
                      className="w-[240px] bg-transparent text-[13px] text-ink placeholder:text-muted-soft focus:outline-none"
                    />
                    <button className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-on-primary">
                      <ArrowUp size={13} strokeWidth={2.2} />
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <Toggle checked onChange={() => {}} />
                    <Toggle checked={false} onChange={() => {}} />
                  </div>
                </div>
              </div>

              <div className="mt-7">
                <GroupLabel>标记与图标</GroupLabel>
                <div className="flex flex-wrap items-center gap-3">
                  <Pill>term</Pill>
                  <Pill variant="coral">NEW</Pill>
                  <Pill variant="outline">APD</Pill>
                  <span className="inline-flex items-center gap-1">
                    <IconButton bordered size={28} aria-label="copy">
                      <Copy size={13} strokeWidth={1.8} />
                    </IconButton>
                    <IconButton size={28} aria-label="settings">
                      <Settings size={14} strokeWidth={1.7} />
                    </IconButton>
                  </span>
                  <span className="font-reading text-[14px] text-body">
                    标记：<span className="mark-scan">候选术语</span> ·{' '}
                    <span className="mark-known">已解释</span>
                  </span>
                </div>
              </div>
            </div>
          </Section>

          <Section n="04" title="书架卡片" desc="封面用真实首屏缩略图；进度是一条 2px 的珊瑚线，不抢标题。">
            <div className="grid max-w-[620px] gap-4 sm:grid-cols-2">
              <MockDocCard
                title="Single-photon 3D imaging with a SPAD array"
                meta="PDF · 15 页"
                progress={68}
                page="第 10 页"
                terms={12}
              />
              <MockDocCard
                title="Attention Is All You Need"
                meta="PDF · 11 页"
                progress={22}
                page="第 3 页"
                terms={4}
              />
            </div>
          </Section>

          <Section
            n="05"
            title="阅读面"
            desc="页面默认适宽但封顶 900px，两侧留白给浮层用。候选术语是灰色虚线，解释过的是珊瑚细实线——两者都不加底色，不破坏论文原貌。"
          >
            <div className="overflow-hidden rounded-xl border border-hairline bg-surface-soft">
              <div className="flex h-14 items-center justify-between gap-4 border-b border-hairline bg-canvas px-3">
                <div className="flex min-w-0 items-center gap-1">
                  <IconButton size={28} aria-label="back">
                    <ArrowLeft size={14} strokeWidth={1.8} />
                  </IconButton>
                  <span className="truncate font-display text-[14.5px] tracking-[-0.008em] text-ink">
                    Single-photon 3D imaging with a SPAD array
                  </span>
                </div>
                <div className="hidden shrink-0 items-center gap-1.5 md:flex">
                  <span className="font-mono text-[11px] text-muted">P 12 / 34</span>
                  <span className="mx-1.5 h-4 w-px bg-hairline" />
                  <IconButton size={22} aria-label="zoom out">
                    <Minus size={12} strokeWidth={2} />
                  </IconButton>
                  <span className="font-mono text-[11px] text-muted">100%</span>
                  <IconButton size={22} aria-label="zoom in">
                    <Plus size={12} strokeWidth={2} />
                  </IconButton>
                  <span className="mx-1.5 h-4 w-px bg-hairline" />
                  <IconButton size={24} aria-label="outline">
                    <ListTree size={14} strokeWidth={1.7} />
                  </IconButton>
                  <IconButton size={24} className="text-primary" aria-label="scan">
                    <Sparkles size={14} strokeWidth={1.8} />
                  </IconButton>
                  <IconButton size={24} aria-label="glossary">
                    <BookMarked size={14} strokeWidth={1.7} />
                  </IconButton>
                  <span className="mx-1.5 h-4 w-px bg-hairline" />
                  <Segmented
                    size="sm"
                    value="zh"
                    onChange={() => {}}
                    items={[
                      { value: 'zh', label: '中' },
                      { value: 'en', label: 'EN' },
                    ]}
                  />
                  <span className="ml-1.5 inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-hairline bg-canvas px-2 text-[11.5px] text-body">
                    <span className="h-[5px] w-[5px] rounded-full bg-success" />
                    Mimo
                    <ChevronDown size={11} className="text-muted-soft" />
                  </span>
                </div>
              </div>

              <div className="relative flex justify-center px-6 py-10">
                <PaperMock />
                <div className="absolute right-[6%] top-[18%] hidden xl:block">
                  <GlossTip term="TCSPC" gloss="time-correlated single photon counting" />
                </div>
                <div className="absolute bottom-[14%] left-[6%] hidden lg:block">
                  <SelectionToolbar inline onExplain={() => {}} onCopy={() => {}} />
                </div>
              </div>
            </div>
          </Section>

          <Section n="06" title="释义卡片" desc="360–400px，3–5 行读完；「依据」是硬性字段，模型没引用原文时这里会亮出警告而不是假装有据。">
            <div className="flex flex-wrap items-start gap-10">
              <ExplainCard
                inline
                state={demoExplain}
              />
              <div className="max-w-[300px] pt-1">
                <NoteList
                  items={[
                    ['流式', '先出「在此处」，要点逐条落下；未到达的段落不占位，卡片不会跳动。'],
                    ['缓存命中', '秒开完整内容，头部标出生成时间，并给一个「重新解释」。'],
                    ['上下文不足', '换成黄线的候选块：「可能是 X 或 Y」，每个候选可点。'],
                    ['关闭', 'Esc 收起，滚动位置与视线原点完全不动。'],
                  ]}
                />
              </div>
            </div>
          </Section>

          <Section n="07" title="AI 面板" desc="浮在右侧、不挤压正文。助手回答不画气泡——这是阅读界面，不是聊天软件。答案里的术语可以点开下钻。">
            <div className="flex flex-wrap items-start gap-10">
              <AiPanel
                inline
                conversation={demoConversation}
                breadcrumb={['SPAD', 'afterpulsing']}
                streaming={false}
                error={null}
                onAsk={() => {}}
                onBack={() => {}}
                onClose={() => {}}
                onDrilldown={() => {}}
                onLevel={() => {}}
                onRetry={() => {}}
                onClear={() => {}}
              />
              <div className="max-w-[300px] pt-1">
                <NoteList
                  items={[
                    ['上下文', '追问默认带「本页 + 摘要 + 术语表」，可一键降到本段或升到 ±3 页。'],
                    ['下钻', '点答案里的术语 → 新线程，面包屑 SPAD › afterpulsing，返回保留位置。'],
                    ['持久化', '线程随文档存本地，关掉浏览器再打开仍在。'],
                    ['停止', 'Esc 先停流，再按一次才关面板。'],
                  ]}
                />
              </div>
            </div>
          </Section>

          <Section n="08" title="词汇表" desc="每篇文档自动积累。按页分组、可搜索、可导出 Markdown——读完一篇，这篇就不再难。">
            <div className="w-[340px] overflow-hidden rounded-xl border border-hairline bg-canvas shadow-card">
              <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                <span className="flex items-center gap-2 text-[13px] font-medium text-ink">
                  术语
                  <span className="rounded-full bg-surface-card px-1.5 py-[1px] font-mono text-[10px] text-muted">
                    12
                  </span>
                </span>
                <IconButton size={24} aria-label="close">
                  <X size={13} strokeWidth={1.9} />
                </IconButton>
              </div>

              <div className="px-3 pt-3">
                <input
                  placeholder="搜索术语或释义…"
                  className="w-full rounded-[6px] border border-hairline bg-canvas px-2.5 py-1.5 text-[12px] text-ink placeholder:text-muted-soft focus:border-primary/40 focus:outline-none"
                />
              </div>

              <div className="px-3 py-3">
                {[
                  {
                    page: '第 3 页',
                    rows: [
                      ['SPAD', 'single-photon avalanche diode', '单光子雪崩二极管…', 2],
                      ['TCSPC', 'time-correlated single photon…', '时间相关单光子计数…', 1],
                    ],
                  },
                  {
                    page: '第 12 页',
                    rows: [
                      ['PDE', 'photon detection efficiency', '光子探测效率…', 1],
                      ['afterpulsing', 'afterpulse noise', '后脉冲：被俘获载流子延迟…', 3],
                    ],
                  },
                ].map((group) => (
                  <div key={group.page} className="mb-3 last:mb-0">
                    <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-soft">
                      {group.page}
                    </p>
                    <div className="space-y-0.5">
                      {group.rows.map(([term, expansion, definition, count]) => (
                        <button
                          key={String(term)}
                          className="flex w-full items-start gap-2 rounded-[6px] px-1.5 py-1.5 text-left transition-colors duration-150 hover:bg-surface-soft"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline gap-1.5">
                              <span className="text-[12.5px] font-medium text-ink">{term}</span>
                              <span className="truncate text-[10.5px] text-muted-soft">{expansion}</span>
                            </span>
                            <span className="mt-0.5 block truncate text-[11.5px] text-muted">{definition}</span>
                          </span>
                          <span className="mt-[3px] shrink-0 font-mono text-[10px] text-muted-soft">
                            {count}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-hairline px-3 py-2.5">
                <button className="w-full rounded-[6px] border border-hairline py-1.5 text-[12px] text-body transition-colors duration-150 hover:bg-surface-soft">
                  导出 Markdown
                </button>
              </div>
            </div>
          </Section>
        </div>

        <footer className="mt-24 flex items-center justify-between border-t border-hairline pt-6">
          <p className="font-mono text-[10.5px] text-muted-soft">
            Smart Reader · design system v1.1 · M0 skeleton
          </p>
          <Link to="/" className="text-[12.5px] text-primary underline-offset-4 hover:underline">
            返回书架
          </Link>
        </footer>
      </main>
    </div>
  );
}
