# TesseraUI · Web

TesseraUI 的 Web 实现由样式表与原生 ES 模块组成，提供设计规范所列的全部 84 个组件，有 TesseraUI、LiquidUI 与结合版三种风格。可选的 Liquid Glass 材质与 LiquidUI 的 Vue 3 组件随 `dist/` 提供，均由内置的 LiquidUI（Glisse）源码构建。

## 文件

| 文件 | 说明 |
|---|---|
| `dist/tessera.css` | 设计令牌（CSS 自定义属性）与全部组件样式 |
| `dist/tokens.css` | 仅包含设计令牌 |
| `dist/tessera.js` | 入口：汇总核心与全部组件模块，提供 `init()` |
| `dist/core.js` | 核心：弹簧动画、手势工具、浮层定位、主题切换、输入法保护，以及 v0.1 的组件交互 |
| `dist/liquid-glass.js` | 可选的 Liquid Glass 材质，包含折射、边缘高光和样式；自带 Vue 运行时，按需加载，页面本身不必用 Vue |
| `dist/liquid-ui.js`、`dist/liquid-ui.css` | LiquidUI 的 Vue 3 组件（Vue 3.5+ 由使用方提供），导入即插入样式 |
| `dist/modules/*.js` | 组件模块：`forms`、`pickers`、`navigation`、`data`、`feedback`、`layout`、`gestures` |
| `dist/tokens.mjs`、`dist/tokens.json` | 已解析的设计令牌，供脚本与工具读取 |
| `dist/icons.mjs` | 图标 SVG 字符串与分类表 |
| `src/css/*.css` | 组件样式源文件，构建时按文件名顺序合并 |
| `src/*.js`、`src/modules/*.js` | 运行时源文件 |
| `liquid/` | 内置的 LiquidUI（Glisse）：源码 `src/`、单元测试 `test/`、给编程助手用的 `skill/`、MIT 许可证 |

`dist/` 由 `npm run build` 生成，请勿手动修改。

## 使用

```html
<link rel="stylesheet" href="dist/tessera.css">
<script type="module">
  import Tessera from './dist/tessera.js';
  Tessera.init();
</script>
```

`Tessera.init(root?)` 按类名初始化 `root`（默认为整个文档）范围内的全部组件；对同一元素重复调用是安全的，动态插入内容后可再次调用。

只需要部分组件时，可以单独引入模块：

```js
import { slider, datePicker } from './dist/modules/forms.js';
```

## 风格

```js
Tessera.setDesign('liquid');  // LiquidUI 令牌：Geist、圆融与液态玻璃；真实控件请使用下方 Vue 接口
Tessera.setDesign('fusion');  // 结合版：Tessera 的配色与软衬线，流韵外观，液态玻璃，玻璃开关与滑块
Tessera.setDesign('tessera'); // 默认：拼贴外观，实色
```

`setDesign()` 会一并套用该风格的外观与材质，并返回实际使用的 `{ design, shape, material }`。可传 `{ material: 'solid' }` 指定材质，或传 `{ preset: false }` 保留当前外观与材质。设备不适合流韵时改用圆融，可用 `{ force: true }` 强制启用。`<html data-design="liquid">` 可声明风格，首次调用 `Tessera.init()` 时会补上省略的 `data-shape` 与 `data-material`。切换完成后派发 `tessera:design` 事件。

### LiquidUI 组件

LiquidUI 的 23 个组件是 Vue 3 组件，说明见 [`liquid/skill/components.md`](liquid/skill/components.md)。在 Vue 里：

- `value`、`checked`、`open` 用 `v-model`：Switch、Checkbox 的 `v-model` 是 `checked`，Dialog、Sheet、Modal 用 `v-model:open`，其余是 `value`。也可以用 `default-value` 等不受控写法，或监听 `@value-change`、`@checked-change`、`@open-change`。
- 要渲染的内容（`icon`、`title`、`actions` 等）可以传字符串、VNode，或写成同名插槽：`<template #actions>…</template>`。
- 组件上的 `ref` 拿到的是组件实例，`.element` 是它的 DOM 元素。

```vue
<script setup>
import { ref } from 'vue';
import { Button, Switch, Dialog } from 'tesseraui/platforms/web/dist/liquid-ui.js';
const wifi = ref(true);
const open = ref(false);
</script>

<template>
  <Switch v-model="wifi" aria-label="Wi-Fi" />
  <Button variant="filled" @click="open = true">删除…</Button>
  <Dialog v-model:open="open" title="删除文件？">
    <template #actions><Button @click="open = false">取消</Button></template>
  </Dialog>
</template>
```

在结合版下，它们的 `--lg-*` 变量取自 Tessera 令牌，和 Tessera 组件放在同一页面也协调。[`demo/liquid.html`](../../demo/liquid.html) 展示全部组件，完整的应用示例见 [`apps/tessera`](../../apps/tessera)。

