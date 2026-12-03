<script setup lang="ts">
// 窄屏用底部页面导航，宽屏用页头导航和外观快捷控件。
import { computed, h, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { Button, Glass, SegmentedControl, Select, TabBar } from "liquid-ui";
import Tessera, { type Design, type Material, type Shape } from "@tessera/tessera.js";
import { listenSystemAppearance, loadPreferences, native, savePreferences, systemAppearance, type Preferences, type SystemAppearance } from "./backend";
import { observeSystemAppearance } from "./system-appearance.mjs";
import { readMaterial, saveMaterial, watchMaterial } from "../../../demo/preview-material.js";
import Overview from "./views/Overview.vue";
import TesseraGallery from "./views/TesseraGallery.vue";
import LiquidGallery from "./views/LiquidGallery.vue";
import About from "./views/About.vue";

const pages = [
  { id: "overview", label: "概览", short: "概览", icon: "home", view: Overview },
  { id: "tessera", label: "Tessera 组件", short: "组件", icon: "grid", view: TesseraGallery },
  { id: "liquid", label: "LiquidUI 组件", short: "玻璃", icon: "layers", view: LiquidGallery },
  { id: "about", label: "关于", short: "关于", icon: "info", view: About },
] as const;
type Page = (typeof pages)[number]["id"];

const designs = [["tessera", "TesseraUI"], ["liquid", "LiquidUI"], ["fusion", "结合版"]] as const;
const shapes = [["tile", "拼贴"], ["round", "圆融"], ["flow", "流韵"]] as const;
const themes = [["system", "跟随系统"], ["light", "浅色"], ["dark", "深色"]] as const;

const page = ref<Page>("overview");
const design = ref<Design>("tessera");
const shape = ref<Shape>("tile");
const material = ref<Material>("solid");
const theme = ref<Preferences["theme"]>("system");
const ready = ref(false);
const liquidDesign = computed(() => design.value === "liquid");
const options = (items: readonly (readonly [string, string])[]) => items.map(([value, label]) => ({ value, label }));
const pageItems = pages.map(({ id, label }) => ({ value: id, label }));
const paths = ["M3 10.5 12 3l9 7.5M5 9v12h5v-7h4v7h5V9", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z", "m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5", "M12 11v6M12 7v.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z"];
const mobileItems = pages.map(({ id, short }, i) => ({ value: id, label: short, icon: h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 1.7, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }, h("path", { d: paths[i] })) }));
const pageContent = ref<HTMLElement | null>(null);
const settings = ref<HTMLDialogElement | null>(null);
let stopMaterialWatch: (() => void) | undefined;
const transparencyMedia = matchMedia("(prefers-reduced-transparency: reduce)");
// Until the native snapshot arrives, keep a saved glass preference opaque.
// If reading fails, keep that safe rendering and retry when the app returns.
const reduceTransparency = ref(native || transparencyMedia.matches);
const effectiveMaterial = computed<Material>(() => reduceTransparency.value ? "solid" : material.value);
const systemAppearanceKnown = ref(!native);
let systemReduceTransparency = native;
let stopAppearance: (() => void) | undefined;
let disposed = false;

function syncTransparency() {
  const reduced = transparencyMedia.matches || systemReduceTransparency;
  reduceTransparency.value = reduced;
  if (reduced) document.documentElement.dataset.transparency = "reduce";
  else delete document.documentElement.dataset.transparency;
}

function applySystemAppearance(appearance: SystemAppearance) {
  systemAppearanceKnown.value = true;
  systemReduceTransparency = appearance.reduceTransparency;
  document.documentElement.toggleAttribute("data-dynamic-type", appearance.dynamicType);
  syncTransparency();
  // Native content-size changes also reach here; remeasure segmented indicators.
  void realign();
}

/** Vue 改了单选框的 checked 之后，让 Tessera 的分段控制把选中块移到新的位置。 */
const realign = () => nextTick(() => window.dispatchEvent(new Event("resize")));

const save = () =>
  savePreferences({ design: design.value, theme: theme.value, shape: shape.value, material: material.value }).catch((error) =>
    Tessera.toast(`偏好没有保存：${error}`, { type: "error" }),
  );

/** 换风格时采用相应的默认外观，沿用用户选定的材质。 */
function chooseDesign(next: Design) {
  const applied = Tessera.setDesign(next, { material: effectiveMaterial.value });
  design.value = applied.design;
  shape.value = applied.shape;
  void nextTick(() => { Tessera.init(); void realign(); });
  void save();
}

function chooseShape(next: Shape) {
  shape.value = Tessera.setShape(next);
  if (shape.value !== next) Tessera.toast("当前设备不适合流韵的持续动效，已改用圆融外观");
  void realign();
  void save();
}

