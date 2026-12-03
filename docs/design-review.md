# 设计审查：TesseraUI v0.7.0（按 Apple HIG）

> 审查依据：仓库内的 `apple-design` 技能（`.claude/skills/apple-design/`，上游 dickwu/apple-design-skill），引用格式为 `文件 › 标题`，均指 `.claude/skills/apple-design/references/hig/` 下的页面。
> 范围：展示应用 `apps/tessera`（Vue 3 + Tauri 2，打包为 Web、桌面、iOS / iPadOS、Android），Web 组件与液态玻璃（`platforms/web`），SwiftUI 组件（`platforms/apple`）。
> 方法：读代码，未在真机运行；凡是从代码推断、没有在设备上确认的结论都标注“未在设备上验证”。

## 总结

**评级：有严重问题（Critical issues）。** 设计语言本身立得住：釉面砖、3px 砖缝、孔雀釉单一操作色，这是一个有明确主张、不会被误认成模板的系统；液态玻璃在全局模式下只加在导航栏、标签栏、菜单、Toast、对话框等浮层上，符合 Apple 的“两层”模型。问题集中在**展示应用在 Apple 设备上的表现**：网页文字不跟随系统字号、在 Tauri 的 WebKit 里读不到“降低透明度”、顶层导航不是标签栏，以及概览页把液态玻璃加到了内容卡片上。

## 严重（Critical）

### 1. iOS / iPadOS 应用里的文字不跟随系统字号（动态字体）

- **问题**：`tokens.css` 的字体全部是固定 px（如 `--ts-font-body: 400 16px/26px`，`platforms/web/dist/tokens.css:19`），`apps/tessera/src/app.css:2` 只设了 `-webkit-text-size-adjust`。Tauri 在 iOS 上用 WKWebView，固定 px 文字不随“设置 › 显示与亮度 › 文字大小”和辅助功能大字号变化。SwiftUI 端已经用 `ScaledMetric(relativeTo:)` 做对了（`platforms/apple/Sources/TesseraUI/Foundation/Modifiers.swift:21`），Web 端没有对应方案。未在设备上验证。
- **依据**：`typography.md › Best practices`：“Using text styles with the system fonts also ensures support for Dynamic Type and larger accessibility type sizes… which let people choose the text size that works for them.” 以及 “If you use a custom font, make sure it implements the same behaviors.”
- **修改**：在 Apple 平台的 WebView 里，把根字号挂到系统文字样式上：`html { font: -apple-system-body; }`，再把令牌里的字号改成相对根字号的 `rem`（16px → `1rem`，按 17pt 的系统正文基准换算比例）；或由 Rust 端读取 `UIContentSizeCategory` 后写入 `--ts-type-scale`，令牌用 `calc(16px * var(--ts-type-scale))`。在最大辅助功能字号下检查导航栏和分段控制会不会被截断。

### 2. Tauri 在 macOS / iOS 上读不到“降低透明度”，液态玻璃不会退回实色

- **问题**：`platforms/web/src/liquid-glass.mjs:17` 用 `prefers-reduced-transparency` 判断是否改成实色，这在 Chromium 里有效，但 Tauri 在 macOS、iOS 用的 WebKit 不支持这个媒体查询；`apps/tessera/src-tauri` 也没有把系统设置传给页面。结果是用户开了“降低透明度”，应用里的玻璃仍然折射、模糊。材质默认是实色，只有用户手动开启液态玻璃时才会碰到，但开启后就是无障碍设置失效。未在设备上验证。
- **依据**：`accessibility.md`（Reduce Transparency 需要有对应方案）；`liquid-glass.md › Tauri and Electron`：“`prefers-reduced-transparency` is Chromium-only… not in Tauri's WebKit webview on macOS or Linux. There, read the setting natively… and pass it to the page.”
- **修改**：Rust 端在 macOS 读 `NSWorkspace.accessibilityDisplayShouldReduceTransparency`、iOS 读 `UIAccessibility.isReduceTransparencyEnabled`，监听变化通知，通过事件写到 `document.documentElement.dataset.transparency = "reduce"`；`liquid-glass.mjs` 的 `sync()` 与 `page.dataset.contrast === 'more'` 一样把它当作关闭玻璃的条件。

## 改进

### 3. 概览页把液态玻璃加到了内容卡片上（High）