组件同步正式上游 Vue 版 `DeepShawn/LiquidUI@090f183`；来源、保留的无障碍差异及上游像素回归见 [`liquid/UPSTREAM.md`](liquid/UPSTREAM.md)。组件的光学与动画逻辑沿用 LiquidUI 原有实现：`liquid/src/internal/hooks.ts` 在 Vue 的响应式与生命周期上提供 `useState`、`useEffect` 等原有写法所需的语义，组件对外仍是标准的 Vue 组件。开发 LiquidUI 时运行 `npm run test:liquid` 与 `npm run typecheck:liquid`。

## Liquid Glass

用 `Tessera.setMaterial('liquid-glass')` 或 `<html data-material="liquid-glass">` 为导航栏、标签栏、菜单、Toast、气泡卡片、对话框、底部面板和抽屉启用液态玻璃。它可以与拼贴、圆融、流韵任一外观搭配。`setMaterial('glass')` 切换到原有毛玻璃，`setMaterial('solid')` 恢复默认全局材质。原有的 `true` 和 `false` 参数仍可使用。

单个容器可用 `data-liquid-glass="regular"`，在底图上使用透明度更高的材质时可选 `clear`。给位于玻璃后方的同源图像或容器加 `data-glisse-backdrop`，供 Glisse 计算边缘折射。下面的例子在调用 `Tessera.init()` 后生效。

```html
<section style="position: relative">
  <img data-glisse-backdrop src="./cover.jpg" alt="" style="display: block; width: 100%">
  <div class="ts-card" data-liquid-glass="regular" style="position: absolute; inset: auto 16px 16px">
    照片说明
  </div>
</section>
```

Tessera / Fusion 下，Glisse 的 `--lg-*` 变量在 `.ts-liquid-pane` 上映射到 Tessera 令牌（Liquid 风格保留上游值）（`--ts-material-glass`、`--ts-shadow-color`、`--ts-text-primary`、`--ts-accent-solid`、`--ts-focus-ring` 等），所以材质跟随 TesseraUI 的浅色、深色主题和三种外观的圆角。开启增强对比度、系统降低透明度或强制颜色时，界面回退到实色。浏览器支持决定折射方式。Liquid Glass 由 `liquid/` 中内置的 LiquidUI（Glisse）源码构建，不再依赖外部仓库。

## 声明式组件

在 HTML 上写好类名与 `data-*` 属性，`init()` 会自动绑定交互。

| 组件 | 写法 |
|---|---|
| Switch | `<input type="checkbox" role="switch" class="ts-switch">`，加 `.ts-glass` 启用毛玻璃滑块 |
| SegmentedControl | `.ts-segmented` 内放 `<label><input type="radio"><span>…</span></label>` |
| Tabs | `.ts-tabs` 内放 `role="tab"` 的按钮 |
| TextArea | `.ts-input.ts-textarea[data-autosize]` 内放 `<textarea>` |
| PasswordField | `.ts-input.ts-password` 内放 `<input type="password">` |
| NumberInput | `.ts-number` 内放 `<input min max step value>` |
| OTPInput | `.ts-otp[data-length="6"]`，输满时派发 `complete` 事件 |
| Autocomplete | `.ts-autocomplete[data-options='[...]']` 内放 `.ts-input > input` |
| TagInput | `.ts-input.ts-taginput[data-value="a,b"]` 内放 `<input>` |
| Slider | `.ts-slider[data-min][data-max][data-step][data-value]`；范围滑块的 `data-value` 写成 `"20,80"` |
| Rating | `.ts-rating[data-value][data-max]`，只读加 `data-readonly` |
| FileUpload | `.ts-upload[data-multiple][data-accept]`，派发 `files` 事件 |
| Form | `form.ts-form`，提交时用中文提示标出不合规的表单项 |
| DatePicker / DateRangePicker / TimePicker | `.ts-input.ts-datepicker`、`.ts-daterange`、`.ts-timepicker`，内放 `<input>` |
| ColorPicker | 输入框 `.ts-input.ts-colorfield`，内嵌面板 `.ts-colorpicker-inline` |
| Calendar | `.ts-calendar-inline[data-mode][data-months][data-value]` |
| Sidebar | `.ts-sidebar`，折叠按钮加 `data-sidebar-toggle` |
| Pagination | `.ts-pagination[data-total][data-page]` |
| ContextMenu | 目标元素加 `data-context-menu="菜单 id"` |
| Menu | 触发按钮加 `data-menu="菜单 id"` |
| Anchor | `nav.ts-anchor` 内放 `<a href="#区块 id">` |
| Table | `table.ts-table`，可排序的表头加 `data-sortable`，筛选框 id 写在 `data-filter` |
| Tree | `ul.ts-tree`，每项 `<li><div class="ts-tree-row">…</div><ul>…</ul></li>` |
| Accordion | `.ts-accordion` 内放 `<details>`，加 `data-single` 时同时只展开一项 |
| Tooltip | 任意元素加 `data-tooltip="文字"`；页面上的 `title` 属性会被自动替换 |
| Popover | 触发按钮加 `data-popover="面板 id"` |
| Carousel | `.ts-carousel > .ts-carousel-track > 幻灯片`，`data-peek` 露出两侧，`data-autoplay="毫秒"` 自动播放 |
| ImageViewer | `<img data-viewer="组名">` |
| CodeBlock | `.ts-code[data-lang][data-lines] > pre` |
| CodeEditor | `.ts-code-editor[data-lang][data-label][data-indent][data-readonly] > textarea`；`el._tsEditor.setDiagnostics([{ line, message }])`，`change` 事件。Tab / Shift+Tab 缩进，Esc 后 Tab 离开 |
| HexView | `hexView(el, { data: Uint8Array, highlights: [{ from, to, tone, label }], columns })`；`select` 事件，`selectionHex` 取选中的十六进制 |
| Banner | `.ts-banner[data-tone][data-dismissible]` |
| Drawer | `aside.ts-drawer`，触发按钮加 `data-drawer="抽屉 id"`，关闭按钮加 `data-close` |
| Progress | `.ts-progress[data-value]`、`.ts-progress[data-indeterminate]`、`.ts-ring[data-value]` |
| Spinner | `<span class="ts-spinner"></span>` |
| SplitPane | `.ts-split[data-position][data-persist]`，内放两个子元素 |
| ScrollArea | `.ts-scroll-area` |
| SwipeAction | `.ts-swipe > .ts-swipe-content + .ts-swipe-actions` |
| PullToRefresh | `.ts-ptr > .ts-ptr-content`，派发 `refresh` 事件，处理完调用 `event.detail.done()` |
| IndexBar | 滚动容器加 `data-indexbar`，分组标题加 `data-index="A"` |

