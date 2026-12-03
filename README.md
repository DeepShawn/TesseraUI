
<h1 align="center">TesseraUI</h1>

<p align="center">面向 Apple、Android、Windows 与 Web 的跨平台 UI 设计标准库</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-0F6B63.svg"></a>
  <img alt="Version" src="https://img.shields.io/badge/version-0.7.0-1F1B16.svg">
  <img alt="WCAG 2.1 AA" src="https://img.shields.io/badge/WCAG%202.1-AA-3D6B1C.svg">
  <img alt="Platforms" src="https://img.shields.io/badge/platforms-Apple%20%7C%20Android%20%7C%20Windows%20%7C%20Web-B7862B.svg">
</p>

---

## 在线预览

在浏览器中体验 TesseraUI 的三种风格、三种外观与 Web 组件。TesseraUI 默认实色；LiquidUI 与结合版展示页默认开启液态玻璃，并尊重已保存的材质选择。默认分支更新后，GitHub Actions 会重新构建并部署预览。[打开预览](https://wd-fz.github.io/TesseraUI/) · [液态玻璃设置](https://wd-fz.github.io/TesseraUI/demo/#settings) · [LiquidUI 组件](https://wd-fz.github.io/TesseraUI/demo/liquid.html?design=liquid) · [釉光结合版](https://wd-fz.github.io/TesseraUI/demo/liquid.html?design=fusion)

## 简介

TesseraUI 是一套跨平台 UI 设计标准库，包含设计规范、设计令牌（Design Tokens）、图标库与组件实现。全部视觉参数集中定义在一组 JSON 源文件中，由构建工具导出为 SwiftUI、Jetpack Compose、WinUI 3 与 CSS 的原生格式，从而保证四个平台的界面在颜色、字体、间距、圆角、阴影与动效上保持一致。

库名取自 *tessera*，即马赛克镶嵌所用的小块石片。TesseraUI 以此确立其设计语言：

| 识别要素 | 说明 |
|---|---|
| **拼贴** | 成组的控件由独立的“砖”构成，砖与砖之间以 3px 缝隙分隔，不使用分割线；整组外角大、内角小。 |
| **釉面砖** | 可操作的控件呈凸起状，带有顶部釉光与底部砖厚，按下时下沉；输入类控件呈凹槽状。 |
| **软衬线** | 标题使用圆角衬线字体 Fraunces 与思源宋体，正文使用 Instrument Sans 与各平台系统黑体。 |
| **矿物色** | 以暖调石色为底，孔雀釉色 `#0F6B63` 为唯一操作色，另有五种矿物颜料用于装饰。 |

TesseraUI 提供三种外观，共用全部组件代码，每次更新同时生效，详见[设计规范 0.4 节](docs/spec.md#04-三种外观拼贴圆融与流韵)：

| 外观 | 特点 |
|---|---|
| **拼贴**（默认） | 圆角方砖，成组时留 3px 砖缝；砖有釉光与砖厚，按下时下沉。 |
| **圆融** | 胶囊与大圆角，成组控件合成一整块，没有砖缝和任何分割线；按下是轻轻一捏。 |
| **流韵** | 以圆融为基础，圆角介于方砖与胶囊之间，按下时变成胶囊；水波、涟漪、液面张力等流体动效与触感反馈。只在性能较好的设备上启用，否则自动改用圆融。 |

### 三种风格：TesseraUI、LiquidUI 与结合版

[LiquidUI](https://github.com/DeepShawn/LiquidUI)（Glisse）的正式 Vue 版以 `vue-v1.0.2` / `090f183` 固定到本仓库。LiquidUI 模式直接使用上游 Vue 控件，并去除 Tessera 对折射、模糊、高光与阴影的覆盖。Tessera 的 84 个组件继续支持三套令牌配色；它们与上游 Vue 控件是不同的组件接口。详见[来源与像素回归](platforms/web/liquid/UPSTREAM.md)及[设计规范](docs/spec.md#05-三种风格tesserauiliquidui-与结合版)。

| 风格 | 颜色与字体 | 默认外观与材质 | 控件 |
|---|---|---|---|
| **TesseraUI**（默认） | 石色、孔雀釉、矿物颜料；Fraunces 与思源宋体标题 | 拼贴 · 实色 | 釉面砖，按下下沉 |
| **LiquidUI** | 上游控件颜色与 Geist 字体；中文使用系统回退 | 圆融 · 液态玻璃 | 上游 Vue 组件的几何、光学与弹簧；真实 SegmentedControl / TabBar 导航 |
| **结合版** | 暖石、孔雀釉、陶土与软衬线 | 流韵 · 液态玻璃 | 釉光工作台：实色内容卡片、非对称砖角与玻璃操作层；可搜索、收藏、筛选及查看详情 |

LiquidUI 的 23 个组件（Button、Switch、Slider、SegmentedControl、TabBar、Sheet 等）与上游正式 **Vue 3** 版同步并随库提供，支持 `v-model`、具名插槽与事件：源码在 `platforms/web/liquid/`，打包为 `dist/liquid-ui.js` 与 `dist/liquid-ui.css`。结合版下，这些组件同样改用 TesseraUI 的颜色。

### 应用：Vue 前端，Rust 后端

[`apps/tessera`](apps/tessera) 是 TesseraUI 的展示应用，使用 Vue 3 + Vite 前端和 Tauri 2（Rust）后端。它打包为网页、Windows、macOS、Linux、Android、iOS 与 iPadOS 应用，可以切换三种风格、三种外观、材质与主题。Rust 后端提供应用信息，并把界面偏好保存在系统的应用配置目录里。[打开网页版](https://wd-fz.github.io/TesseraUI/app/)

完整说明见[设计规范](docs/spec.md)。

## 特性

- **单一数据源**：颜色、字体、间距、圆角、阴影、层级、断点与动效均定义于 `tokens/*.json`，一次修改即同步至四个平台。
- **三种风格**：TesseraUI、LiquidUI 与二者的结合版，一键切换配色、字体、外观、材质与控件手感；LiquidUI 的配色同样写在设计令牌里（`tokens/design.json`）。
- **多外观支持**：每个语义颜色均提供浅色、深色以及两套增强对比度取值，默认跟随系统设置；形状可在“拼贴”“圆融”“流韵”三种外观之间切换。
- **无障碍**：600 项对比度检查（TesseraUI 与 LiquidUI 两套配色）全部符合 WCAG 2.1 AA；支持键盘操作、读屏软件、减弱动态效果与降低透明度。
- **物理化动效**：位移与缩放统一使用弹簧动画，可随时中断并继承手势速度；纯 CSS 场景提供由数值模拟生成的 `linear()` 弹簧曲线。
- **中文输入法适配**：输入组件在拼音组合输入期间不触发搜索、校验与字数统计，回车亦不提交表单。
- **图标库**：首批 157 个图标（141 个线性、16 个实心），统一 24×24 网格与 1.5px 线宽。
- Web 组件直接使用 CSS 和 ES Modules。Liquid Glass 材质与 LiquidUI 组件由内置的 LiquidUI（Glisse）源码构建，启用时按需加载。

## 平台支持

| 平台 | 技术栈 | 最低版本 | 当前提供 | 状态 |
|---|---|---|---|---|
| Web | CSS + ES Modules | 主流浏览器最新两个版本 | 设计令牌、84 个组件、运行时脚本、图标 | 可用 |
| Apple | SwiftUI | iOS 17、macOS 14、visionOS 1 | 设计令牌、首批 22 个组件、图标 | 预览，已在持续集成中编译 |
| Android | Jetpack Compose | API 24 | 设计令牌、主题、首批 22 个组件、图标，及 View 系统 XML 资源 | 预览，已编译并通过截图对比 |
| Windows | WinUI 3（Windows App SDK 1.6） | Windows 10 1809 | 设计令牌、系统控件样式、首批 22 个组件、图标 | 预览，已在持续集成中编译 |

## 快速开始

### Web

在页面中引入样式表与运行时脚本：

```html
<link rel="stylesheet" href="platforms/web/dist/tessera.css">

<button class="ts-button ts-primary ts-pressable ts-state">保存</button>

<label class="ts-check">
  <input type="checkbox" role="switch" class="ts-switch">
  Wi-Fi
</label>

<script type="module">
  import Tessera from './platforms/web/dist/tessera.js';

  Tessera.init();                                // 初始化页面上的全部组件与输入法保护
  Tessera.toast('已保存', { type: 'success' });  // 显示提示消息
  Tessera.setTheme('dark');                      // 'light' | 'dark' | 'system'

  const ok = await Tessera.confirm({ title: '删除文件？', danger: true });  // 替代 window.confirm()
</script>
```

外观默认跟随系统，也可通过根元素属性手动指定：

| 属性 | 取值 | 作用 |
|---|---|---|
| `data-theme` | `light`、`dark` | 指定浅色或深色主题 |
| `data-contrast` | `more` | 启用增强对比度 |
| `data-design` | `liquid`、`fusion` | 切换到 [LiquidUI 风格或结合版](platforms/web/README.md#风格)；建议用 `Tessera.setDesign('liquid')`，会一并套用该风格的外观与材质 |
| `data-material` | `glass`、`liquid-glass` | 启用毛玻璃或 [Liquid Glass](platforms/web/README.md#liquid-glass) |
| `data-shape` | `round`、`flow` | 启用圆融外观（胶囊与大圆角，没有砖缝和分割线）或流韵外观（流体动效与触感，建议通过 `Tessera.setShape('flow')` 打开，会先检测设备性能） |
| `data-motion` | `reduce` | 减弱动态效果 |

### Apple

通过 Swift Package Manager 添加 `platforms/apple` 目录：

```swift
import TesseraUI

Button("保存") { }
    .buttonStyle(.tessera(.primary))

Toggle("Wi-Fi", isOn: $wifi)
    .toggleStyle(.tesseraSwitch(glass: true))

TesseraSegmentedControl(["列表", "网格", "看板"], selection: $view)

Text("区块标题")
    .tesseraText(.title2)
    .foregroundStyle(TesseraColor.textPrimary)
```

### Android

将 `platforms/android/tessera` 作为 Android Library 模块引入：

```kotlin
TesseraTheme {
    TesseraButton("保存", onClick = { })
    TesseraSwitch(checked = wifi, onCheckedChange = { wifi = it }, label = "Wi-Fi")
    TesseraSegmentedControl(listOf("列表", "网格", "看板"), selectedIndex = view, onSelect = { view = it })
}
```

### Windows

在 `App.xaml` 中合并资源字典：

```xml
<ResourceDictionary.MergedDictionaries>
    <XamlControlsResources xmlns="using:Microsoft.UI.Xaml.Controls" />
    <ResourceDictionary Source="ms-appx:///TesseraUI/Themes/TesseraTokens.xaml" />
    <ResourceDictionary Source="ms-appx:///TesseraUI/Themes/TesseraTheme.xaml" />
    <ResourceDictionary Source="ms-appx:///TesseraUI/Themes/TesseraButton.xaml" />
    <ResourceDictionary Source="ms-appx:///TesseraUI/Themes/TesseraControls.xaml" />
</ResourceDictionary.MergedDictionaries>
```

```xml
<Button Content="保存" Style="{StaticResource TesseraPrimaryButtonStyle}" />
<ToggleSwitch Header="Wi-Fi" Style="{StaticResource TesseraToggleSwitchStyle}" />
<tessera:TesseraSegmentedControl Items="{x:Bind ViewModes}" Glass="True" />
```

各平台的字体配置与详细用法见对应目录下的 README：[Web](platforms/web/README.md)、[Apple](platforms/apple/README.md)、[Android](platforms/android/README.md)、[Windows](platforms/windows/README.md)。

## 组件

Web 端提供设计规范所列的全部 86 个组件：

| 类别 | 组件 |
|---|---|
| 操作 | Button、IconButton、ButtonGroup、SplitButton、FAB、Link |
| 输入 | TextField、TextArea、PasswordField、SearchField、NumberInput、OTPInput、Select、Autocomplete、TagInput、Checkbox、Radio、Switch、Slider、SegmentedControl、Rating、FileUpload |
| 选择器 | DatePicker、TimePicker、DateRangePicker、WheelPicker、ColorPicker、Calendar |
| 表单 | Form、FormField、FieldGroup |
| 导航 | NavBar、TabBar、Tabs、Sidebar、Breadcrumb、Pagination、Steps、Menu、ContextMenu、CommandPalette、Anchor |
| 数据展示 | Card、List、Table、Tree、Accordion、Avatar、AvatarGroup、Badge、Tag、Tooltip、Popover、DescriptionList、Timeline、Stat、Carousel、ImageViewer、EmptyState、CodeBlock、Kbd |
| 反馈 | Toast、Banner、Dialog、ConfirmDialog、BottomSheet、Drawer、ActionSheet、Progress、Spinner、Skeleton、Result |
| 布局 | Container、Grid、Stack、Divider、ScrollArea、SplitPane、AspectRatio、SafeArea |
| 移动端手势 | SwipeAction、PullToRefresh、InfiniteScroll、IndexBar |
| 开发者 | CodeEditor（代码编辑器）、HexView（十六进制查看） |

全部组件的示例见 `demo/components.html`，接口说明见 [Web 端文档](platforms/web/README.md)。

Apple、Android、Windows 三端目前提供 63 个组件：

- 首批 22 个（v0.3）：Button、IconButton、TextField、SearchField、Select、Checkbox、Radio、Switch、SegmentedControl、NavBar、TabBar、Tabs、Menu、Card、List、Avatar、Badge、Tag、Toast、Dialog、BottomSheet、Skeleton
- 表单与输入 22 个（v0.5）
- 数据展示 17 个（v0.6）
- 开发者组件 2 个（v0.6.1）：CodeEditor、HexView

各端的接口与平台差异见对应目录下的 README；其余导航、布局与手势组件在 v0.7.0 补齐，见[计划](plan/v0.5-0.7.md)。

## 目录结构

```text
TesseraUI/
├── tokens/                 设计令牌源文件（唯一需要手动编辑的数值来源）
├── icons/                  图标源文件与导出的 SVG
├── platforms/
│   ├── web/                样式（src/css）、运行时核心与组件模块（src/modules）、内置的 LiquidUI（liquid）、构建产物（dist）
│   ├── apple/              Swift Package
│   ├── android/            Android Library 模块
│   └── windows/            WinUI 3 资源字典、控件样式与自定义控件
├── scripts/                构建、对比度检查与图标检查脚本
├── tests/                  单元测试与端到端测试（tests/e2e）
├── apps/tessera/           展示应用：Vue 3 + Vite 前端，src-tauri/ 是 Tauri 2（Rust）后端
├── demo/                   预览页（index.html）、组件总览（components.html）与 LiquidUI 组件（liquid.html）
└── docs/                   设计规范与对比度报告
```

`platforms/*` 中标注“由 scripts/build.mjs 生成”的文件为构建产物，请勿手动修改。

## 开发

环境要求：Node.js 20.19 或以上版本。首次构建前运行 `npm ci`。构建桌面与手机应用还需要 Rust 和各平台的 SDK，见 [Tauri 的准备工作](https://v2.tauri.app/start/prerequisites/)。

| 命令 | 说明 |
|---|---|
| `npm run build` | 由设计令牌生成四个平台的产物与图标 |
| `npm run check:contrast` | 执行对比度检查，并生成 `docs/contrast-report.md` |
| `npm run check:icons` | 检查图标的画布、线宽、颜色与命名 |
| `npm test` | 依次执行构建、全部检查、单元测试，以及 LiquidUI 的类型检查与单元测试 |
| `npm run test:liquid-parity` | 独立构建固定 SHA 的上游，比较真实 RGBA 像素、几何和运动；另跑 `-- --no-webgl`、`-- --integration-css` 及两者组合 |
| `npm run test:design-showcase` | 实际 LiquidUI / 结合版页面的交互、48 个布局组合、大字号浮层与降低透明度；用 `TESSERA_BROWSER=webkit` 复跑 |
| `npm run test:apple-a11y` | 自建临时服务器，在 Chromium / WebKit 回归动态字体与原生偏好桥；[真机及模拟器步骤](docs/apple-accessibility-validation.md) |
| `npm run test:liquid` | 只跑 LiquidUI 的单元测试（Vitest + jsdom） |
| `npm run app:dev` | 在 `http://localhost:5174` 启动应用的网页版（Vue 3 + Vite） |
| `npm run app:build` | 构建应用的网页版，产物在 `apps/tessera/dist/` |
| `npm run tauri -- dev` | 以桌面应用运行（Tauri 2，Rust 后端）；`npm run tauri -- android dev`、`ios dev` 在模拟器中运行（先各运行一次 `android init` / `ios init`） |
| `npm run tauri -- build` | 打包桌面安装包：`--bundles nsis`（Windows）、`--bundles dmg`（macOS）、`--bundles deb`（Linux）。平时 CI 只构建网页版；发布完整版时在 Actions 里手动运行“构建 TesseraUI 应用”并勾选“完整版”，构建全部平台 |
| `npm run test:e2e` | 端到端交互测试（需要 Playwright 与 Chromium，并先启动 `npm run demo`）；每一项都截图，`TESSERA_SHAPE=round` / `flow` 切换外观 |
| `npm run test:a11y` | 无障碍扫描（axe-core）：两页 × 三种外观与两种风格 × 浅色 / 深色 / 增强对比度 × 桌面 / 手机，严重与重要问题必须为 0 |
| `npm run test:visual` | 视觉回归（三种外观与两种风格）：组件计算样式与 `tests/e2e/visual-baseline.json` 比对；有意修改外观后加 `-- --update` |
| `npm run test:app-ui` | 构建 Vue 展示应用并通过 Playwright 检查导航、落点、浮层和材质设置 |
| `npm run test:inputs` | 输入框逐项截图审查：三种外观 × 浅色 / 深色 × 桌面 / 手机 × 未聚焦 / 聚焦，并检查双重框与下拉列表遮挡 |
| `npm run demo` | 构建并在 `http://localhost:5173/demo/` 启动预览页 |

修改设计令牌的流程：

1. 编辑 `tokens/*.json`；
2. 运行 `npm test`，确认构建与全部检查通过；
3. 将令牌源文件与生成的产物一并提交。持续集成会校验两者是否一致。

## 文档

- [设计规范](docs/spec.md)：设计语言、令牌定义、动效、深色模式、图标、组件、原生控件重绘、无障碍与实施计划
- [对比度报告](docs/contrast-report.md)：全部 300 项对比度检查的明细
- [更新日志](CHANGELOG.md)
- [后续计划](plan/README.md)

## 版本策略

本项目遵循[语义化版本 2.0.0](https://semver.org/lang/zh-CN/)。在 1.0.0 之前，次版本号的升级可能包含不兼容的变更，相关变更将在更新日志中注明。

## 参与贡献

欢迎通过 Issue 报告问题或提出建议，也欢迎提交 Pull Request。提交前请确认：

- `npm test` 全部通过；
- 新增或修改的组件符合[设计规范](docs/spec.md)中的“组件完成标准”；
- 涉及视觉参数的修改通过设计令牌完成，而非在组件中直接写入数值。

## 第三方字体

TesseraUI 推荐使用以下字体，它们均以 SIL Open Font License 1.1 授权，须由使用方另行获取并遵守其授权条款，本仓库不包含字体文件：

- [Fraunces](https://github.com/undercasetype/Fraunces)
- [Instrument Sans](https://github.com/Instrument/instrument-sans)
- [思源宋体 / Noto Serif CJK](https://github.com/notofonts/noto-cjk)
- [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono)

## 许可协议

本项目以 [MIT 许可协议](LICENSE)发布。

Copyright © 2026 DeepShawn
