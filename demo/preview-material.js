const key = 'tessera-preview-material';

export function readMaterial() {
  try {
    const saved = localStorage.getItem(key);
    return ['solid', 'glass', 'liquid-glass'].includes(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveMaterial(material) {
  try { localStorage.setItem(key, material); } catch { /* 无法保存时仍可切换 */ }
}