## 命令式接口

| 接口 | 说明 |
|---|---|
| `setTheme(theme)` / `setContrast(on)` | 切换主题、增强对比度 |
| `setMaterial(material)` | 切换全局材质，可选 `'solid'`（默认）、`'glass'`（毛玻璃）或 `'liquid-glass'`（液态玻璃） |
| `setShape(shape, { force })` | 切换外观：`'tile'`（拼贴，默认）、`'round'`（圆融）或 `'flow'`（流韵），等同于在 `<html>` 上写 `data-shape`。设备不适合流韵时自动改用圆融（`force: true` 可强制），返回实际使用的外观 |
| `flowCapable()` | 设备是否适合流韵：没有打开“减弱动态效果”、没有开省流量、CPU 不少于 6 核、内存不少于 4GB |
| `haptic(kind)` | 触感反馈，五档：`'selection'`、`'light'`、`'medium'`、`'success'`、`'warning'`。Android 浏览器使用 Vibration API；iOS Safari 18+ 借用系统开关控件的触感（只有一种强度）；桌面浏览器无效果。返回是否触发，不支持时静默降级。须在用户操作的回调中调用 |
| `tessera:flow-degraded` 事件 | 流韵因持续掉帧（`reason: 'fps'`）或电量低（`'battery'`）自动退回圆融时，在 `document` 上派发 |
| `toast(message, options?)` | 提示消息 |
| `openDialog(dialog)` / `closeDialog(dialog)` | 打开或关闭 `<dialog class="ts-dialog">` |
| `confirm(options)` | 确认框，返回 `Promise<boolean>` |
| `actionSheet(options)` | 操作面板，返回被选中项的索引，取消为 `-1` |
| `bottomSheet(element, options?)` / `drawer(element)` | 底部抽屉、侧边抽屉，返回 `{ open, close }` |
| `commandPalette(options)` | 命令面板，默认绑定 ⌘K / Ctrl+K |
| `wheel(element, { columns, onChange })` | 滚轮选择器 |
| `calendar(element, options)` / `colorPicker(element, options)` | 内嵌日历、颜色选择器 |
| `popover(trigger, panel)` / `contextMenu(target, menu)` / `menu(trigger, menu)` | 浮层绑定 |
| `pagination(element, { total, page, onChange })` | 分页 |
| `infiniteScroll(list, { onLoad })` | 上拉加载，`onLoad` 返回 `false` 表示没有更多 |
| `setProgress(element, value)` | 设置进度，`null` 为不确定进度 |
| `onCommittedInput(input, callback)` | 仅在输入法完成组合后回调 |
| `Spring` | 可中断、可继承速度的弹簧动画类 |
| `place(anchor, panel, options)` | 把浮层放到锚点旁，放不下时自动翻转 |
| `icon(name, options?)` | 创建图标元素 |

组件派发的事件都会冒泡，取值在 `event.detail` 中，例如滑块的 `input` / `change` 事件携带 `detail.value`。

## 浏览器支持

支持 Chrome、Edge、Safari、Firefox 的最新两个版本。`linear()` 缓动、`backdrop-filter`、`scrollend` 事件与 View Transitions 在不支持的浏览器中会自动降级。