function chooseMaterial(next: Material) {
  material.value = next;
  if (!native) saveMaterial(next);
  void save();
}

watch(effectiveMaterial, (next) => {
  document.documentElement.dataset.glisseRefraction = next === "liquid-glass" ? "on" : "off";
  Tessera.setMaterial(next);
}, { immediate: true, flush: "sync" });

function flowDegraded() {
  shape.value = "round";
  void realign();
  void save();
}

function chooseTheme(next: Preferences["theme"]) {
  theme.value = next;
  Tessera.setTheme(next);
  void save();
}

onMounted(async () => {
  syncTransparency();
  transparencyMedia.addEventListener("change", syncTransparency);
  const appearance = native ? observeSystemAppearance({
    read: systemAppearance,
    subscribe: listenSystemAppearance,
    onChange: applySystemAppearance,
    onError: (error: unknown) => console.warn("无法读取系统无障碍偏好，将在恢复前台时重试。", error),
  }) : undefined;
  stopAppearance = appearance?.stop;
  const [saved] = await Promise.all([
    loadPreferences().catch(() => null),
    appearance?.ready,
  ]);
  if (disposed) return;
  if (saved) {
    material.value = saved.material ?? "solid";
    const applied = Tessera.setDesign(saved.design, { material: effectiveMaterial.value });
    design.value = applied.design;
    shape.value = saved.shape ? Tessera.setShape(saved.shape) : applied.shape;
    theme.value = saved.theme;
    Tessera.setTheme(theme.value);
  }
  if (!native) {
    stopMaterialWatch = watchMaterial((saved) => { material.value = saved ?? "solid"; });
    material.value = readMaterial() ?? "solid";
  }
  ready.value = true;
  await nextTick();
  if (disposed) return;
  Tessera.init();
  document.addEventListener("tessera:flow-degraded", flowDegraded);
  void realign();
});

// 每个页面挂载后，让 Tessera 绑定其中的组件（对同一元素重复调用是安全的）。
watch(page, async () => {
  await nextTick();
  if (!pageContent.value) return;
  Tessera.init(pageContent.value);
  window.scrollTo(0, 0);
});
onBeforeUnmount(() => {
  disposed = true;
  stopAppearance?.();
  stopMaterialWatch?.();
  transparencyMedia.removeEventListener("change", syncTransparency);
  document.removeEventListener("tessera:flow-degraded", flowDegraded);
});

</script>

