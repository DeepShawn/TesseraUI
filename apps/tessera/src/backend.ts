// 与 Rust 后端（src-tauri）通信。在 Tauri 应用里调用后端命令；在浏览器里打开时没有后端，
// 偏好退回到 localStorage，应用信息只给出浏览器能知道的部分。
import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { Design, Material, Shape } from "@tessera/tessera.js";
import { appPreferencesKey, readMaterial } from "../../../demo/preview-material.js";

export interface Preferences {
  design: Design;
  theme: "system" | "light" | "dark";
  shape: Shape | null;
  material: Material | null;
}

export interface AppInfo {
  name: string;
  version: string;
  os: string;
  arch: string;
  family: string;
  tauri: string | null;
}

export const native = isTauri();
const DEFAULTS: Preferences = { design: "tessera", theme: "system", shape: null, material: null };

export interface SystemAppearance {
  reduceTransparency: boolean;
  dynamicType: boolean;
}

export function systemAppearance() {
  return invoke<SystemAppearance>("system_appearance");
}

export function listenSystemAppearance(changed: (appearance: SystemAppearance) => void) {
  return listen<SystemAppearance>("system-appearance-changed", ({ payload }) => changed(payload));
}

export async function loadPreferences(): Promise<Preferences> {
  if (native) return invoke<Preferences>("load_preferences");
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(appPreferencesKey) ?? "{}"), material: readMaterial() };
  } catch {
    return { ...DEFAULTS, material: readMaterial() };
  }
}

export async function savePreferences(preferences: Preferences): Promise<Preferences> {
  if (native) return invoke<Preferences>("save_preferences", { preferences });
  try {
    localStorage.setItem(appPreferencesKey, JSON.stringify(preferences));
  } catch {
    // 浏览器不让存时照常切换，只是下次不记得。
  }
  return preferences;
}

export async function appInfo(): Promise<AppInfo> {
  if (native) return { ...(await invoke<Omit<AppInfo, "tauri"> & { tauri: string }>("app_info")) };
  return { name: "TesseraUI", version: __APP_VERSION__, os: "web", arch: navigator.platform || "—", family: "browser", tauri: null };
}

/** 外部链接：应用里交给系统浏览器，网页里在新标签页打开。 */
export async function openLink(url: string): Promise<void> {
  if (native) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url);
  } else window.open(url, "_blank", "noopener");
}
