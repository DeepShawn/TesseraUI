<script setup lang="ts">
// 应用信息由 Rust 后端的 app_info 命令给出；在浏览器里打开时显示网页版的信息。
import { onMounted, ref } from "vue";
import { appInfo, native, openLink, type AppInfo } from "../backend";

const info = ref<AppInfo | null>(null);
const failed = ref("");
onMounted(async () => {
  try {
    info.value = await appInfo();
  } catch (error) {
    failed.value = String(error);
  }
});
</script>

<template>
  <section class="grid">
    <article class="ts-card card">
      <span class="ts-overline">关于</span>
      <h2 class="ts-title-2">TesseraUI</h2>
      <p>面向 Apple、Android、Windows 与 Web 的跨平台 UI 设计标准库。LiquidUI 已并入其中，三种风格共用全部组件。</p>
      <p v-if="failed" class="ts-banner" data-tone="danger">读取应用信息失败：{{ failed }}</p>
      <dl v-else-if="info" class="ts-dl">
        <div><dt>版本</dt><dd>{{ info.version }}</dd></div>
        <div><dt>运行于</dt><dd>{{ native ? "桌面 / 手机应用（Tauri）" : "浏览器" }}</dd></div>
        <div><dt>系统</dt><dd>{{ info.os }} · {{ info.arch }}</dd></div>
        <div v-if="info.tauri"><dt>Tauri</dt><dd>{{ info.tauri }}</dd></div>
      </dl>
      <p>{{ native ? "界面偏好保存在系统的应用配置目录（preferences.json），由 Rust 后端读写。" : "在浏览器里，界面偏好保存在本机的 localStorage。" }}</p>
      <div class="row">
        <button type="button" class="ts-button ts-pressable ts-state" @click="openLink('https://github.com/DeepShawn/TesseraUI')">GitHub 仓库</button>
      </div>
    </article>
  </section>
</template>