- **问题**：`apps/tessera/src/views/Overview.vue:41`，材质为液态玻璃时，三张风格介绍卡片都带 `data-liquid-glass="regular"`。这些卡片是正文内容，不是浮在内容上方的控件。上方 `glass-stage` 里的示例卡片（`Overview.vue:34`）是有意的材质演示，可以保留。
- **依据**：`materials.md › Liquid Glass`：“Don't use Liquid Glass in the content layer… Instead, use standard materials for elements in the content layer.”
- **修改**：去掉第 41 行的 `:data-liquid-glass` 绑定，卡片保持 `--ts-bg-elevated` 实色；想让卡片在玻璃模式下有层次，用毛玻璃（`glass` 材质，即标准材质）而不是液态玻璃。

### 4. 手机上的顶层导航是页头里的分段控制，而不是标签栏（High）

- **问题**：`App.vue` 用页头里的 `ts-segmented`（`role="radiogroup"`）在“概览 / Tessera 组件 / LiquidUI 组件 / 关于”四个页面间切换。在 iOS 与 Android 应用里它位于屏幕顶部、单手难够到，窄屏下（`app.css` 的 `max-width: 639px`）还会换行并横向滚动。库里已经有 `.ts-tabbar`，并且已接入液态玻璃，但应用没有用。
- **依据**：`tab-bars.md › Best practices`：“Use a tab bar to support navigation, not to provide actions.” `tab-bars.md › Phone (iOS)`：“A tab bar floats above content at the bottom of the screen.”
- **修改**：在 compact 宽度（< 640px，或 Tauri 报告为移动平台时）改用底部 `.ts-tabbar`，四个页面各一个标签，标签文字精简为单词（“概览”“组件”“玻璃”“关于”），配实心图标；宽屏保留页头分段控制。底部 padding 已经留了 `env(safe-area-inset-bottom)`，要再加上标签栏高度。

### 5. 页头的小号分段控制在触屏上只有 32px 高（Medium）

- **问题**：页头与控制区全部使用 `.ts-segmented.ts-sm`，高度 `--ts-size-sm` = 32px（圆融外观 38px，`80-round.css:80`）。按钮的 `ts-sm` 在 `pointer: coarse` 下会用 `::before` 把点击区扩大到 44px（`00-base.css:141`），分段控制没有这条规则。
- **依据**：`accessibility.md` 控件尺寸表：iOS、iPadOS 默认 44×44 pt，最小 28×28 pt。32px 高于最小值，低于默认值。
- **修改**：把 `00-base.css:141` 的规则扩展到 `.ts-segmented.ts-sm > label`，或在 `pointer: coarse` 下让 `ts-sm` 的分段控制回到 `--ts-size-md`（40px）并加上下 2px 的点击扩展。

### 6. 应用自带浅色 / 深色切换（Low，有意的取舍）

- **问题**：控制区有“跟随系统 / 浅色 / 深色”三档主题。
- **依据**：`dark-mode.md › Best practices`：“Avoid offering an app-specific appearance setting.”
- **取舍**：这是设计系统的展示应用，切换外观本身就是要展示的内容，保留合理；默认值已是“跟随系统”，这一点要保持。若以后基于 TesseraUI 做面向最终用户的应用，示例代码不应照抄这个开关。

### 7. “设置”按钮夹在外观类控件中间，对话框里只有一项（Low）

- **问题**：`App.vue` 控制区的顺序是 风格 → 外观 → 设置 → 主题；设置对话框只放了“材质”。风格、外观、主题、材质是同一类偏好，却被拆在两处。
- **依据**：判断（无直接对应条目）；参考 `settings.md` 关于把不常改的选项集中放置的建议。
- **修改**：二选一：把“材质”也做成控制区里的一个分段控制，去掉设置按钮；或者把四项都收进设置，页头只保留页面导航。手机上推荐后者，配合第 4 条的标签栏。

### 8. SwiftUI 组件里有几处固定宽度（Medium）

- **问题**：`Pickers.swift:92`（`.frame(width: 308)`）、`Pickers.swift:527`（`width: 300`）、`Status.swift:436`（气泡卡片文字宽 260 减内边距）。在 iPhone 窄屏、Split View 或 iPhone Duo 外屏上可能溢出或留白。`Data.swift:438-439` 的骨架屏宽度和测试里的宽度不算问题。
- **依据**：`designing-for-iphone-duo.md › Best practices`：“Use size classes, layout margins, and safe area insets to lay out controls and content. Avoid fixed widths and display-specific dependencies.”
- **修改**：日历面板改为 `.frame(maxWidth: 308)` 加 `.frame(minWidth: 0)`，气泡卡片改为 `maxWidth`，在 compact 宽度下随容器收缩。

