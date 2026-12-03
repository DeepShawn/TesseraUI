# LiquidUI 来源、同步范围与渲染验证

LiquidUI Vue 组件以 [DeepShawn/LiquidUI](https://github.com/DeepShawn/LiquidUI) 的正式 Vue 3 版为来源。本次核验的固定版本为 [`090f183fa66b402f2f81c982d01dfd476d49f16e`](https://github.com/DeepShawn/LiquidUI/tree/090f183fa66b402f2f81c982d01dfd476d49f16e)，上游标签 `vue-v1.0.2`。机器可读信息见 `upstream.json`。MIT 版权声明保留 Kelvin Zhang 与 DeepShawn。

## 同步内容

同步上游的 Button 文案变化首次宽度测量、Input/SearchField 的模型与布尔属性、Combobox 双模型、Sheet 吸附点模型、Sidebar 响应式状态和路由链接事件、模板 `disabled`/`open` 的布尔语义、Vue `useId`、`emits` 与组件实例类型。相关上游单元测试随代码同步。

上游 Vue 通过重导出共用 React 目录中的光学算法、弹簧求解器和 CSS。本仓库保留这些实现的本地文件，便于构建不依赖 React、可直接按需加载的材质包。

## 保留的适配

以下扩展保留在 TesseraUI，默认 16px 根字号、常规显示偏好与未受约束的控件尺寸下，应与上游渲染一致；由下面的真实上游比较验证。

- 动态字体：文字尺寸和文字控件使用相对根字号单位，在系统字体或浏览器文字尺寸增大时重排。
- 降低透明度：`data-transparency="reduce"` 能关闭原生 WebKit 中没有对应媒体查询的折射、预热与透明表面；移除标记后恢复用户的材质选择。该扩展在标记不存在时不改变上游的效果。
- SVG 定义：惰性加载材质包与 Vue 组件同时存在时共享 filter id 分配器，避免重复 id 引用错误。
- 受约束容器：分段、标签栏使用实际槽宽，菜单在视口边缘翻转/平移以保证内容可见。这些响应式扩展不承诺在上游本身溢出的位置仍保持像素相同；默认测试布局中的位置、运动和像素必须相同。

与上游一致指受支持的 LiquidUI 组件及其光学/运动实现。TesseraUI 独有的组件与重新设计的结合版不属于上游像素一致性承诺。

## 真实上游回归

`parity/compare.mjs` 独立构建固定提交的上游 Vue 源码和本地 Vue 源码，使用上游 Sonoma 壁纸、Geist 字体与共同的 17 个控件示例。参考图每次由上游实时渲染，不读取本地维护的截图基线。两个独立页面接收相同的输入与 16ms 帧时钟，并在相同的合成器时间点绘制。

每个主题采样 14 帧，覆盖静止、开关按住/释放、分段选中、滑块按住、标签按住/释放和菜单展开。浅色、深色共 28 对帧。检查每个 RGBA 像素、元素几何、计算变换、画布像素摘要、动画关键帧；还验证控件确实运动、状态确实改变且没有页面异常。

从仓库根目录运行：

```sh
npm ci
npx playwright install --with-deps chromium-headless-shell
node platforms/web/liquid/parity/compare.mjs
node platforms/web/liquid/parity/compare.mjs --no-webgl
npm run build
node platforms/web/liquid/parity/compare.mjs --integration-css
node platforms/web/liquid/parity/compare.mjs --integration-css --no-webgl
```

`--integration-css` 让候选页另行加载构建后的 `tokens.css`、`tessera.css`、`demo/liquid-preview.css`、`demo/liquid-demo.css` 与应用样式，并启用 `data-design="liquid"`、`data-shape="round"`、`data-material="liquid-glass"` 和 `.ts-root`。Glass 与 TabBar 还带有真实演示类 `glass-preview-sample` / `glass-stage-navigation`。两页根字号均为 16px，测试板共用上游字体与排版，以检查组件是否被集成样式污染。

可通过 `LIQUIDUI_UPSTREAM_DIR` 指向已有的上游检出；脚本会核验 HEAD 和所用源文件未偏离固定提交。未提供时自动在临时目录检出该提交。`CHROMIUM_PATH` 可指定支持 `HeadlessExperimental.beginFrame` 的 Chromium Headless Shell。`--theme=light` 或 `--theme=dark` 用于定位单主题问题。`PARITY_ARTIFACT_DIR` 可固定输出目录。

比较成功生成 `report.json`，记录上游提交、本地源码摘要、浏览器版本、渲染路径、CSS 集成范围和每帧结果。失败时同时保存上游图、候选图、差异图与几何 JSON。程序不会通过增大像素容差或更新本地基线接受差异。

本次在 Chromium Headless Shell 158.0.8127.0 中的实测结果见 `parity/verified.json`：

| 范围 | 渲染路径 | 浅色 + 深色 | 结果 |
| --- | --- | --- | --- |
| 组件库 | WebGL2 / SwiftShader | 28 对帧 | RGBA、几何、画布、运动均相同 |
| 组件库 | CSS / SVG 回退 | 28 对帧 | RGBA、几何、画布、运动均相同 |
| 加载 Tessera 集成 CSS | WebGL2 / SwiftShader | 28 对帧 | RGBA、几何、画布、运动均相同 |
| 加载 Tessera 集成 CSS | CSS / SVG 回退 | 28 对帧 | RGBA、几何、画布、运动均相同 |

该比较实际发现并修正了两个默认渲染差异：标签文字使用 `text-box` 后再设置 `overflow: hidden` 会切掉字母下伸部；菜单没有视口修正时写入 `translate: 0px` 会产生上游没有的包含块。比较保留了小屏需要的真实位移和动态字体重排。

这套桌面 Chromium 对照不代替 macOS/iOS 真机、Safari/WKWebView、触屏、Dynamic Type 和系统降低透明度验证。相应步骤与回归见 `docs/apple-accessibility-validation.md`。
