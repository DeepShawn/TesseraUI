// 视觉回归：记录各组件的计算样式（圆角、颜色、阴影、尺寸、内边距、字号……），与基准文件 visual-baseline.json 比对。
// 覆盖三种外观与 LiquidUI、结合版两种风格 × 浅色 / 深色；不比对像素，所以不受各机器中文字体差异影响。
// 外观有意改动后，运行 npm run test:visual -- --update 更新基准，并在提交里说明改了什么。
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.TESSERA_BASE || 'http://localhost:5173';
const FILE = path.join(__dirname, 'visual-baseline.json');
const UPDATE = process.argv.includes('--update');
const OUT = path.join(__dirname, 'screenshots', 'visual');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// [页面, 名称, 选择器]：每个取第一个匹配的元素
const TARGETS = [
  ['index', '主要按钮', '#components .ts-button.ts-primary'],
  ['index', '次要按钮', '#components .ts-button:not(.ts-primary):not(.ts-text):not(.ts-danger)'],
  ['index', '图标按钮', '#components .ts-icon-button.ts-filled'],
  ['index', '按钮组', '#components .ts-tiles'],
  ['index', '输入框', '#components .ts-input'],
  ['index', '复选框（选中）', '#components .ts-checkbox:checked'],
  ['index', '单选（选中）', '#components .ts-radio:checked'],
  ['index', '开关（开）', '#components .ts-switch:checked'],
  ['index', '开关（关）', '#components .ts-switch:not(:checked)'],
  ['index', '分段控制', '#components .ts-segmented:not(.ts-glass)'],
  ['index', '分段选中块', '#components .ts-segmented:not(.ts-glass) .ts-segmented-indicator'],
  ['index', '标签页指示条', '#components .ts-tabs-indicator'],
  ['index', '卡片', '#components .ts-card'],
  ['index', '列表', '#components .ts-list'],
  ['index', '列表项', '#components .ts-list-item'],
  ['index', '头像', '#components .ts-avatar'],
  ['index', '标签', '#components .ts-tag.ts-accent'],
  ['index', '徽标', '#components .ts-badge:not(.ts-dot)'],
  ['index', '骨架屏', '#components .ts-skeleton:not(.ts-tile)'],
  ['index', '顶部导航栏', 'header.ts-navbar'],
  ['index', '底部标签栏', '.ts-tabbar'],
  ['index', '标签栏选中项', '.ts-tabbar-item[aria-selected="true"]'],
  ['components', '文本域', '.ts-textarea'],
  ['components', '数字步进', '.ts-number'],
  ['components', '验证码格', '.ts-otp-cell'],
  ['components', '滑块轨道', '.ts-slider-track'],
  ['components', '滑块手柄', '.ts-slider-thumb'],
  ['components', '分页', '.ts-pages'],
  ['components', '当前页', '.ts-page[aria-current="page"]'],
  ['components', '当前页选中砖', '.ts-page-indicator'],
  ['components', '日历选中砖', '.ts-day-indicator'],
  ['components', '步骤', '.ts-step'],
  ['components', '表格外框', '.ts-table-wrap'],
  ['components', '表格单元格', '.ts-table tbody td'],
  ['components', '折叠面板', '.ts-accordion'],
  ['components', '描述列表', '.ts-dl'],
  ['components', '统计', '.ts-stats'],
  ['components', '横幅', '.ts-banner'],
  ['components', '进度条', '.ts-progress'],
  ['components', '代码块', '.ts-code'],
  ['components', '侧边栏项', '.ts-sidebar-item'],
];
const PROPS = ['borderTopLeftRadius', 'borderBottomRightRadius', 'backgroundColor', 'backgroundImage', 'color', 'boxShadow', 'height', 'paddingLeft', 'paddingTop', 'columnGap', 'rowGap', 'fontSize', 'fontWeight', 'borderTopWidth'];