<template>
  <header class="app-bar" :class="{ 'ts-navbar': !liquidDesign, 'app-liquid-bar': liquidDesign }">
    <Glass v-if="liquidDesign && effectiveMaterial !== 'solid'" class="app-bar-surface" aria-hidden="true" />
    <div class="brand">
      <span class="mark" aria-hidden="true"><i /><i /><i /><i /></span>
      TesseraUI
    </div>
    <SegmentedControl v-if="liquidDesign" v-model="page" class="app-desktop-nav app-liquid-segmented" aria-label="页面" :items="pageItems" />
    <nav v-else class="ts-segmented ts-sm app-desktop-nav" role="radiogroup" aria-label="页面">
      <label v-for="item in pages" :key="item.id">
        <input v-model="page" type="radio" name="page" :value="item.id" />
        <span>{{ item.label }}</span>
      </label>
    </nav>
    <Button v-if="liquidDesign" size="md" aria-haspopup="dialog" :disabled="!ready" @click="settings && Tessera.openDialog(settings)">设置</Button>
    <button v-else type="button" class="ts-button ts-sm ts-pressable ts-state" aria-haspopup="dialog" :disabled="!ready" @click="settings && Tessera.openDialog(settings)"><i data-icon="settings"></i>设置</button>
  </header>

  <div class="app-controls">
    <template v-if="liquidDesign">
      <SegmentedControl class="app-liquid-segmented" aria-label="风格" :value="design" :items="options(designs)" @value-change="chooseDesign" />
      <SegmentedControl class="app-liquid-segmented" aria-label="外观" :value="shape" :items="options(shapes)" @value-change="chooseShape" />
      <SegmentedControl class="app-liquid-segmented" aria-label="主题" :value="theme" :items="options(themes)" @value-change="chooseTheme" />
    </template>
    <template v-else>
    <div class="ts-segmented ts-sm" role="radiogroup" aria-label="风格">
      <label v-for="item in designs" :key="item[0]">
        <input type="radio" name="design" :value="item[0]" :checked="design === item[0]" @change="chooseDesign(item[0])" />
        <span>{{ item[1] }}</span>
      </label>
    </div>
    <div class="ts-segmented ts-sm" role="radiogroup" aria-label="外观">
      <label v-for="item in shapes" :key="item[0]">
        <input type="radio" name="shape" :value="item[0]" :checked="shape === item[0]" @change="chooseShape(item[0])" />
        <span>{{ item[1] }}</span>
      </label>
    </div>
    <div class="ts-segmented ts-sm" role="radiogroup" aria-label="主题">
      <label v-for="item in themes" :key="item[0]">
        <input type="radio" name="theme" :value="item[0]" :checked="theme === item[0]" @change="chooseTheme(item[0])" />
        <span>{{ item[1] }}</span>
      </label>
    </div>
    </template>
  </div>

  <dialog ref="settings" class="ts-dialog app-settings" aria-labelledby="app-settings-title">
    <h2 id="app-settings-title" class="ts-dialog-title">设置</h2>
    <div class="app-compact-settings">
      <label class="ts-field">
        <span class="ts-field-label">风格</span>
        <Select v-if="liquidDesign" aria-label="风格" :value="design" :items="options(designs)" @value-change="chooseDesign" />
        <span v-else class="ts-input ts-select">
          <select :value="design" @change="chooseDesign(($event.target as HTMLSelectElement).value as Design)">
            <option v-for="[value, label] in designs" :key="value" :value="value">{{ label }}</option>
          </select>
        </span>
      </label>
      <label class="ts-field">
        <span class="ts-field-label">外观</span>
        <Select v-if="liquidDesign" aria-label="外观" :value="shape" :items="options(shapes)" @value-change="chooseShape" />
        <span v-else class="ts-input ts-select">
          <select :value="shape" @change="chooseShape(($event.target as HTMLSelectElement).value as Shape)">
            <option v-for="[value, label] in shapes" :key="value" :value="value">{{ label }}</option>
          </select>
        </span>
      </label>
      <label class="ts-field">
        <span class="ts-field-label">主题</span>
        <Select v-if="liquidDesign" aria-label="主题" :value="theme" :items="options(themes)" @value-change="chooseTheme" />
        <span v-else class="ts-input ts-select">
          <select :value="theme" @change="chooseTheme(($event.target as HTMLSelectElement).value as Preferences['theme'])">
            <option v-for="[value, label] in themes" :key="value" :value="value">{{ label }}</option>
          </select>
        </span>
      </label>
    </div>
    <div class="app-material">
      <label class="ts-label" for="app-material">材质</label>
      <Select v-if="liquidDesign" id="app-material" aria-describedby="app-material-energy" :value="material" :items="[{ value: 'solid', label: '实色（默认）' }, { value: 'glass', label: '毛玻璃' }, { value: 'liquid-glass', label: '液态玻璃' }]" @value-change="chooseMaterial" />
      <div v-else class="ts-input ts-select">
        <select id="app-material" aria-describedby="app-material-energy" :value="material" @change="chooseMaterial(($event.target as HTMLSelectElement).value as Material)">
          <option value="solid">实色（默认）</option>
          <option value="glass">毛玻璃</option>
          <option value="liquid-glass">液态玻璃</option>
        </select>
      </div>
      <p id="app-material-energy" class="ts-dialog-body">液态玻璃会实时计算背景折射，可能增加 GPU 负载和耗电。省电时可切回实色。</p>
      <p v-if="reduceTransparency && material !== 'solid'" class="ts-dialog-body" role="status">{{ systemAppearanceKnown ? "系统已启用降低透明度，当前使用实色。" : "暂时无法读取系统透明度设置，当前使用实色。" }}</p>
    </div>
    <div class="ts-dialog-actions ts-tiles">
      <Button v-if="liquidDesign" variant="filled" @click="settings && Tessera.closeDialog(settings)">完成</Button>
      <button v-else type="button" class="ts-button ts-primary ts-pressable ts-state" @click="settings && Tessera.closeDialog(settings)">完成</button>
    </div>
  </dialog>

  <main v-if="ready" id="app-content" ref="pageContent" class="app-page">
    <KeepAlive>
      <component :is="pages.find((item) => item.id === page)!.view" v-bind="page === 'overview' ? { design, material: effectiveMaterial } : {}" @choose-design="chooseDesign" />
    </KeepAlive>
  </main>
  <nav v-if="ready && liquidDesign" class="app-liquid-navigation" aria-label="页面">
    <TabBar v-model="page" class="app-mobile-nav app-liquid-mobile-nav" aria-label="页面" :items="mobileItems" />
  </nav>
  <nav v-else-if="ready" class="ts-tabbar app-mobile-nav" aria-label="页面">
    <button
      v-for="item in pages" :key="item.id"
      type="button" class="ts-tabbar-item ts-pressable"
      :aria-current="page === item.id ? 'page' : undefined" aria-controls="app-content"
      @click="page = item.id"
    >
      <i :data-icon="item.icon"></i>
      {{ item.short }}
    </button>
  </nav>
</template>
