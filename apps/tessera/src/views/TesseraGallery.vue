<script setup lang="ts">
// TesseraUI 的 Web 组件：写好类名与 data-* 属性，Tessera.init() 绑定交互（App.vue 在页面挂载后调用）。
import Tessera from "@tessera/tessera.js";

const notify = () => Tessera.toast("已保存", { type: "success" });
async function remove() {
  const ok = await Tessera.confirm({ title: "删除这个文件？", message: "删除后无法恢复。", confirmText: "删除", danger: true });
  Tessera.toast(ok ? "已删除" : "已取消");
}
</script>

<template>
  <section class="grid">
    <article class="ts-card card">
      <h3 class="ts-title-3">按钮</h3>
      <div class="row">
        <button type="button" class="ts-button ts-primary ts-pressable ts-state" @click="notify">保存</button>
        <button type="button" class="ts-button ts-pressable ts-state">取消</button>
        <button type="button" class="ts-button ts-danger ts-pressable ts-state" @click="remove">删除…</button>
      </div>
    </article>

    <article class="ts-card card">
      <h3 class="ts-title-3">开关与选择</h3>
      <label class="ts-check"><input type="checkbox" role="switch" class="ts-switch" checked /> Wi-Fi</label>
      <label class="ts-check"><input type="checkbox" role="switch" class="ts-switch" /> 蓝牙</label>
      <label class="ts-check"><input type="checkbox" class="ts-checkbox" checked /> 自动更新</label>
      <div class="ts-segmented" role="radiogroup" aria-label="范围">
        <label><input type="radio" name="range" value="day" checked /><span>日</span></label>
        <label><input type="radio" name="range" value="week" /><span>周</span></label>
        <label><input type="radio" name="range" value="month" /><span>月</span></label>
      </div>
    </article>

    <article class="ts-card card">
      <h3 class="ts-title-3">输入</h3>
      <label class="ts-label" for="tessera-name">名称</label>
      <div class="ts-input"><input id="tessera-name" placeholder="输入名称" /></div>
      <div class="ts-progress-label"><span>音量</span></div>
      <div class="ts-slider" data-value="60" data-unit="%" aria-label="音量" />
      <div class="ts-progress-label"><span>上传中</span><span>35%</span></div>
      <div class="ts-progress" data-value="35" aria-label="上传进度" />
    </article>

    <article class="ts-card card">
      <h3 class="ts-title-3">列表</h3>
      <ul class="ts-list">
        <li><button type="button" class="ts-list-item ts-state"><span class="ts-avatar ts-pigment-lapis">设</span><span class="ts-grow"><span class="ts-label">设计评审</span><span class="ts-caption">今天 14:00</span></span></button></li>
        <li><button type="button" class="ts-list-item ts-state"><span class="ts-avatar ts-pigment-olive">发</span><span class="ts-grow"><span class="ts-label">发布检查</span><span class="ts-caption">对比度 600 / 600 通过</span></span><span class="ts-tag ts-success">就绪</span></button></li>
      </ul>
    </article>

    <article class="ts-card card">
      <h3 class="ts-title-3">提示</h3>
      <div class="ts-banner"><div class="ts-banner-body"><span class="ts-banner-title">已切换风格</span>页头可在 TesseraUI、LiquidUI 与结合版之间切换。</div></div>
      <div class="ts-banner" data-tone="warning"><div class="ts-banner-body">液态玻璃会实时计算折射，可能增加耗电。</div></div>
    </article>
  </section>
</template>
