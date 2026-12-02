<script setup lang="ts">
import type { Design } from "@tessera/tessera.js";

defineProps<{ design: Design }>();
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
    text: "Apple 的 Liquid Glass：系统色与系统字体，胶囊形状。栏与浮层是会折射的玻璃，开关和滑块按住时变成透镜。",
    traits: ["圆融外观", "液态玻璃", "系统字体"],
  },
  {
    id: "fusion",
    name: "结合版",
    text: "两者结合：保留 Tessera 的矿物色与软衬线，形状、玻璃材质与控件手感取自 LiquidUI。",
    traits: ["流韵外观", "液态玻璃", "Tessera 配色"],
  },
];
</script>

<template>
  <section class="grid">
    <article v-for="item in designs" :key="item.id" class="ts-card card" :data-liquid-glass="design !== 'tessera' ? 'regular' : undefined">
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