### 9. 组件里直接写的文字样式绕过了令牌（Low）

- **问题**：`Pickers.swift:130`、`Pickers.swift:257`、`Actions.swift:162` 直接构造 `TesseraTextStyle(size: 14/16/15 …)`。它们仍带 `relativeTo`，动态字体不受影响，但 15pt 这一档不在令牌的字号表里。
- **依据**：`typography.md › Best practices`（层级要清楚、字号要少）。
- **修改**：在 `tokens/foundation.json` 增加 `label-emphasized` 一类样式由构建生成，或直接复用 `.label` / `.body` 加 `.weight(.semibold)`。

## 风格与工艺

- **有主张。** 这套设计会因为“釉面砖 + 3px 砖缝 + 外角大内角小”被记住，这是从“马赛克镶嵌”这个题目里长出来的，不是默认模板。孔雀釉作为唯一操作色、五种矿物颜料只做装饰，符合 `branding.md` 把品牌色留给主要操作的建议。
- **要警惕的模板感。** 暖调石色底 + 高对比衬线标题，与技能里点名的“奶油底 + 衬线 + 赤陶色强调”接近。TesseraUI 的理由是真实的（镶嵌石材、软衬线 SOFT 100），但装饰色里的朱砂（`--ts-pigment-cinnabar`）不要扩散到控件上，否则会滑向那个模板。
- **可以拿掉的一件东西。** 概览卡片里的 `ts-overline`“风格”眉标：三张卡片都写“风格”，没有提供新信息，可以删去。

## 做得好的地方（后续迭代要保住）

- **液态玻璃的分层**：全局模式只覆盖 `.ts-navbar, .ts-tabbar, .ts-menu, .ts-toast, .ts-popover, dialog.ts-dialog, .ts-sheet, .ts-drawer`（`liquid-glass.mjs:7`），正是 Apple 的功能层；默认材质是实色，开启时说明了耗电。
- **无障碍回退**：玻璃在 `prefers-contrast: more`、`forced-colors`、`data-contrast="more"` 下关闭；流韵外观在“减弱动态效果”或低性能设备上自动降为圆融（`Shape.swift:95`）；按压动画在减弱动态效果时改为短时淡入淡出（`Tile.swift:115`）。
- **对比度**：600 项检查（两套配色 × 浅色、深色、两档增强对比）全部达到 WCAG 2.1 AA，结果在 `docs/contrast-report.md`，是用数值算出来的而不是目测。
- **SwiftUI 动态字体**：所有令牌样式都映射到系统文字样式（`relativeTo: .body` 等），并用 `ScaledMetric` 缩放。
- **触控范围**：小号按钮在触屏上用伪元素扩大到 44px，视觉尺寸不变。
- **中文输入法**：组合输入期间不触发搜索与提交，这是很多库忽略的细节。
- **字号**：正文 16、最小的 overline 11，均不低于 iOS 最小 11pt。

## 平台说明

- **iOS / iPadOS（Tauri）**：第 1、2、4、5 条只在 Apple 移动端严重；iPhone Duo 与 Split View 下，自绘的页头和标签栏不会像系统栏那样移到侧边（`designing-for-iphone-duo.md › Vertical controls`），这是 WebView 方案的固有限制，建议在文档里写明。
- **macOS（Tauri）**：桌面端还缺菜单栏命令（`the-menu-bar.md`：每个命令都应能从菜单栏找到）；可以用 Tauri 的 `Menu` 加上“设置…（⌘,）”和页面切换（⌘1–⌘4）。
- **Android、Windows、Web**：只适用原则与基础部分（无障碍、颜色、字体、布局、文案），Apple 的平台约定不适用。
- **验证**：上述结论都来自代码阅读。建议在 iOS 模拟器把文字大小调到最大、开启“降低透明度”各跑一遍 `test:app-ui`，确认第 1、2 条。

## 修复进展

