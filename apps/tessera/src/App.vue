<script setup lang="ts">
// 应用外壳：页头切换风格、外观、主题，下方是四个页面。偏好由 Rust 后端保存（浏览器里存在 localStorage）。
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import Tessera, { type Design, type Material, type Shape } from "@tessera/tessera.js";
import { loadPreferences, native, savePreferences, type Preferences } from "./backend";
import { saveMaterial } from "../../../demo/preview-material.js";
import Overview from "./views/Overview.vue";
import TesseraGallery from "./views/TesseraGallery.vue";
import LiquidGallery from "./views/LiquidGallery.vue";
import About from "./views/About.vue";

const pages = [
  { id: "overview", label: "概览", view: Overview },
  { id: "tessera", label: "Tessera 组件", view: TesseraGallery },
  { id: "liquid", label: "LiquidUI 组件", view: LiquidGallery },
  { id: "about", label: "关于", view: About },
] as const;
type Page = (typeof pages)[number]["id"];

const page = ref<Page>("overview");
const design = ref<Design>("tessera");
const shape = ref<Shape>("tile");
const material = ref<Material>("solid");
const theme = ref<Preferences["theme"]>("system");
const ready = ref(false);
const pageContent = ref<HTMLElement | null>(null);
const settings = ref<HTMLDialogElement | null>(null);

/** Vue 改了单选框的 checked 之后，让 Tessera 的分段控制把选中块移到新的位置。 */
const realign = () => nextTick(() => window.dispatchEvent(new Event("resize")));

const save = () =>
  savePreferences({ design: design.value, theme: theme.value, shape: shape.value, material: material.value }).catch((error) =>
    Tessera.toast(`偏好没有保存：${error}`, { type: "error" }),
  );

/** 换风格时采用相应的默认外观，沿用用户选定的材质。 */
function chooseDesign(next: Design) {
  const applied = Tessera.setDesign(next, { material: material.value });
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

watch(material, (next) => {
  document.documentElement.dataset.glisseRefraction = next === "liquid-glass" ? "on" : "off";
  Tessera.setMaterial(next);
});

function flowDegraded() {
  shape.value = "round";
  void realign();
  void save();
}

watch(theme, (next) => {
  Tessera.setTheme(next);
  void save();
});

onMounted(async () => {
  const saved = await loadPreferences().catch(() => null);
  if (saved) {
    material.value = saved.material ?? "solid";
    const applied = Tessera.setDesign(saved.design, { material: material.value });
    design.value = applied.design;
    shape.value = saved.shape ? Tessera.setShape(saved.shape) : applied.shape;
    theme.value = saved.theme;
    Tessera.setTheme(saved.theme);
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
  if (pageContent.value) Tessera.init(pageContent.value);
});
onBeforeUnmount(() => document.removeEventListener("tessera:flow-degraded", flowDegraded));

</script>

<template>
  <header class="ts-navbar app-bar">
    <div class="brand">
      <span class="mark" aria-hidden="true"><i /><i /><i /><i /></span>
      TesseraUI
    </div>
    <nav class="ts-segmented ts-sm" role="radiogroup" aria-label="页面">
      <label v-for="item in pages" :key="item.id">
        <input v-model="page" type="radio" name="page" :value="item.id" />
        <span>{{ item.label }}</span>
      </label>
    </nav>
  </header>

  <div class="app-controls">
    <div class="ts-segmented ts-sm" role="radiogroup" aria-label="风格">
      <label v-for="item in [['tessera', 'TesseraUI'], ['liquid', 'LiquidUI'], ['fusion', '结合版']] as const" :key="item[0]">
        <input type="radio" name="design" :value="item[0]" :checked="design === item[0]" @change="chooseDesign(item[0])" />
        <span>{{ item[1] }}</span>
      </label>
    </div>
    <div class="ts-segmented ts-sm" role="radiogroup" aria-label="外观">
      <label v-for="item in [['tile', '拼贴'], ['round', '圆融'], ['flow', '流韵']] as const" :key="item[0]">
        <input type="radio" name="shape" :value="item[0]" :checked="shape === item[0]" @change="chooseShape(item[0])" />
        <span>{{ item[1] }}</span>
      </label>
    </div>
    <button type="button" class="ts-button ts-sm ts-pressable ts-state" aria-haspopup="dialog" @click="settings && Tessera.openDialog(settings)">设置</button>
    <div class="ts-segmented ts-sm" role="radiogroup" aria-label="主题">
      <label v-for="item in [['system', '跟随系统'], ['light', '浅色'], ['dark', '深色']] as const" :key="item[0]">
        <input v-model="theme" type="radio" name="theme" :value="item[0]" />
        <span>{{ item[1] }}</span>
      </label>
    </div>
  </div>

  <dialog ref="settings" class="ts-dialog" aria-labelledby="app-settings-title">
    <h2 id="app-settings-title" class="ts-dialog-title">设置</h2>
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
    </div>
    <div class="ts-dialog-actions ts-tiles">
      <button type="button" class="ts-button ts-primary ts-pressable ts-state" @click="settings && Tessera.closeDialog(settings)">完成</button>
    </div>
  </dialog>

  <main v-if="ready" ref="pageContent" class="app-page">
    <KeepAlive>
      <component :is="pages.find((item) => item.id === page)!.view" v-bind="page === 'overview' ? { design, material } : {}" @choose-design="chooseDesign" />
    </KeepAlive>
  </main>
</template>
