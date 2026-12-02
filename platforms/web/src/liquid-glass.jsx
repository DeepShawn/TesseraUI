import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Glass } from 'glisse-source/glass.tsx';
import { insertStyles } from 'glisse-source/internal/styles.ts';

const localSurfaces = '[data-liquid-glass]';
// 全局材质覆盖栏和全部浮层：导航栏、标签栏、菜单、Toast、气泡卡片、对话框、底部面板和抽屉。
const globalSurfaces = `${localSurfaces}, .ts-navbar, .ts-tabbar, .ts-menu, .ts-toast, .ts-popover, dialog.ts-dialog, .ts-sheet, .ts-drawer`;
// 颜色由 90-liquid-glass.css 把 Tessera 令牌映射到 Glisse 变量，这里只管几何。
const paneStyle = { position: 'absolute', inset: 0, zIndex: -1, borderRadius: 'inherit', pointerEvents: 'none' };

export function observeLiquidGlass() {
  const canBlur = CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)');
  if (!canBlur || !CSS.supports('selector(:has(*))')) return;

  insertStyles(GLISSE_CSS);
  const page = document.documentElement;
  const solid = matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)');
  // 只把装饰层渲染到 Tessera 宿主，保留其内容、事件和 DOM 状态。
  const root = createRoot(document.createDocumentFragment());
  const keys = new WeakMap();
  let nextKey = 0;
  let frame = 0;
  const selector = () => page.dataset.material === 'liquid-glass' ? globalSurfaces : localSurfaces;

  const sync = () => {
    frame = 0;
    const hosts = solid.matches || page.dataset.contrast === 'more' ? [] : [...page.querySelectorAll(selector())];
    root.render(hosts.map((host) => {
      if (!keys.has(host)) keys.set(host, ++nextKey);
      const variant = host.dataset.liquidGlass === 'clear' ? 'clear' : 'regular';
      return createPortal(
        <Glass className="ts-liquid-pane" variant={variant} style={paneStyle} aria-hidden="true" />,
        host, keys.get(host),
      );
    }));
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };

  // 动态加入的菜单和 Toast 也能用当前材质；忽略 Glisse 自己插入的装饰节点。
  const observer = new MutationObserver((records) => {
    const target = selector();
    const containsHost = (node) => node instanceof HTMLElement && (node.matches(target) || node.querySelector(target));
    if (records.some((record) => record.type === 'attributes' ||
      [...record.addedNodes, ...record.removedNodes].some(containsHost))) schedule();
  });
  observer.observe(page, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ['data-material', 'data-liquid-glass', 'data-contrast', 'data-shape'],
  });
  solid.addEventListener('change', schedule);
  sync();
}
