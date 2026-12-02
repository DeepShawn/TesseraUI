<script setup lang="ts">
// 窄屏用底部页面导航，宽屏用页头导航和外观快捷控件。
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import Tessera, { type Design, type Material, type Shape } from "@tessera/tessera.js";
import { loadPreferences, native, savePreferences, systemAppearance, type Preferences } from "./backend";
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
const pageContent = ref<HTMLElement | null>(null);
const settings = ref<HTMLDialogElement | null>(null);
let stopMaterialWatch: (() => void) | undefined;
const transparencyMedia = matchMedia("(prefers-reduced-transparency: reduce)");
const reduceTransparency = ref(transparencyMedia.matches);
const effectiveMaterial = computed<Material>(() => reduceTransparency.value ? "solid" : material.value);
let systemReduceTransparency = false;
let appearanceRequest = 0;

function syncTransparency() {
  const reduced = transparencyMedia.matches || systemReduceTransparency;
  reduceTransparency.value = reduced;
  if (reduced) document.documentElement.dataset.transparency = "reduce";
  else delete document.documentElement.dataset.transparency;
}

async function refreshSystemAppearance() {
  const request = ++appearanceRequest;
  const appearance = await systemAppearance().catch(() => null);
  if (!appearance || request !== appearanceRequest) return;
  systemReduceTransparency = appearance.reduceTransparency;
  document.documentElement.toggleAttribute("data-dynamic-type", appearance.dynamicType);
  syncTransparency();
}

function onVisible() {
  if (!document.hidden) void refreshSystemAppearance();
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
  void realign();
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
});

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
  const [saved] = await Promise.all([
    loadPreferences().catch(() => null),
    native ? refreshSystemAppearance() : undefined,
  ]);
  if (saved) {
    material.value = saved.material ?? "solid";
    const applied = Tessera.setDesign(saved.design, { material: effectiveMaterial.value });
    design.value = applied.design;
    shape.value = saved.shape ? Tessera.setShape(saved.shape) : applied.shape;
    theme.value = saved.theme;
    Tessera.setTheme(theme.value);
  }
  if (native) {
    window.addEventListener("focus", refreshSystemAppearance);
    document.addEventListener("visibilitychange", onVisible);
  } else {
    stopMaterialWatch = watchMaterial((saved) => { material.value = saved ?? "solid"; });
    material.value = readMaterial() ?? "solid";
  }
  ready.value = true;
  await nextTick();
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
  appearanceRequest++;
  stopMaterialWatch?.();
  transparencyMedia.removeEventListener("change", syncTransparency);
  window.removeEventListener("focus", refreshSystemAppearance);
  document.removeEventListener("visibilitychange", onVisible);
  document.removeEventListener("tessera:flow-degraded", flowDegraded);
});

</script>

<template>
  <header class="ts-navbar app-bar">
    <div class="brand">
      <span class="mark" aria-hidden="true"><i /><i /><i /><i /></span>
      TesseraUI
    </div>
    <nav class="ts-segmented ts-sm app-desktop-nav" role="radiogroup" aria-label="页面">
      <label v-for="item in pages" :key="item.id">
        <input v-model="page" type="radio" name="page" :value="item.id" />
        <span>{{ item.label }}</span>
      </label>
    </nav>
    <button type="button" class="ts-button ts-sm ts-pressable ts-state" aria-haspopup="dialog" :disabled="!ready" @click="settings && Tessera.openDialog(settings)"><i data-icon="settings"></i>设置</button>
  </header>

  <div class="app-controls">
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
  </div>

  <dialog ref="settings" class="ts-dialog app-settings" aria-labelledby="app-settings-title">
    <h2 id="app-settings-title" class="ts-dialog-title">设置</h2>
    <div class="app-compact-settings">
      <label class="ts-field">
        <span class="ts-field-label">风格</span>
        <span class="ts-input ts-select">
          <select :value="design" @change="chooseDesign(($event.target as HTMLSelectElement).value as Design)">
            <option v-for="[value, label] in designs" :key="value" :value="value">{{ label }}</option>
          </select>
        </span>
      </label>
      <label class="ts-field">
        <span class="ts-field-label">外观</span>
        <span class="ts-input ts-select">
          <select :value="shape" @change="chooseShape(($event.target as HTMLSelectElement).value as Shape)">
            <option v-for="[value, label] in shapes" :key="value" :value="value">{{ label }}</option>
          </select>
        </span>
      </label>
      <label class="ts-field">
        <span class="ts-field-label">主题</span>
        <span class="ts-input ts-select">
          <select :value="theme" @change="chooseTheme(($event.target as HTMLSelectElement).value as Preferences['theme'])">
            <option v-for="[value, label] in themes" :key="value" :value="value">{{ label }}</option>
          </select>
        </span>
      </label>
    </div>
    <div class="app-material">
      <label class="ts-label" for="app-material">材质</label>
      <div class="ts-input ts-select">
        <select id="app-material" aria-describedby="app-material-energy" :value="material" @change="chooseMaterial(($event.target as HTMLSelectElement).value as Material)">
          <option value="solid">实色（默认）</option>
          <option value="glass">毛玻璃</option>
          <option value="liquid-glass">液态玻璃</option>
        </select>
      </div>
      <p id="app-material-energy" class="ts-dialog-body">液态玻璃会实时计算背景折射，可能增加 GPU 负载和耗电。省电时可切回实色。</p>
      <p v-if="reduceTransparency && material !== 'solid'" class="ts-dialog-body" role="status">系统已启用降低透明度，当前使用实色。</p>
    </div>
    <div class="ts-dialog-actions ts-tiles">
      <button type="button" class="ts-button ts-primary ts-pressable ts-state" @click="settings && Tessera.closeDialog(settings)">完成</button>
    </div>
  </dialog>

  <main v-if="ready" id="app-content" ref="pageContent" class="app-page">
    <KeepAlive>
      <component :is="pages.find((item) => item.id === page)!.view" v-bind="page === 'overview' ? { design, material: effectiveMaterial } : {}" @choose-design="chooseDesign" />
    </KeepAlive>
  </main>
  <nav v-if="ready" class="ts-tabbar app-mobile-nav" aria-label="页面">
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
