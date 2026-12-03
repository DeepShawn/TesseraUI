<script setup lang="ts">
// LiquidUI 的 Vue 组件。结合版下它们用 TesseraUI 的颜色（见 90-liquid-glass.css）。
import { ref } from "vue";
import {
  Button, Checkbox, Dialog, Glass, Input, Menu, Progress, RadioGroup, SearchField,
  SegmentedControl, Sheet, Slider, Spinner, Stepper, Switch, TabBar, Toolbar,
} from "liquid-ui";

const wifi = ref(true);
const volume = ref(40);
const range = ref("week");
const tab = ref("home");
const name = ref("");
const dialog = ref(false);
const sheet = ref(false);
const menu = [{ label: "复制" }, { label: "分享" }, "separator", { label: "删除", destructive: true }];
</script>

<template>
  <section class="grid">
    <article class="ts-card card liquid-gallery-stage">
      <h3 class="ts-title-3">液态玻璃与导航</h3>
      <div class="glass-stage">
        <img class="glass-stage-backdrop" src="../../../../demo/liquid-upstream-backdrop.webp" data-glisse-backdrop alt="" />
        <TabBar v-model="tab" class="glass-stage-navigation" aria-label="标签栏" :items="[{ value: 'home', label: '首页' }, { value: 'search', label: '搜索' }, { value: 'me', label: '我的' }]" />
        <div class="glass-stage-content">
          <Glass class="glass-preview-sample" variant="regular"><strong>Liquid Glass</strong></Glass>
          <Toolbar aria-label="编辑" :items="[[{ label: '撤销' }, { label: '重做' }]]" />
        </div>
      </div>
    </article>

    <article class="ts-card card">
      <h3 class="ts-title-3">操作</h3>
      <div class="row">
        <Button variant="filled">继续</Button>
        <Button>取消</Button>
        <Button destructive>删除</Button>
        <Button loading>保存中</Button>
        <Menu aria-label="更多" :items="menu" />
      </div>
    </article>

    <article class="ts-card card">
      <h3 class="ts-title-3">选择</h3>
      <div class="row">
        <Switch v-model="wifi" aria-label="Wi-Fi" />
        <span class="ts-caption">Wi-Fi {{ wifi ? "已开启" : "已关闭" }}</span>
      </div>
      <label class="row"><Checkbox default-checked /> 显示隐藏文件</label>
      <SegmentedControl v-model="range" aria-label="范围" style="width: 100%" :items="[{ value: 'day', label: '日' }, { value: 'week', label: '周' }, { value: 'month', label: '月' }]" />
      <RadioGroup aria-label="外观" orientation="horizontal" default-value="auto" :items="[{ value: 'auto', label: '自动' }, { value: 'light', label: '浅色' }, { value: 'dark', label: '深色' }]" />
    </article>

    <article class="ts-card card">
      <h3 class="ts-title-3">数值与文本</h3>
      <Slider v-model="volume" aria-label="音量" />
      <div class="row">
        <Progress aria-label="进度" :value="volume / 100" />
        <Stepper aria-label="份数" :default-value="1" :min="1" :max="10" />
        <Spinner aria-label="加载中" />
      </div>
      <Input v-model="name" aria-label="名称" placeholder="名称" />
      <SearchField aria-label="搜索" placeholder="搜索" />
    </article>

    <article class="ts-card card">
      <h3 class="ts-title-3">浮层</h3>
      <div class="row">
        <Button @click="dialog = true">打开对话框</Button>
        <Button @click="sheet = true">打开面板</Button>
      </div>
      <Dialog v-model:open="dialog" title="删除文件？" description="删除后无法恢复。">
        <template #actions>
          <Button @click="dialog = false">取消</Button>
          <Button variant="filled" destructive @click="dialog = false">删除</Button>
        </template>
      </Dialog>
      <Sheet v-model:open="sheet" title="底部面板">
        <p style="padding: 0 24px 24px; margin: 0">向下拖动可关闭。</p>
      </Sheet>
    </article>
  </section>
</template>
