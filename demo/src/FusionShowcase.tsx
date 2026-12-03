import { computed, defineComponent, h, onMounted, ref, useId } from 'vue';
import { Button, Glass, Modal, SearchField, SegmentedControl, Toolbar } from 'liquid-ui';

/** The shared Fusion example for the web gallery and the native app.
 * Keep its presentation in ../fusion.css and its controls in LiquidUI.
 * h() deliberately keeps this entry usable by both esbuild and the Vue SFC app.
 */
type Study = {
  id: string;
  title: string;
  category: string;
  description: string;
  motif: 'arch' | 'tiles' | 'orbit' | 'fold' | 'window' | 'wave';
  colors: [string, string, string];
};

const studies: Study[] = [
  { id: 'tidal', title: '潮汐之间', category: '孔雀釉 · 色彩', motif: 'arch', colors: ['#176B65', '#A1C7BA', '#E9E4D7'], description: '从潮水退去后的石滩取色。深釉绿把视线收拢，海盐白留下呼吸，淡青连接两者。适合需要安静层次的阅读与记录界面。' },
  { id: 'sunroom', title: '午后暖房', category: '赭石 · 光影', motif: 'window', colors: ['#B18444', '#E3CAA0', '#F3EBDD'], description: '窗边的光落在浅色陶土上，留下清晰而温暖的轮廓。用低饱和的金色点亮重点，保留大面积的纸白。' },
  { id: 'terracotta', title: '窑火余温', category: '朱砂 · 材质', motif: 'tiles', colors: ['#A75443', '#DCA58A', '#EDE2D2'], description: '大小不同的陶片在砖缝中形成节奏。朱砂只占一小块，柔和的陶粉与暖石色承担主要面积。' },
  { id: 'moonstone', title: '月下石园', category: '青金 · 构图', motif: 'orbit', colors: ['#485C78', '#ADB6C1', '#E7E4DC'], description: '圆与直线在有限的空间里相遇。青金色建立重心，灰蓝色过渡，留白让每一个形状都有自己的位置。' },
  { id: 'paperfold', title: '纸上山谷', category: '橄榄 · 结构', motif: 'fold', colors: ['#657256', '#A6B097', '#EAE8DC'], description: '折纸的斜面把平面分成近景与远景。橄榄绿适合持续阅读，清楚的折线可以成为内容分组的边界。' },
  { id: 'violethour', title: '暮色流线', category: '紫晶 · 节奏', motif: 'wave', colors: ['#79627F', '#BAA8BE', '#EEE5E8'], description: '层叠的曲线像傍晚的云。紫晶和浅雾紫之间保持足够的明度差，让柔和的形状依然容易分辨。' },
];

const savedKey = 'tessera-fusion-saved-v1';
const knownIds = new Set(studies.map((study) => study.id));

