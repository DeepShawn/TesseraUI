type Material = 'solid' | 'glass' | 'liquid-glass';

export const appPreferencesKey: string;
export function readMaterial(): Material | null;
export function saveMaterial(material: Material): void;
export function watchMaterial(update: (material: Material | null) => void): () => void;

export function bindMaterialSettings(
  tessera: {
    openDialog(dialog: HTMLDialogElement): void;
    closeDialog(dialog: HTMLDialogElement): Promise<void>;
    setMaterial(material: Material): void;
  },
  options?: { fallback?: Material; render?: (enabled: boolean) => void; preview?: string },
): HTMLSelectElement;