- 窄屏展示应用现在用四项底部导航，风格、外观、主题和材质可在设置中修改。较宽的触屏布局也扩大了小号分段控件的触控区域。概览的风格介绍卡片采用实色，演示区仍展示 Glisse 折射。
- 首页、组件总览、LiquidUI 组件页和网页版应用同步同一浏览器中的材质选择。液态玻璃由用户在设置中开启，开启前可看到耗电提醒。
- Tauri 应用在启动和重新进入前台时读取 Apple 的降低透明度设置。生效时以实色显示，保存的材质选择仍可在系统设置恢复后使用。Web 字体令牌支持放大，iOS WebView 使用系统正文样式作为字号基准。
- 已验证 Chromium 与 WebKit 的 320px 布局、浮层和跨页材质同步。浏览器测试覆盖了模拟的 Tauri 回退响应与 300% 字号。macOS、iPhone 和 iPad 上的实际系统设置仍需设备验证。

### 严重项后续补丁：动态字体与 Apple 降低透明度（2026-12-03）

本节保留最初独立无障碍补丁阶段的结果与当时不发布版本的范围。后续经授权，修复与 LiquidUI 上游对齐、结合版重做一并发布到现有演示站；合并后的新增单元测试、视觉基准调整和发布门禁见 [LiquidUI 与结合版验证记录](liquid-fusion-validation.md)。

以下以 `ccr-07cb3a3d-d3sjgf` 的 `e938989a3c8b34344acbfa5de2eb90bca6f1c46b` 为检查基线，保留上面的原始审查与此前进展。该基线已经有相对字体令牌、iOS 系统正文根样式和启动/前台恢复时的原生透明度查询；此次修复补足这些机制未覆盖的部分。

- **第 1 项，动态字体**：补齐两套 Web 组件与应用控件中仍固定的文字尺寸，放宽会裁切大字的控件高度，处理导航、分段控件、设置及浮层的重排。滚轮按实际像素行高测量并响应字号变化；验证码格、索引栏等文字容器同步适配，重建与销毁时释放新增监听。iOS 保留系统 Body 默认 17pt 基准，普通 Web 保留默认 16px 根字号，不再叠加另一份原生缩放。TesseraUI、LiquidUI 与结合版的风格均保留；每个浏览器引擎覆盖三风格、三宽度和 100% / 200% / 300% 字号的 27 组应用回归，另有 9 组控件重排、交互及清理场景。
- **第 2 项，降低透明度**：原生桥接增加 macOS NSWorkspace 显示辅助功能通知、iOS 透明度与字号通知及重新激活通知，所有原生读取在主线程执行。前端先订阅再读取，丢弃被新事件取代的旧响应，并在卸载时清理；原生监听安装后补发快照，覆盖启动窗口。有效降低透明度状态同时控制液态玻璃运行时、普通毛玻璃和 LiquidUI 实色样式；新浮层也生效，用户保存的材质选择在系统设置取消后恢复。
- **自动验证结果**：系统外观控制器 9 / 9 通过（包含在共 23 项 Node 测试内）；600 项对比度、157 个图标、325 项 Vitest（26 个文件）及类型检查通过。动态字体专项在 Chromium 与 WebKit 各通过 27 组应用场景和 9 组控件场景；两引擎透明度专项和既有应用 UI 回归通过。默认字号视觉回归在补丁与独立基线均为 410 / 410；最终日志与早期对照摘要随补丁交付，未修改视觉基准。
- **既有完整 E2E 的限制**：固定容器补充修复前，补丁的完整组件交互断言为拼贴 79 / 80、圆融 72 / 72、流韵 76 / 76；独立基线拼贴为 80 / 80。拼贴的一次滚轮惯性停在第 3 行，后续三轮基线/补丁交替定点复核分别 3 / 3 到预期第 4 行，未重现该失败；不能声称基线曾出现同一失败。完整运行另因 Google Fonts CSS `ERR_EMPTY_RESPONSE` 退出码为 1，基线也有该网络错误，因此完整组件 E2E 尚非全绿。后续固定容器修复由上述最终专项、应用与默认视觉门槛覆盖，未将之前的完整运行改写为全绿。
- **设备验证边界**：运行环境为 Node.js 24.22.3、Chromium 158.0.8127.0、WebKit 26.5。Playwright WebKit、CSS 字号放大和模拟 Tauri IPC 不等同于 Apple 系统链路验证。macOS / iOS 原生编译、模拟器及真机均仍待验证，不能由此前浏览器通过记录代替。本补丁不发布版本。

具体命令、编译门槛、冷启动/运行中变化/后台恢复步骤和验收表见 [Apple 无障碍验证手册](apple-accessibility-validation.md)。