// An original, self-contained vector backdrop. No network fetch, external font,
// or cross-origin image can taint the glass's canvas when the example is reused.
const backdrop = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><defs><linearGradient id="p" x2="1" y2="1"><stop stop-color="#C3D5C5"/><stop offset="1" stop-color="#8FB7AA"/></linearGradient><linearGradient id="g" x2="1" y2="1"><stop stop-color="#317C70"/><stop offset="1" stop-color="#13584F"/></linearGradient></defs><rect width="640" height="480" fill="#EAE5D9"/><path d="M380 0H640V480H380Z" fill="#D3B687"/><path d="M-44 320V143a163 163 0 0 1 326 0v337H-44Z" fill="url(#p)"/><path d="M122 480V235a155 155 0 0 1 310 0v245Z" fill="url(#g)"/><path d="M400 480V326a114 114 0 0 1 228 0v154Z" fill="#ECE7D9"/><path d="M482 480V352a55 55 0 0 1 110 0v128Z" fill="#B97B5D"/><circle cx="487" cy="105" r="53" fill="#F3ECD9"/><path d="M0 392H640M380 0V480" stroke="#FCFAF5" stroke-opacity=".5" stroke-width="2"/></svg>`);

function symbol(kind: 'bookmark' | 'saved' | 'grid' | 'list' | 'arrow') {
  const shared = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' };
  if (kind === 'grid') return h('svg', shared, [h('rect', { x: 4, y: 4, width: 6, height: 6, rx: 1.5 }), h('rect', { x: 14, y: 4, width: 6, height: 6, rx: 1.5 }), h('rect', { x: 4, y: 14, width: 6, height: 6, rx: 1.5 }), h('rect', { x: 14, y: 14, width: 6, height: 6, rx: 1.5 })]);
  if (kind === 'list') return h('svg', shared, [h('path', { d: 'M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01' })]);
  if (kind === 'arrow') return h('svg', shared, [h('path', { d: 'M5 12h14m-6-6 6 6-6 6' })]);
  return h('svg', { ...shared, fill: kind === 'saved' ? 'currentColor' : 'none' }, [h('path', { d: 'M6 4h12v17l-6-4-6 4V4Z' })]);
}

function artwork(study: Study) {
  const [a, b, c] = study.colors;
  const rect = (props: Record<string, string | number>) => h('rect', props);
  const path = (d: string, fill: string) => h('path', { d, fill });
  let shapes;
  switch (study.motif) {
    case 'arch': shapes = [path('M30 200V84a64 64 0 0 1 128 0v116Z', b), path('M116 200V112a59 59 0 0 1 118 0v88Z', a), h('circle', { cx: 258, cy: 52, r: 26, fill: b })]; break;
    case 'window': shapes = [rect({ x: 38, y: 24, width: 188, height: 176, rx: 88, fill: a }), path('M62 200V112a70 70 0 0 1 140 0v88Z', b), path('M132 40v160M62 122h140', 'none'), h('path', { d: 'M132 40v160M62 122h140', stroke: c, 'stroke-width': 5 }), path('M226 200H320V102Z', b)]; break;
    case 'tiles': shapes = [rect({ x: 32, y: 24, width: 113, height: 70, rx: 14, fill: a }), rect({ x: 153, y: 24, width: 135, height: 70, rx: 14, fill: b }), rect({ x: 32, y: 102, width: 72, height: 74, rx: 14, fill: b }), rect({ x: 112, y: 102, width: 176, height: 74, rx: 14, fill: a })]; break;
    case 'orbit': shapes = [h('circle', { cx: 116, cy: 100, r: 76, fill: b }), h('circle', { cx: 184, cy: 100, r: 62, fill: a }), h('circle', { cx: 222, cy: 62, r: 20, fill: c }), h('path', { d: 'M28 100h264', stroke: c, 'stroke-width': 2 })]; break;
    case 'fold': shapes = [path('M0 200 106 24 214 200Z', b), path('M106 24 106 200H214Z', a), path('M173 200 247 66 320 200Z', a), path('M247 66V200H320Z', b)]; break;
    case 'wave': shapes = [path('M0 66Q80-12 160 66T320 66V200H0Z', b), path('M0 120Q80 42 160 120T320 120V200H0Z', a), path('M0 176Q80 98 160 176T320 176V200H0Z', c)]; break;
  }
  return h('svg', { class: 'fusion-art', viewBox: '0 0 320 200', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, [rect({ width: 320, height: 200, fill: c }), ...shapes]);
}

export default defineComponent({
  name: 'FusionShowcase',
  setup() {
    const id = useId();
    const query = ref('');
    const filter = ref('all');
    const layout = ref('grid');
    const saved = ref(new Set(['tidal', 'sunroom']));
    const selected = ref<Study | null>(null);
    const open = ref(false);
    const status = ref('');
    const collection = ref<HTMLElement | null>(null);
    const visible = computed(() => {
      const term = query.value.trim().toLocaleLowerCase();
      return studies.filter((study) => (filter.value !== 'saved' || saved.value.has(study.id)) && (!term || `${study.title} ${study.category} ${study.description}`.toLocaleLowerCase().includes(term)));
    });

    onMounted(() => {
      try {
        const stored: unknown = JSON.parse(localStorage.getItem(savedKey) ?? 'null');
        if (Array.isArray(stored)) saved.value = new Set(stored.filter((entry): entry is string => typeof entry === 'string' && knownIds.has(entry)));
      } catch { /* Storage can be unavailable in an embedded or private WebView. */ }
    });

    function toggleSaved(study: Study) {
      const next = new Set(saved.value);
      if (next.has(study.id)) next.delete(study.id);
      else next.add(study.id);
      saved.value = next;
      status.value = `${next.has(study.id) ? '已收藏' : '已取消收藏'}「${study.title}」`;
      try { localStorage.setItem(savedKey, JSON.stringify([...next])); } catch { /* This session remains usable without storage. */ }
    }

    function show(study: Study) {
      selected.value = study;
      open.value = true;
    }

    const browse = () => {
      filter.value = 'all';
      query.value = '';
      collection.value?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
      collection.value?.focus({ preventScroll: true });
    };

    const saveButton = (study: Study) => h(Button, {
      size: 'md', icon: symbol(saved.value.has(study.id) ? 'saved' : 'bookmark'),
      'aria-label': `${saved.value.has(study.id) ? '取消收藏' : '收藏'}${study.title}`,
      'aria-pressed': saved.value.has(study.id),
      onClick: () => toggleSaved(study),
    });

    return () => h('div', { class: 'fusion-showcase', 'data-fusion-showcase': '' }, [
      h('section', { class: 'fusion-hero', 'aria-labelledby': `${id}-title` }, [
        h('div', { class: 'fusion-intro' }, [
          h('div', { class: 'fusion-eyebrow' }, [h('span', { class: 'fusion-sign', 'aria-hidden': 'true' }), '釉光工作台', h('span', { class: 'fusion-edition' }, 'FUSION / 01')]),
          h('h1', { id: `${id}-title`, class: 'fusion-title' }, ['把灵感，', h('br'), h('em', '收进日常。')]),
          h('p', { class: 'fusion-lead' }, '从一抹釉色、一束光，到值得留下的形状。在这里，慢慢整理你的好想法。'),
          h('div', { class: 'fusion-hero-actions' }, [h(Button, { variant: 'filled', icon: symbol('arrow'), onClick: browse }, () => '浏览收藏'), h('span', { class: 'fusion-collection-note' }, `${studies.length} 份灵感 · ${saved.value.size} 份收藏`)]),
        ]),
        h('figure', { class: 'fusion-board' }, [
          h('img', { class: 'fusion-board-backdrop', src: backdrop, alt: '', 'data-glisse-backdrop': '', draggable: false }),
          h('span', { class: 'fusion-board-caption' }, '色彩、形状，与一点留白'),
          h(Glass, { class: 'fusion-hero-plaque', variant: 'regular' }, () => [h('span', { class: 'fusion-plaque-kicker' }, '本周灵感'), h('strong', '光的形状'), h('span', { class: 'fusion-plaque-meta' }, '孔雀釉 / 暖石 / 陶土')]),
        ]),
      ]),
      h('section', { ref: collection, class: 'fusion-library', tabindex: -1, 'aria-labelledby': `${id}-collection` }, [
        h('div', { class: 'fusion-library-heading' }, [
          h('div', [h('p', { class: 'fusion-eyebrow' }, 'THE COLLECTION'), h('h2', { id: `${id}-collection` }, '我的灵感库')]),
          h('p', { class: 'fusion-result-count', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }, `${visible.value.length} / ${studies.length} 份灵感`),
        ]),
        h('div', { class: 'fusion-filterbar' }, [
          h(SearchField, { class: 'fusion-search', value: query.value, onValueChange: (value: string) => { query.value = value; }, placeholder: '搜索名称、材质或颜色', 'aria-label': '搜索灵感' }),
          h(SegmentedControl, { class: 'fusion-filter', value: filter.value, onValueChange: (value: string) => { filter.value = value; }, items: [{ value: 'all', label: '全部' }, { value: 'saved', label: '收藏' }], 'aria-label': '灵感筛选' }),
          h(Toolbar, { class: 'fusion-layout', 'aria-label': '浏览布局', items: [[{ label: '网格视图', icon: symbol('grid'), pressed: layout.value === 'grid', onSelect: () => { layout.value = 'grid'; } }, { label: '列表视图', icon: symbol('list'), pressed: layout.value === 'list', onSelect: () => { layout.value = 'list'; } }]] }),
        ]),
        visible.value.length ? h('div', { class: 'fusion-collection', 'data-layout': layout.value }, visible.value.map((study) => h('article', { class: 'fusion-study', key: study.id, 'data-study': study.id }, [
          h('div', { class: 'fusion-study-picture' }, [artwork(study), h('span', { class: 'fusion-study-index', 'aria-hidden': 'true' }, String(studies.indexOf(study) + 1).padStart(2, '0'))]),
          h('div', { class: 'fusion-study-content' }, [
            h('p', { class: 'fusion-study-category' }, study.category),
            h('h3', [h('button', { type: 'button', class: 'fusion-study-open', onClick: () => show(study), 'aria-haspopup': 'dialog' }, [study.title, symbol('arrow')])]),
            h('p', { class: 'fusion-study-description' }, study.description),
            h('div', { class: 'fusion-study-footer' }, [h('span', { class: 'fusion-color-strip', role: 'img', 'aria-label': `配色 ${study.colors.join('、')}` }, study.colors.map((color) => h('i', { style: { background: color }, 'aria-hidden': 'true' }))), saveButton(study)]),
          ]),
        ]))) : h('div', { class: 'fusion-empty' }, [h('h3', filter.value === 'saved' && !query.value ? '这里还没有收藏' : '没有找到这份灵感'), h('p', '试试另一个关键词，或回到全部灵感继续看看。'), h(Button, { onClick: () => { query.value = ''; filter.value = 'all'; } }, () => '查看全部')]),
        h('div', { class: 'fusion-library-foot' }, [h('p', '好的灵感，值得慢慢收藏。'), h('p', { class: 'fusion-save-status', role: 'status', 'aria-live': 'polite' }, status.value || '收藏会保留在当前设备')]),
      ]),
      h(Modal, {
        class: 'fusion-detail', open: open.value, onOpenChange: (value: boolean) => { open.value = value; },
        title: selected.value?.title ?? '灵感详情',
        footer: selected.value ? h('div', { class: 'fusion-detail-actions' }, [h(Button, { onClick: () => { open.value = false; } }, () => '完成'), h(Button, { variant: 'filled', onClick: () => selected.value && toggleSaved(selected.value) }, () => selected.value && saved.value.has(selected.value.id) ? '取消收藏' : '收藏')]) : undefined,
      }, () => selected.value ? h('div', { class: 'fusion-detail-body' }, [artwork(selected.value), h('p', { class: 'fusion-study-category' }, selected.value.category), h('p', { class: 'fusion-detail-description' }, selected.value.description), h('h3', '灵感配色'), h('div', { class: 'fusion-palette' }, selected.value.colors.map((color) => h('div', [h('i', { style: { background: color }, 'aria-hidden': 'true' }), h('code', color)])))]) : null),
    ]);
  },
});
