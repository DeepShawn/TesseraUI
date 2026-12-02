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

export function bindMaterialSettings(T, { fallback = 'solid', render, preview } = {}) {
  const settings = document.getElementById('settings');
  const select = document.getElementById('material');
  let previous;
  const open = () => {
    if (settings.open) return;
    previous = select.value;
    T.openDialog(settings);
  };

  document.querySelectorAll('[data-open-settings]').forEach((button) => button.addEventListener('click', open));
  document.getElementById('close-settings').addEventListener('click', () => T.closeDialog(settings));
  settings.addEventListener('close', () => {
    if (preview && previous !== 'liquid-glass' && select.value === 'liquid-glass') {
      document.querySelector(preview)?.scrollIntoView({ block: 'center' });
    }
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
    saveMaterial(select.value);
    apply();
  });
  if (location.hash === '#settings' || new URLSearchParams(location.search).get('material') === 'liquid-glass') open();
  return select;
}
