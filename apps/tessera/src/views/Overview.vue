<script setup lang="ts">
import type { Design, Material } from "@tessera/tessera.js";

defineProps<{ design: Design; material: Material }>();
const emit = defineEmits<{ chooseDesign: [design: Design] }>();

const designs: { id: Design; name: string; text: string; traits: string[] }[] = [
  {
    id: "tessera",
    name: "TesseraUI",
    text: "马赛克镶嵌：石色为底，孔雀釉为唯一操作色，标题用软衬线。成组的控件是一块块釉面砖，按下时下沉。",
    traits: ["拼贴外观", "实色材质", "Fraunces 与思源宋体"],
  },
  {
    id: "liquid",
    name: "LiquidUI",
    text: "使用系统色、系统字体和胶囊形状。可在设置中为栏与浮层开启液态玻璃。",
    traits: ["圆融外观", "系统字体"],
  },
  {
    id: "fusion",
    name: "结合版",
    text: "在 Tessera 的矿物色与软衬线上使用 LiquidUI 的控件形状与按压效果。",
    traits: ["流韵外观", "Tessera 配色"],
  },
];
</script>

<template>
  <section v-if="material === 'liquid-glass'" class="glass-stage overview-glass" aria-label="液态玻璃预览">
    <img class="glass-stage-backdrop" src="../../../../demo/liquid-backdrop.webp" data-glisse-backdrop alt="" />
    <div class="glass-preview-clear" data-liquid-glass="clear" aria-hidden="true"></div>
    <div class="glass-stage-content">
      <div class="ts-card glass-preview-sample" data-liquid-glass="regular">
        <h2 class="ts-title-2">Liquid Glass</h2>
        <p class="ts-secondary ts-body-sm">背景折射与边缘高光</p>
      </div>
    </div>
  </section>
  <section class="grid">
    <article v-for="item in designs" :key="item.id" class="ts-card card" :data-liquid-glass="material === 'liquid-glass' ? 'regular' : undefined">
      <span class="ts-overline">风格</span>
      <h2 class="ts-title-2">{{ item.name }}</h2>
      <p>{{ item.text }}</p>
      <div class="row">
        <span v-for="trait in item.traits" :key="trait" class="ts-tag">{{ trait }}</span>
      </div>
      <div class="row">
        <button
          type="button"
          class="ts-button ts-pressable ts-state"
          :class="{ 'ts-primary': design !== item.id }"
          :disabled="design === item.id"
          @click="emit('chooseDesign', item.id)"
        >
          {{ design === item.id ? "正在使用" : `切换到 ${item.name}` }}
        </button>
      </div>
    </article>
  </section>
</template>
