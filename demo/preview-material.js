const key = 'tessera-preview-material';
export const appPreferencesKey = 'tesseraui-app-preferences';

/** @returns {'solid' | 'glass' | 'liquid-glass' | null} */
export function readMaterial() {
  try {
    const saved = localStorage.getItem(key)
      ?? JSON.parse(localStorage.getItem(appPreferencesKey) ?? 'null')?.material;
    return ['solid', 'glass', 'liquid-glass'].includes(saved) ? saved : null;
  } catch {
    return null;
  }
}

/** @param {'solid' | 'glass' | 'liquid-glass'} material */
export function saveMaterial(material) {
  try { localStorage.setItem(key, material); } catch { /* 无法保存时仍可切换 */ }
}

export function watchMaterial(update) {
  const sync = () => update(readMaterial());
  const onStorage = (event) => {
    if (event.key === key || event.key === appPreferencesKey || event.key === null) sync();
  };
  const onPageShow = (event) => { if (event.persisted) sync(); };
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', onPageShow);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', onPageShow);
  };
}

export function bindMaterialSettings(T, { fallback = 'solid', render, preview } = {}) {
  const settings = document.getElementById('settings');
  const select = document.getElementById('material');
  let showPreview = false;
  const open = () => {
    if (settings.open) return;
    T.openDialog(settings);
  };

  document.querySelectorAll('[data-open-settings]').forEach((button) => button.addEventListener('click', open));
  document.getElementById('close-settings').addEventListener('click', () => T.closeDialog(settings));
  settings.addEventListener('close', () => {
    if (preview && showPreview && select.value === 'liquid-glass') {
      document.querySelector(preview)?.scrollIntoView({ block: 'center' });
    }
    showPreview = false;
  });

  const apply = () => {
    const useLiquidGlass = select.value === 'liquid-glass';
    document.documentElement.dataset.glisseRefraction = useLiquidGlass ? 'on' : 'off';
    render?.(useLiquidGlass);
    T.setMaterial(select.value);
  };
  select.value = readMaterial() ?? fallback;
  if (select.value !== 'solid') apply();
  select.addEventListener('change', () => {
    showPreview = select.value === 'liquid-glass';
    saveMaterial(select.value);
    apply();
  });
  watchMaterial((saved) => {
    const next = saved ?? fallback;
    if (select.value === next) return;
    select.value = next;
    apply();
  });
  if (location.hash === '#settings' || new URLSearchParams(location.search).get('material') === 'liquid-glass') open();
  return select;
}
