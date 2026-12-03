# LiquidUI 上游对齐与釉光结合版

## 实现边界

LiquidUI 使用 [DeepShawn/LiquidUI 的正式 Vue 版](https://github.com/DeepShawn/LiquidUI/tree/090f183fa66b402f2f81c982d01dfd476d49f16e/vue)，固定提交 `090f183fa66b402f2f81c982d01dfd476d49f16e`（`vue-v1.0.2`）。来源、许可证和有意保留的适配记录在 [UPSTREAM.md](../platforms/web/liquid/UPSTREAM.md)。

原来的 `.ts-switch`、`.ts-slider` 皮肤具有不同的几何与弹簧，不能作为“与 LiquidUI 相同”的实现。本次 Liquid 展示页、应用导航和设置控件直接使用上游 Vue 组件。Tessera 的 84 个组件继续支持原有三种外观与令牌配色；这些独有组件保持自己的接口，并不声称全部属于 LiquidUI。

Liquid 模式不再覆盖上游玻璃的模糊、折射深度、放大倍数、色散、高光或投影；展示使用上游 Sonoma 背景和本地 Geist 字体。系统降低透明度、动态字体、受约束容器的重排和跨 bundle SVG id 去重仍保留。默认组件相同的结论限定在实测环境与采样状态，不能扩大为所有浏览器、所有字号或整站布局的像素复制。

结合版重新设计为“釉光工作台”。内容使用暖石色实心卡片、孔雀釉重点色、非对称砖角与软衬线；玻璃用于操作和提示层。它提供真正可用的搜索、全部/收藏筛选、网格/列表切换、收藏持久化及详情面板。所有 Fusion 样式均有独立作用域，不修改 Liquid 模式的参数。

## 上游真实对照

运行器独立构建固定提交的上游和本地源码，使用同一背景、字体、指针输入与 16ms 时钟，比较 17 个控件示例的静止和交互帧。参考不是本地截图基准。每帧同时检查 RGBA 像素、元素几何、Canvas 摘要、计算变换、动画关键帧以及最终控件状态。

| 范围 | 路径 | 浅色 + 深色 | 本地结果 |
|---|---|---:|---|
| 组件库 | WebGL2 / SwiftShader | 28 对帧 | 零像素差异 |
| 组件库 | CSS / SVG 回退 | 28 对帧 | 零像素差异 |
| 加载实际 Tessera / 演示 / 应用样式 | WebGL2 / SwiftShader | 28 对帧 | 零像素差异 |
| 加载实际 Tessera / 演示 / 应用样式 | CSS / SVG 回退 | 28 对帧 | 零像素差异 |

本地环境：Chromium Headless Shell `158.0.8127.0`，840 × 540，根字号 16px。详细摘要见 [verified.json](../platforms/web/liquid/parity/verified.json)。CI 对每个提交重新执行四组比较；历史摘要不能代替当前提交的工作流结果。

```sh
npm ci
npx playwright install --with-deps chromium webkit
npm test
npm run test:liquid-parity
npm run test:liquid-parity -- --no-webgl
npm run test:liquid-parity -- --integration-css
npm run test:liquid-parity -- --integration-css --no-webgl
```

比较可通过 `LIQUIDUI_UPSTREAM_DIR` 使用本地上游检出，运行器核对 SHA 与源文件未改动。`CHROMIUM_PATH` 可指定已有 Headless Shell。失败时保存双方截图、逐像素差异和几何 JSON，不自动更新参考。

## 布局、交互与无障碍回归

`tests/e2e/design-showcase.e2e.cjs` 访问真正的 `demo/liquid.html`，分别验证 Liquid/Fusion × 320/390/768/1200px × 根字号 16/32/48px × 浅/深色，共 48 个组合/引擎。还覆盖两类浮层的六个大字号边界、键盘交互、搜索、收藏、刷新保持和不透明回退。布局采样等待有限的几何稳定窗口，保留严格的文字边界断言。

`dynamic-type.e2e.cjs` 检查应用的三套风格 × 320/768/1200px × 100/200/300% 字号，即 27 个组合/引擎；每个组合访问三页并保留输入。另外九个控件场景覆盖滚轮、OTP、标签、标签栏、步骤和可滚动索引。`apple-accessibility.e2e.cjs` 保留冷启动、异步竞态、通知/前台恢复、原生与媒体查询 OR、保存材质及动态浮层的检查。

```sh
npm run test:apple-a11y
```

其他浏览器测试使用静态服务器。先在一个终端执行 `npm run demo`，再在另一终端执行：

```sh
npm run test:design-showcase
TESSERA_BROWSER=webkit npm run test:design-showcase
npm run test:app-ui
npm run test:inputs
npm run test:a11y
npm run test:visual
```

视觉基准仍保留 410 个 Tessera 计算样式检查。移除 Liquid 近似皮肤影响 10 个目标/34 个属性；旧首页页头改为随控件换行增高，另更新 10 个页头目标的高度与顶部内边距，共 20 个属性。累计 20 个目标/54 个属性有意变更，390 个目标未改基准；其中 Tessera 三种外观与 Fusion 的 320 个非页头目标保持原基准。新增的上游比较负责验证实际 LiquidUI 的像素与运动。

发布前本地检查记录：`npm test` 通过（600 项对比度、157 个图标、23 项 Node 测试、331 项 Liquid 单元测试及类型检查）；输入检查 168/168、axe 扫描 60/60、计算样式检查 410/410 通过。实际新页面、应用交互及 Apple 无障碍前端回归在 Chromium 与 Linux WebKit 两个引擎通过。旧组件测试中适配导航的十项聚焦断言全部通过，但本地环境访问 Google Fonts 出现 `ERR_EMPTY_RESPONSE`，错误收集保持开启，因此该聚焦运行的总退出码为 1；完整组件套件仍以验证分支的 CI 结果为发布门禁。输入局部截图的透明矩形经同页全视口截图和命中测试确认属于截图合成异常，并非实际字段裁切。

## Apple 验证与发布

浏览器 WebKit 回归不等于 Safari / WKWebView 真机验证。当前 CI 另以 macOS runner 编译 Tauri 的 macOS 和 iOS 模拟器目标，检查原生通知绑定；系统设置切换、最大辅助功能字号、前后台通知和最低系统版本仍按 [Apple 真机/模拟器指南](apple-accessibility-validation.md)逐项操作并记录。

网页继续部署到现有 GitHub Pages。发布前在工作分支执行 CI；默认分支只快进到已检查的提交。Pages 构建生成 `build-info.json`，包含提交 SHA 和工作流运行 ID；上线后检查该文件、deploy job 及实际 JS/CSS 资源，避免把根跳转页的 HTTP 200 当作新版本部署成功。此次站点更新不新增 SemVer 标签或原生安装包 Release。