// Read the entire page's targets together, after styles and geometry have
// stopped changing. A fixed delay can catch a late style switch mid-transition.
async function settledStyles(page, targets) {
  return page.evaluate(async ({ targets, props }) => {
    const elements = targets.map(([, name, selector]) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error(`视觉目标缺失：${name}（${selector}）`);
      return element;
    });
    const deadline = performance.now() + 5000;
    let previous = '';
    let stableSince = performance.now();
    let values;
    do {
      values = elements.map((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        const snapshot = Object.fromEntries(props.map((key) => [key,
          key === 'height' ? `${Math.round(rect.height)}px` : style[key],
        ]));
        return { snapshot, geometry: [rect.x, rect.y, rect.width, rect.height].map((n) => Math.round(n * 1000) / 1000) };
      });
      const moving = document.getAnimations().some((animation) => {
        const target = animation.effect?.target;
        if (!(target instanceof Element) || animation.effect.getTiming().iterations === Infinity) return false;
        if (!animation.pending && animation.playState !== 'running') return false;
        return elements.some((element) => target.contains(element) || element.contains(target));
      });
      const signature = JSON.stringify(values);
      const now = performance.now();
      if (moving || document.fonts.status === 'loading' || signature !== previous) stableSince = now;
      else if (now - stableSince >= 200) return values.map(({ snapshot }) => snapshot);
      previous = signature;
      await new Promise((resolve) => setTimeout(resolve, 50));
    } while (performance.now() < deadline);
    throw new Error(`视觉样式在 5 秒内未稳定：${targets.map(([, name]) => name).join(', ')}`);
  }, { targets, props: PROPS });
}

(async () => {
  const b = await chromium.launch();
  const current = {};
  // tile / round / flow 是 TesseraUI 风格的三种外观；liquid / fusion 采用各自的默认外观。
  const VARIANTS = { tile: '', round: '?shape=round&force', flow: '?shape=flow&force', liquid: '?shape=round&force', fusion: '?shape=flow&force' };
  for (const shape of Object.keys(VARIANTS)) for (const theme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: theme, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    // 阻断远程字体，避免网络时序改变回退字体；字体相关高度沿用下方容差。
    await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    for (const page of ['index', 'components']) {
      await p.goto(`${BASE}/demo/${page}.html${VARIANTS[shape]}`, { waitUntil: 'networkidle' });
      // Keep the full Tessera component contract under every token palette.
      // Public Liquid/Fusion entry links now lead to real Vue showcases, whose
      // upstream pixels and interaction are checked separately.
      if (['liquid', 'fusion'].includes(shape)) await p.evaluate(async (design) => {
        const { default: T } = await import('../platforms/web/dist/tessera.js');
        T.setDesign(design, { force: true, material: 'solid' });
      }, shape);
      const targets = TARGETS.filter(([pg]) => pg === page);
      const styles = await settledStyles(p, targets);
      targets.forEach(([, name], i) => { current[`${shape}/${theme}/${name}`] = styles[i]; });
      await p.screenshot({ path: path.join(OUT, `${shape}-${theme}-${page}.png`), fullPage: true });
    }
    await ctx.close();
  }
  await b.close();

  const missing = Object.entries(current).filter(([, value]) => value === null).map(([key]) => key);
  if (missing.length) throw new Error(`视觉目标缺失，禁止更新基准：${missing.join(', ')}`);

  if (UPDATE || !fs.existsSync(FILE)) {
    fs.writeFileSync(FILE, JSON.stringify(current, null, 1) + '\n');
    console.log(`已写入基准：${Object.keys(current).length} 项`);
    return;
  }
  const base = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const diffs = [];
  for (const [key, style] of Object.entries(current)) {
    const was = base[key];
    if (was === undefined) { diffs.push(`${key}：基准里没有（新增的检查项？运行 --update）`); continue; }
    if (style === null || was === null) { if (style !== was) diffs.push(`${key}：元素${style === null ? '找不到了' : '新出现'}`); continue; }
    // LiquidUI 的系统字体会让折叠面板说明多占一行，其余高度仍容许 2px 的取整差异。
    const heightTolerance = key.startsWith('liquid/') && key.endsWith('/折叠面板') ? 22 : 2;
    const same = (k) => style[k] === was[k] || (k === 'height' && Math.abs(parseFloat(style[k]) - parseFloat(was[k])) <= heightTolerance);
    for (const k of PROPS) if (!same(k)) diffs.push(`${key} · ${k}：${was[k]} → ${style[k]}`);
  }
  for (const d of diffs.slice(0, 60)) console.log('  ✖ ' + d);
  console.log(diffs.length ? `\n${diffs.length} 处样式与基准不同。若是有意修改，运行 npm run test:visual -- --update` : `✔ ${Object.keys(current).length} 项样式与基准一致（截图 ${Object.keys(VARIANTS).length * 2 * 2} 张）`);
  process.exit(diffs.length ? 1 : 0);
})();
