# Apple 动态字体与降低透明度：回归及设备验证

## 范围与基线

本次补丁针对 [设计审查](design-review.md) 的两项严重问题：iOS / iPadOS 动态字体，以及 macOS / iOS WebKit 的降低透明度适配。检查基线为 `wd-fz/TesseraUI` 的 `ccr-07cb3a3d-d3sjgf` 分支提交 [`e938989a3c8b34344acbfa5de2eb90bca6f1c46b`](https://github.com/wd-fz/TesseraUI/commit/e938989a3c8b34344acbfa5de2eb90bca6f1c46b)。原审查描述与此前修复记录保留，不能把最初审查中的源码状态直接当作这个基线的状态。

这个基线已经有 `rem` 字体令牌、iOS 的 `font: -apple-system-body` 和启动/返回前台时的原生透明度查询。此次补齐仍固定字号或高度的控件、文字放大后的布局、原生实时通知、异步初始化竞态，以及液态玻璃运行时与两套组件样式的完整实色回退。

三套风格均保留：`tessera`（TesseraUI）、`liquid`（LiquidUI）、`fusion`（结合版）。风格与外观是不同维度；拼贴、圆融、流韵外观仍保留原来的能力检测与降级规则。本次不改应用版本、不创建 Tag / Release。根据后续发布要求，无障碍修复与 LiquidUI 上游对齐、结合版重做一并更新现有 GitHub Pages；不执行原生安装包的签名或商店上传。

本文适用的是 `apps/tessera` 的 Tauri 应用，其 `tauri.conf.json` 最低版本为 macOS 13.3、iOS 16.4，Bundle ID 为 `io.github.deepshawn.tesseraui`。`platforms/apple` 的独立 SwiftUI 库有自己的最低版本，不能替代本应用的 WKWebView 验证。

## 修复约定

### 动态字体与 17pt 基准

iOS / iPadOS 由原生快照设置 `data-dynamic-type`，根元素使用完整的 `font: -apple-system-body`；文字令牌和组件字号通过 `rem` 跟随根字号。`-webkit-text-size-adjust` 只控制网页文字自动调整，不能替代系统文字样式。[WebKit 的说明](https://webkit.org/blog/3709/using-the-system-font-in-web-content/)区分了系统字体家族与完整系统文字样式。

本补丁明确保留 iOS 默认正文 **17pt** 的系统基准；普通 Web 默认根字号仍为 **16px**。因此同一 `1rem` 正文在 iOS 默认约为 17px，而普通浏览器通常为 16px，属于预期行为，不把 iOS 强制压回 16px，也不再叠加原生字号倍率。标题的字体家族、字重和三套风格的配色继续由各自令牌决定。[Apple Typography](https://developer.apple.com/design/human-interface-guidelines/typography)列出了默认 Body 17pt 与更大辅助功能字号。

字号变更应重排文字和选中指示器，保留输入与页面状态；不要通过重新加载整个 WebView 实现字号更新。WebKit 已有[系统 font shorthand 随环境变化重新解析的修复](https://github.com/WebKit/WebKit/pull/1408)，但最低支持版本和当前版本仍分别需要设备验证。

### 降低透明度与用户材质偏好

有效降低透明度状态由原生系统值与浏览器媒体查询共同决定。系统要求实色时，保留用户保存的 `solid` / `glass` / `liquid-glass` 选择，仅把有效显示回退为实色；取消系统设置后恢复原选择。切换风格或新建浮层不能绕过该状态。

| 平台 | 读取值 | 观察的通知与通知中心 |
|---|---|---|
| macOS | `NSWorkspace.accessibilityDisplayShouldReduceTransparency` | `NSWorkspaceAccessibilityDisplayOptionsDidChangeNotification` 注册在 `NSWorkspace.sharedWorkspace().notificationCenter()`；`NSApplicationDidBecomeActiveNotification` 注册在默认通知中心 |
| iOS / iPadOS | `UIAccessibilityIsReduceTransparencyEnabled()` | 默认通知中心上的 `UIAccessibilityReduceTransparencyStatusDidChangeNotification`、`UIContentSizeCategoryDidChangeNotification`、`UIApplicationDidBecomeActiveNotification` |

macOS 的显示辅助功能通知必须使用 NSWorkspace 自己的通知中心，使用默认通知中心会漏通知；iOS 的透明度通知则使用默认通知中心。参见 [AppKit 读取值](https://developer.apple.com/documentation/appkit/nsworkspace/accessibilitydisplayshouldreducetransparency)、[AppKit 通知](https://developer.apple.com/documentation/appkit/nsworkspace/accessibilitydisplayoptionsdidchangenotification)、[UIKit 读取值](https://developer.apple.com/documentation/uikit/uiaccessibility/isreducetransparencyenabled)和 [UIKit 通知](https://developer.apple.com/documentation/uikit/uiaccessibility/reducetransparencystatusdidchangenotification)。不能把不支持 `prefers-reduced-transparency` 时得到的 `false` 当作系统设置关闭；相关 WebKit 跟踪项为 [Bug 175497](https://bugs.webkit.org/show_bug.cgi?id=175497)。

### 生命周期与初始化次序

原生读取通过 `run_on_main_thread` 调度，用异步通道返回；通知回调指定主操作队列。观察者由 Tauri 事件循环持有，在 `Ready` 安装，在 `Exit` 显式解除，避免把 Objective-C 观察者强行标记为 `Send` / `Sync`。

Tauri 的 Ready 处理会先创建配置中的 WebView，因此注册完原生观察者后再发送一次当前快照。前端先完成事件订阅，再读取初始快照；事件或更新的查询会使旧响应失效，组件销毁后也不应用迟到响应。若异步订阅在卸载后才完成，立即解除它。返回前台、`pageshow` 和焦点恢复时补偿查询，原生通知仍负责运行中变化。Tauri 的[事件 API](https://v2.tauri.app/reference/javascript/api/namespaceevent/)说明了异步注册和解除监听的约定。

原生快照未返回或首次读取失败时保持实色，避免启动时短暂展示玻璃；后续读取失败不清除已知状态，恢复前台可以重试。关闭有效玻璃时，需要同时取消 `.ts-liquid-pane`、折射与背景模糊，并让普通毛玻璃、LiquidUI 控件和动态浮层使用不透明背景。

## 一、自动回归

以下命令在仓库根目录执行。仓库要求 Node.js 20.19 或以上，当前工作流采用 Node.js 22。先使用锁文件安装项目依赖，Playwright 与 axe 已固定在开发依赖中；安装浏览器运行环境即可。

```sh
npm ci
npx playwright install --with-deps chromium webkit
```

运行完整现有测试和本次专项回归：

```sh
npm test
node --test tests/system-appearance.test.mjs
npm run test:apple-a11y
```

`test:apple-a11y` 构建组件与应用，自动启动本地静态服务器，依次以 Chromium 和 WebKit 执行两个专项浏览器脚本。仅复核某个引擎时：

```sh
TESSERA_BROWSERS=chromium npm run test:apple-a11y
TESSERA_BROWSERS=webkit npm run test:apple-a11y
```

本轮环境为 Node.js **24.22.3**、Chromium **158.0.8127.0**、WebKit **26.5**。以下表格与失败复核保留独立无障碍补丁阶段的实际记录；交付包保留原始测试输出，早期视觉对照记录单独标明为结果摘要。失败断言和进程退出状态均保留。后续 LiquidUI 上游对齐使单元测试增至 331 项，并有明确审核的视觉基准调整；合并后的结果、实际展示页测试和发布门禁见 [最新验证记录](liquid-fusion-validation.md)，不能把下方的历史数量与“未改基准”描述套用到整个后续改版。

| 测试 | 覆盖的行为 | 本次执行状态 |
|---|---|---|
| `tests/system-appearance.test.mjs`，9 项 | 先订阅后读取；运行中事件；事件胜过迟到初始快照；最新恢复查询胜出；后台/前台与 pageshow；读取及订阅失败；无效事件不取消有效初始查询；卸载中订阅完成；重复清理与迟到事件 | 9 / 9 通过，已包含在下列 Node 总数内 |
| `tests/e2e/dynamic-type.e2e.cjs` | 三风格，320 / 768 / 1200px，100% / 200% / 300% 根字号；逐文本节点检查四侧边界；设置及对话框可操作；另测三外观的滚轮、验证码、标签输入、标签栏、步骤和可滚动索引，以及放大后恢复和监听器清理 | 每个引擎 27 组应用场景 + 9 组控件场景；Chromium 与 WebKit 共 72 组通过 |
| `tests/e2e/apple-accessibility.e2e.cjs` | 三风格、浅深色；原生快照与变化事件模拟；运行时实色回退及恢复；动态浮层；保留材质偏好；启动竞态与错误恢复 | Chromium、WebKit 均通过 |
| `npm test` | 既有构建、令牌/图标/对比度检查、Node 测试及 LiquidUI 类型检查和单元测试 | 600 项对比度、157 个图标、23 项 Node 测试、325 项 Vitest（26 个文件）及类型检查通过 |
| 既有应用 UI 回归 `tests/e2e/app.e2e.cjs` | 展示应用导航、落点、浮层、偏好和跨页材质 | 通过 |
| 既有视觉回归 `tests/e2e/visual.e2e.cjs` | 默认字号的组件计算样式与既有视觉基线比较；不改变基准 | 补丁与独立基线均 410 / 410 通过；补丁最终运行保留原始输出，独立基线的早期对照保留结果摘要 |
| `git diff --check` | 补丁空白错误检查 | 通过 |

### 既有完整组件 E2E 的失败记录与复核

修复过程中的既有完整组件 E2E **未全部通过**，应与上面的最终专项回归结果分别记录。下表在滚轮、验证码与索引栏等固定容器的补充修复之前执行；补充修复后重跑了上表的完整专项、应用与默认视觉门槛，并直接验证新控件的交互和清理。未把之前的完整组件运行改写为最终全绿：

| 执行对象 | 交互断言结果 | 进程结果与备注 |
|---|---|---|
| 本补丁，拼贴 `tile` | 79 / 80 | 一次滚轮惯性结果停在第 3 行，断言要求至少到第 3.5 行；另有 Google Fonts CSS `ERR_EMPTY_RESPONSE`，进程退出码 1 |
| 本补丁，圆融 `round` | 72 / 72 | 外部 Google Fonts CSS `ERR_EMPTY_RESPONSE`，进程退出码 1 |
| 本补丁，流韵 `flow` | 76 / 76 | 外部 Google Fonts CSS `ERR_EMPTY_RESPONSE`，进程退出码 1 |
| 独立基线 `e938989a…`，拼贴 `tile` | 80 / 80 | 同样出现 Google Fonts CSS `ERR_EMPTY_RESPONSE`，进程退出码 1；本轮基线没有出现上述滚轮断言失败 |

为复核滚轮问题，按基线、补丁交替进行了三轮相同定点操作：基线 **3 / 3**、补丁 **3 / 3** 均滚到预期第 4 行。一次时序失败在该定点复核中未重现，原完整执行的 79 / 80 仍保留为失败记录；不能据此写成完整组件 E2E 全绿，也不能声称基线曾出现同一滚轮失败。字体服务错误在基线与补丁均出现，需在可加载外部字体的环境中补跑完整 E2E，记录最终进程状态。

新增控件 fixture 还检查了不发送 `resize` 事件时的根字号实时变化：滚轮按计算后的像素行高重新定位而不改变已提交值；重建及 `destroy()` 后 observer 数量正确归零。直接使用 `wheel()` / `indexBar()` API 的调用方永久移除组件时应调用返回对象的 `destroy()`；临时隐藏或 KeepAlive 保留组件时不需要销毁。内置日期、时间选择器重新创建滚轮前会先销毁旧实例。

浏览器测试通过并不代表 macOS / iOS 系统设置链路通过。Playwright WebKit 是浏览器引擎测试；修改 CSS 根字号是可重复的布局测试；模拟 Tauri IPC 验证的是前端行为。这些都没有直接调用测试机的 UIKit / AppKit，也不能证明真实系统通知或设备字号发生了变化。

已有 `test:app-ui` 若需要单独执行，仍要求先启动仓库根目录静态服务器：一个终端运行 `python3 -m http.server 5173 --bind 127.0.0.1`，另一个终端运行 `npm run test:app-ui`。不要将其描述为可直接驱动 iOS 模拟器的测试。

## 二、Apple 原生编译门槛

这部分必须在 Mac 上执行；本次 Linux 工作环境未执行 Apple 编译、模拟器或真机测试。读取依赖源码核对 API / feature 不能代替编译。

先按 [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)准备 Xcode、命令行工具、稳定版 Rust 和 iOS 所需的 XcodeGen。记录以下输出；`xcode-select -p` 应指向完整 Xcode 的 Developer 目录，目标 SDK 应已安装。

```sh
sw_vers
xcodebuild -version
xcode-select -p
rustc --version
cargo --version
node --version
```

在仓库根目录生成前端与图标，并对本机 macOS 目标执行检查：

```sh
npm run build
npm run app:build
npm run tauri:icons
cargo check --locked --manifest-path apps/tessera/src-tauri/Cargo.toml
```

应用目录没有单独的 `package.json`。为了明确 Tauri CLI 的当前目录，进入 `apps/tessera` 后使用 `npm exec -- tauri ...`；`--` 后的参数完整传给 Tauri。与之不同，`npm run tauri -- ...` 会运行根包脚本，不能据此声称命令留在 `apps/tessera`。

```sh
cd apps/tessera
npm exec -- tauri dev
```

macOS 调试窗口打开后，执行下面的设备检查；关闭该开发进程后再进行 iOS。不要同时启动多个占用 Vite 5174 端口的 Tauri dev 进程。

### iOS 模拟器

首次初始化只创建本地 Xcode 工程，不是发布。以下命令的当前目录为 `apps/tessera`：

```sh
npm exec -- tauri ios init
```

Apple Silicon Mac 添加并检查模拟器 Rust 目标：

```sh
rustup target add aarch64-apple-ios-sim
cargo check --locked --manifest-path src-tauri/Cargo.toml --target aarch64-apple-ios-sim
```

Intel Mac 的对应目标是 `x86_64-apple-ios`：

```sh
rustup target add x86_64-apple-ios
cargo check --locked --manifest-path src-tauri/Cargo.toml --target x86_64-apple-ios
```

只运行与本机架构匹配的一组。`cargo check` 只作原生类型和依赖检查；随后必须实际启动调试应用验证链接与系统调用：

```sh
npm exec -- tauri ios dev
```

按命令提示选择已安装的 iPhone / iPad 模拟器。需要在 Xcode 选择目标或调试时改用：

```sh
npm exec -- tauri ios dev --open
```

保持该终端进程运行，在 Xcode 选择对应模拟器并 Run。不要叠加另一条 `ios dev`。Tauri 的[开发文档](https://v2.tauri.app/develop/)解释了设备选择、`--open` 和保持开发进程运行的要求。

### iPhone / iPad 真机

在同一个 `apps/tessera` 目录准备真机目标：

```sh
rustup target add aarch64-apple-ios
cargo check --locked --manifest-path src-tauri/Cargo.toml --target aarch64-apple-ios
```

本仓库的 Vite 配置目前只指定开发端口，没有读取 `TAURI_DEV_HOST`。真机无法访问 Mac 的 `localhost`；使用下列一次性的 CLI 配置覆盖，让 Vite 监听 Tauri 选定的地址，并为 Xcode 真机调试加上 `--host`。该参数只用于本次调试，不改正式构建配置：

```sh
npm exec -- tauri ios dev --open --host \
  --config '{"build":{"beforeDevCommand":"npm run tauri:icons && npm run app:dev -- --strictPort --host \"$TAURI_DEV_HOST\""}}'
```

外层单引号必须保留，使 `$TAURI_DEV_HOST` 在 Tauri 启动开发服务器的子进程中展开。保持终端运行，在 Xcode 选择真机；设备必须能访问该地址的 5174 端口。Tauri 会把移动端 `devUrl` 替换为所选地址，具体主机选择与 `--open --host` 约定见 [Tauri 移动端开发服务器文档](https://v2.tauri.app/develop/#development-server)；`--config` 接受 JSON 覆盖见 [CLI 文档](https://v2.tauri.app/reference/cli/#ios-dev)。本机未执行这条 Apple 调试命令，需在 Mac 上核验。

连接并信任设备，按设备要求开启开发者模式，在 Xcode 选择设备和已有的开发签名团队，然后 Run 调试版。应用标识保持 `io.github.deepshawn.tesseraui`。真机调试签名与商店/发布签名上传不同；没有本地调试所需账号或配置时记录阻塞，不执行 Archive、Export、App Store Connect 上传或发布工作流。

| 门槛 | 预期结果 | 状态 |
|---|---|---|
| macOS `cargo check --locked` | 编译检查通过，锁文件没有被重写 | 待验证 |
| iOS 模拟器目标 `cargo check --locked` | 绑定、feature 与移动入口编译检查通过 | 待验证 |
| macOS `tauri dev` | 调试应用成功启动，无原生线程断言崩溃 | 待验证 |
| iOS 模拟器 `tauri ios dev` | 调试应用成功链接并运行 | 待验证 |
| iOS 真机调试运行 | 真实 WKWebView 可操作，系统通知可观察 | 待验证 |

## 三、设备覆盖矩阵与记录

至少覆盖项目最低支持系统与手边当前系统各一轮；无法安装旧模拟器运行时时如实记录，不用当前系统结果替代。记录机型、系统版本、Xcode 版本、提交 SHA、风格、主题、字号和材质。

| 场景 | 最小覆盖 | 状态 |
|---|---|---|
| Mac 桌面 | macOS 13.3 或最低实际可测版本、当前 macOS；窗口与系统设置并排 | 待验证 |
| iPhone | iOS 16.4 或最低实际可测版本、当前 iOS；竖屏与横屏 | 待验证 |
| iPad | 当前 iPadOS；竖屏、横屏、Split View 窄窗口 | 待验证 |
| 风格与主题 | TesseraUI / LiquidUI / 结合版，各浅色与深色 | 待验证 |
| 字号 | 默认、一般大字号、最大辅助功能字号、恢复默认 | 待验证 |
| 材质 | 实色、毛玻璃、液态玻璃；降低透明度开/关 | 待验证 |

320px 的浏览器布局测试属于额外窄屏压力场景，不等于某台当前 iPhone 的实际逻辑宽度。真机按实际可用宽度和系统字号验证。

## 四、iOS / iPadOS 动态字体操作

1. 将系统文字大小设为默认，启动应用，在三套风格下分别记录概览、组件页、LiquidUI 页和设置弹窗。正文在 iOS 采用系统 17pt 基准是预期值。
2. 在 Tessera 组件页的名称输入框填入 `动态字体保留输入`，切换一个开关或分段选项。让应用保持运行，不强制终止。
3. 到“设置 → 显示与亮度 → 文字大小”调大；返回应用，确认文字已放大且当前状态仍保留。
4. 到“设置 → 辅助功能 → 显示与文字大小 → 更大字体”，开启“更大的辅助功能字体”，把滑块拉至最右。返回同一应用实例，检查所有页面和新打开的浮层。[Apple 的操作说明](https://support.apple.com/guide/iphone/make-text-easier-to-read-iph3c076905a/ios)也提供了控制中心 Text Size 的方式，可补测在应用中调整字号。
5. 检查顶部标题、设置按钮、底部四项导航、宽屏分段控件、列表、长按钮、输入框与 LiquidUI 组件。文字应重排，不能被固定高度截断、相互覆盖或挤出视口。分段选中指示器应对齐当前选项。
6. 打开“设置”，滚动到最下方并使用“完成”；打开普通对话框、LiquidUI 对话框和底部面板，确保关闭/确认控件可见且可触达。调出键盘后再次操作输入框，不能因布局重建而清空输入。
7. 在最大字号分别旋转 iPhone、调整 iPad Split View 宽度，重复上述关键交互。检查页面最后一项不被固定底部导航遮住。
8. 保持最大字号终止并重新启动应用，检查冷启动；再恢复默认字号，确认字号和布局缩回且状态未异常重置。

输入和当前页的保持断言作用于同一运行实例中的字号、透明度变化；重新启动后检查应用原本就保存的风格、主题与材质偏好。

模拟器可以在 Settings 中执行完全相同的操作。可选 CLI 先检查当前 Xcode 支持的 `ui` 子命令，再调整字号：

```sh
xcrun simctl help ui
xcrun simctl ui booted content_size large
xcrun simctl ui booted content_size accessibility-extra-extra-extra-large
```

如果本机 `simctl help ui` 没有该能力，使用模拟器 Settings 或 Xcode Accessibility Inspector。CLI 改 CSS / 浏览器根字号不能替代此步骤。Accessibility Inspector 从 Xcode → Open Developer Tool 打开，可协助检查裁切、控件名称和对比度，参见 [Apple 文档](https://developer.apple.com/documentation/accessibility/accessibility-inspector)。

## 五、macOS / iOS 降低透明度操作

系统设置路径：macOS 为“系统设置 → 辅助功能 → 显示 → 降低透明度”；iOS / iPadOS 为“设置 → 辅助功能 → 显示与文字大小 → 降低透明度”。参见 [Mac 显示辅助功能说明](https://support.apple.com/guide/mac-help/adjust-the-display-colors-mchl11ddd4b3/mac)。模拟器使用其 Settings 界面，不以直接修改 defaults 代替通知验证。

1. 先关闭系统降低透明度，在应用设置中手动选择液态玻璃，确认导航、演示区及浮层实际出现玻璃效果。记录所选风格、主题和材质。
2. 开启系统降低透明度。Mac 将应用与系统设置并排，**切换后不要先点回应用窗口**：应直接看到回退，以区分真正的原生通知与仅在 focus 时查询。iOS 返回应用后应立即采用新状态。
3. 检查导航、标签栏、已打开的菜单/对话框及玻璃演示表面：背景应实色，背后内容不能透出，不允许折射或背景模糊。用于分辨边界的描边和阴影可以保留。
4. 保持降低透明度开启，切换三套风格和浅深主题，新开菜单、Toast、对话框、底部面板；新建表面同样实色。选择毛玻璃再重复，确认回退不只覆盖液态折射。
5. 在系统降低透明度开启时终止并冷启动应用。第一帧及原生查询完成前应保持实色；不能先闪出折射再消失。
6. 让应用进入后台/最小化，改变系统设置后返回；最终状态应与系统一致。连续开关数次，检查较慢的旧查询不能把最终状态覆盖回去。
7. 关闭系统降低透明度并返回，确认恢复此前保存的材质。打开设置，用户的材质选择应仍在；退出重开后也应保留。

IPC 读取失败、订阅失败和迟到响应由上述控制器单元测试进行确定性故障注入。设备验证时记录控制台实际发生的错误，不把尚未触发的错误路径标为设备通过。

### 可辅助记录的 Web Inspector 信息

在可检查的开发 WebView 中执行以下只读表达式，配合截图记录。它只提供测量，不设置或伪造系统状态：

```js
({
  dynamicType: document.documentElement.hasAttribute('data-dynamic-type'),
  transparency: document.documentElement.dataset.transparency ?? 'no-preference',
  material: document.documentElement.dataset.material ?? 'solid',
  rootFont: getComputedStyle(document.documentElement).fontSize,
  bodyFont: getComputedStyle(document.body).fontSize,
  panes: document.querySelectorAll('.ts-liquid-pane').length,
  contentWidth: document.documentElement.scrollWidth,
  viewportWidth: innerWidth,
})
```

reduce 生效时应没有 `.ts-liquid-pane`；还要检查对应元素的 `backdrop-filter` / `-webkit-backdrop-filter` 和不透明背景。只看 pane 数量不能证明 LiquidUI 自身表面或普通毛玻璃也正确。

使用标准系统截图或模拟器截图保存证据，例如：

```sh
xcrun simctl io booted screenshot tessera-ios-max-type-reduce-transparency.png
```

## 六、最终验收记录

填写每一项的实际结果，不把“已实现”“源码核对通过”“浏览器模拟通过”写成“真机通过”。Apple 对大字号测试的要求包括重排、避免截断和重叠，参见 [Performing accessibility testing for your app](https://developer.apple.com/documentation/accessibility/performing-accessibility-testing-for-your-app)。

| 记录项 | 结果 / 证据 |
|---|---|
| 补丁基线 | `e938989a3c8b34344acbfa5de2eb90bca6f1c46b` |
| 实际测试提交 / 补丁校验值 | 包含本文更新的 Git 提交；此前交付包的校验值只对应上一轮独立无障碍补丁 |
| Node / Chromium / WebKit 版本与自动测试结果 | Node.js 24.22.3；Chromium 158.0.8127.0；WebKit 26.5；专项与既有回归的通过项、失败项及退出状态见第一节 |
| macOS / Xcode / Rust 版本和编译日志 | 当前提交的 CI `Apple WebView accessibility bridge compilation` 分别检查 macOS / iOS 模拟器目标；实际状态以 Actions 日志为准 |
| iPhone / iPad 型号、系统和字号档位 | 待验证 |
| 最大字号、冷启动与运行中变化截图 | 待验证 |
| 透明度开启、关闭、后台恢复、三风格截图 | 待验证 |
| 输入、当前页和材质偏好保持情况 | 待验证 |
| 最低支持版本无法测试的原因 | 待验证 |
| 发布状态 | 默认分支更新后由 GitHub Pages 工作流发布网页；无新增 SemVer Tag / 原生安装包 Release / 商店上传 |

只有 Apple 编译与上述设备矩阵实际完成后，才可将对应平台标为设备验证通过。本文保留未执行项，供后续在 Mac、iPhone 与 iPad 上逐项补齐。
