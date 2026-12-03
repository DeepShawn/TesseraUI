# TesseraUI 设计规范

> **Tessera**：马赛克镶嵌用的一块块小石片、小瓷砖。每一块都被打磨得圆润，单看朴素，拼在一起才是完整的画面——一份 token 拼出 Apple、Android、Windows、Web 四端一致的界面。

- 版本：v0.2.0
- 日期：2026-11-18
- 目标平台：Apple（iOS / iPadOS / macOS / visionOS）、Android、Windows、Web
- 本文是规范的唯一来源；token 的具体数值以 `tokens/*.json` 为准，本文表格与之保持一致。

---

## 0. 设计语言

### 0.1 四个识别要素

现在常见的 UI 库长得越来越像：冷灰底、靛蓝或紫色主色、全胶囊按钮、毛玻璃、几何无衬线体。TesseraUI 刻意避开这些，用下面四个要素建立自己的面貌。**任何一个组件，都应该能看出其中至少两个。**

| 要素 | 规则 | 体现在 |
|---|---|---|
| **拼贴** | 成组的控件拆成一块块独立的砖，砖之间留 3px 砖缝露出底色，**不用分割线**。整组外角大（18 / 14）、内角小（6） | 列表、分段控制、按钮组、对话框按钮、底部标签栏、统计数字、菜单分隔（一道砖缝） |
| **釉面砖** | 能按的是**凸起的砖**：实色砖顶部一道 1px 釉光、底部 2px 砖厚；浅色砖只有砖厚。能填的是**凹槽**：顶部 1.5px 内阴影。按下时砖**下沉 1px**、砖厚变薄，而不是缩小 | 按钮、图标按钮、复选框、开关滑块 / 输入框、搜索框、开关轨道、分段控制底砖 |
| **软衬线** | 标题用把衬线磨圆的 Fraunces（SOFT 轴 100）配思源宋体；正文用 Instrument Sans 配系统黑体。数字、头像里的字也用衬线 | 所有 title、对话框标题、导航栏标题、统计数字、头像 |
| **矿物色** | 暖调石灰白作底（深色是窑烧炭色），**孔雀釉**是唯一的操作色；朱砂、赭石、青金、紫晶、橄榄五种颜料只做装饰 | 主按钮与选中态用釉色；头像、分类标签、插图用颜料 |

### 0.2 原则

1. **干净**：只有一个操作色；层次靠底色明暗和砖缝区分，不用分割线；只用两种字重。
2. **圆润**：没有尖角。拼贴外观下单个控件是圆角方砖而不是胶囊；圆融外观下控件是胶囊（见 0.4）。容器用大圆角，圆角采用连续曲率。
3. **有手感**：凸起的按、凹下的填，按下会沉；位移和缩放都用弹簧，拖动跟手，松手继承手指的速度。
4. **一致**：组件只引用语义 token，不写死色值；浅色、深色、增强对比度都靠切换 token 实现。

### 0.3 不做的事

- 毛玻璃不是默认效果：默认关闭，需要时按组件或全局打开（见 1.5）
- 单行控件不用胶囊形；正圆只留给单选（仅限默认的拼贴外观，圆融与流韵见 0.4）
- 不用冷灰和纯黑阴影；不用渐变色按钮
- 颜料色不表示状态，状态色（红、绿、琥珀）不做装饰

### 0.4 三种外观：拼贴、圆融与流韵

同一套颜色、字体、动效和组件，提供三种外观。三者共用全部代码，每次更新同时生效；切换外观不改变任何交互、键盘和读屏行为。下表先对比拼贴与圆融，流韵见表后。

| | 拼贴（tile，默认） | 圆融（round） |
|---|---|---|
| 单个控件 | 圆角方砖（按钮 14、标签 8） | 胶囊；头像、单选、徽标点是圆 |
| 容器 | 卡片 24、对话框 32 | 卡片 28、对话框 / 抽屉 36、菜单 24 |
| 成组控件 | 独立的砖，3px 砖缝，外角大、内角 6 | **合成一整块**，没有缝：按钮组、分页、分段控制是一整条浅底胶囊，选中项浮起成一颗小胶囊 |
| 列表、表格、折叠面板、统计 | 一行一块砖，砖缝分隔 | 一整块圆角面，行与行之间**没有缝、没有线**，悬停时行内浮出一颗胶囊 |
| 分割线 | 用砖缝代替 | 只留白，不画任何线（导航栏、标签页、菜单、命令面板、代码块都没有线） |
| 质感 | 釉光 + 2px 砖厚；输入框是凹槽 | 整面柔光（顶部略亮、底部略暗），没有硬边；输入框是平的浅底胶囊 |
| 按压 | 下沉 1px，砖厚变薄 | 轻轻一捏，缩小到 97% |
| 独立的一排按钮（对话框） | 一组拼贴砖 | 两颗胶囊，间距 8 |

**流韵**以圆融为基础（成组控件合成一整块、没有砖缝和分割线），再做三件事：

| | 流韵（flow） |
|---|---|
| 方圆之间 | 控件静止时的圆角介于方砖与胶囊之间（40 高的按钮圆角 17，卡片 26、面板 34、菜单 22、列表行 18），按下时变成胶囊，松手 bouncy 弹回——形状会“呼吸” |
| 水波 | 按下处荡开两圈清透的涟漪（一圈亮边、中间透明），不是实心墨点 |
| 开关 | 拨动时从滑块落脚处溅起两圈涟漪；滑块像水滴一样先被拉扁、再回弹、轻晃两下；轨道颜色从滑块一侧灌满 |
| 选择 | 复选框、单选像水珠一样弹一下；分段控制的选中块移动时有液面张力（被拉扁再回弹）；标签栏选中的图标弹一下 |
| 浮层 | 对话框、菜单、提示消息由模糊到清晰浮现，像从水下浮上来 |
| 釉光 | 鼠标移过按钮、卡片时，一小片高光跟着指针流动（桌面） |
| 触感 | 五档，四端统一命名：选择（复选框、单选、分段控制、标签栏、分页）、轻触（主要按钮）、中等（开关打开）、确认、警告（危险按钮）。Web 用 Vibration API / iOS 开关控件，Android 用 View 触感常量，Apple 用 sensoryFeedback；Windows 没有通用触感接口 |
| 性能保护 | 持续掉帧（Web：连续 2 秒低于 45 帧）、电量低、省电 / 低电量模式时自动退回圆融；页面在后台时暂停监测 |
| 启用条件 | 只在性能较好的设备上启用：没有打开“减弱动态效果”，没有开省电 / 省流量，处理器不少于 6 核，内存不少于 4GB；否则自动改用圆融 |

设计参考了 Apple Liquid Glass（随动作变化的高光）、Material 3 Expressive（弹簧按压与形状变形）以及社区的液态开关，取其“光会流动、形状会呼吸、材质像水”的感受，用 TesseraUI 的釉面、矿物色和更轻的实现重新设计，不使用折射、粘连滤镜等耗电的效果。

- 增强对比度下，圆融和流韵外观会加回 1px 描边，保证边界可辨。
- 形状与动效数值是 `tokens/foundation.json` 的 `shape.round`、`shape.flow`，导出到四端。
- 打开方式：Web 用 `Tessera.setShape('round' | 'flow')`（或在 `<html>` 上写 `data-shape`）；Apple 用 `.tesseraShape(.round | .flow)`；Android 用 `TesseraTheme(shape = TesseraShape.Round | Flow)`；Windows 在最后合并 `TesseraShapeRound.xaml` 或 `TesseraShapeFlow.xaml`。

---

### 0.5 三种风格：TesseraUI、LiquidUI 与结合版

LiquidUI（Glisse）是一套忠实还原 Apple Liquid Glass 的 Web 组件库，其正式 Vue 版已按 `090f183` 固定并同步到 TesseraUI，来源与保留适配见 `platforms/web/liquid/UPSTREAM.md`。风格（design）是外观与材质之上的一层：它决定颜色、字体与控件手感，并在切换时一并套用一组默认的外观与材质。

| | TesseraUI（`tessera`，默认） | LiquidUI（`liquid`） | 结合版（`fusion`） |
|---|---|---|---|
| 颜色 | 石色、孔雀釉、矿物颜料 | 系统色：中性灰底、蓝色操作色 `#0066CC`、绿色开关、系统色颜料 | 同 TesseraUI |
| 字体 | Fraunces + 思源宋体标题，Instrument Sans 正文 | 上游 Geist Variable，中文回退到系统字体 | 同 TesseraUI |
| 砖面 | 釉光与砖厚，按下下沉 | 无釉光、无砖厚 | 同 TesseraUI |
| 默认外观 · 材质 | 拼贴 · 实色 | 圆融 · 液态玻璃 | 流韵 · 液态玻璃 |
| 开关 | 52×30 方圆轨道，带开 / 关标记 | 直接使用上游 Switch 的布局与弹簧，不用 CSS 近似尺寸 | Tessera 开关保留标记；Vue 开关使用矿物色 |
| 分段控制 | 墨色选中砖 | 白色胶囊，拖动时抬起成玻璃 | 玻璃操作层，实色内容卡片 |
| 滑块 | 方圆手柄 | 胶囊手柄，拖动时变成玻璃 | 玻璃操作层，实色内容卡片 |
| LiquidUI 的 Vue 组件 | 原样 | 原样 | 改用 Tessera 的颜色、文字色与焦点环 |

- 数值来源：`tokens/design.json` 写明每种风格的默认外观与材质，以及 LiquidUI 的语义颜色（引用 `color.primitives.json` 的 `system` 色板）与字体。构建时生成 `:root[data-design="liquid"]` 下的全部颜色，四种主题（浅色、深色及其增强对比度）各一套；对比度检查对两套配色各跑 300 项。
- 打开方式：Web 用 `Tessera.setDesign('tessera' | 'liquid' | 'fusion')`，返回实际使用的 `{ design, shape, material }`；之后仍可用 `setShape`、`setMaterial` 单独修改。只在 `<html>` 上写 `data-design` 时，`Tessera.init()` 会补上没写的外观与材质。
- 降低透明度、增强对比度或强制颜色时，玻璃滑块与指示器回到实色，液态玻璃回退到实色材质。
- 原生三端暂未提供 LiquidUI 风格与结合版。

## 1. 基础 Token

Token 分三层：

| 层 | 说明 | 例子 |
|---|---|---|
| 原始色板 | 石色、孔雀釉、五种颜料、三种状态色，只给语义 token 引用 | `stone.100`、`glaze.600`、`cinnabar.500` |
| 语义 token | 按用途命名，组件只用这一层 | `bg.surface`、`text.primary` |
| 组件 token | 个别组件的专属值，默认指向语义 token | `button.height.md` |

源文件：`tokens/color.primitives.json`（原始色板）、`tokens/color.semantic.json`（语义颜色）、`tokens/foundation.json`（字体、间距、圆角、拼贴、阴影、层级、断点）、`tokens/motion.json`（动效）。`npm run build` 导出到四端，见第 8 节。

### 1.1 颜色

表中的百分比都指不透明度，例如“墨 6%”表示 6% 不透明度的墨色。墨 = #1F1B16（带暖调的近黑），石白 = #F0ECE4。

**底色与文字**

| Token | 用途 | 石灰（浅色） | 夜窑（深色） |
|---|---|---|---|
| `bg.canvas` | 页面底，也是砖缝的颜色 | #EFEBE4 | #151310 |
| `bg.surface` | 卡片、砖面 | #FBF9F5 | #1E1C18 |
| `bg.elevated` | 浮层（菜单、弹窗、抽屉） | #FFFFFF | #282521 |
| `bg.elevated-2` | 浮层上的浮层 | #FFFFFF | #322F2A |
| `bg.inverse` | 反色砖：提示消息、工具提示 | #1F1B16 | #F0ECE4 |
| `bg.scrim` | 遮罩 | 墨 36% | 黑 60% |
| `fill.default` | 输入框、次要控件的底 | 墨 6% | 石白 8% |
| `fill.control-off` | 开关关闭时的轨道 | #D9D3C8 | #4A453D |
| `text.primary` | 主文字 | #1F1B16 | #F0ECE4 |
| `text.secondary` | 次要文字 | #5E584E | #ADA699 |
| `text.tertiary` | 占位文字、禁用 | #77716A | #7D776B |
| `text.on-solid` | 实色砖上的文字 | #FFFFFF | #FFFFFF |
| `text.inverse` | 反色砖上的文字 | #F0ECE4 | #1F1B16 |

**描边与砖面质感**

| Token | 用途 | 石灰 | 夜窑 |
|---|---|---|---|
| `border.subtle` | 极少量需要的细线（标签页底线、导航栏底线） | 墨 8% | 石白 8% |
| `border.strong` | 复选框、单选的外框 | 墨 45% | 石白 45% |
| `border.surface` | 卡片、浮层外描边 | 无 | 石白 6% |
| `border.field` | 输入框描边（只在增强对比度下出现） | 无 | 无 |
| `edge.solid` | 实色砖的砖厚 | 黑 22% | 黑 32% |
| `edge.soft` | 浅色砖的砖厚、凹槽内阴影 | 墨 10% | 黑 40% |
| `sheen` | 釉光 | 白 16% | 白 10% |
| `shadow.color` | 阴影颜色 | 墨 | 黑 |
| `material.glass` | 可选毛玻璃的底色 | #FBF9F5 72% | #1E1C18 72% |
| `material.glass-thumb` | 毛玻璃滑块（开关、分段控制） | 白 62% | #1E1C18 50% |
| `material.glass-rim` | 毛玻璃边缘高光 | 白 75% | 白 20% |

**操作色与状态色**

| Token | 用途 | 石灰 | 夜窑 |
|---|---|---|---|
| `accent.solid` | 主按钮（孔雀釉） | #0F6B63 | #0F6B63 |
| `accent.control` | 非文字实色控件：开关开启、复选框和单选选中 | #0F6B63 | #1F8A7E |
| `accent.text` | 链接、选中文字 | #0F6B63 | #6CBDB1 |
| `accent.subtle` | 选中项底色 | 釉 10% | 釉 20% |
| `focus.ring` | 键盘焦点框 | #0F6B63 | #6CBDB1 |
| `focus.glow` | 输入框聚焦光晕 | 釉 22% | 釉 38% |
| `selection` | 选中文字的底色 | 釉 22% | 釉 32% |
| `danger.solid` / `.text` | 危险 | #B42318 / #B42318 | #B42318 / #FF8A7A |
| `success.solid` / `.text` | 成功 | #3D6B1C / #3D6B1C | #3D6B1C / #9CCB6B |
| `warning.solid` / `.text` | 警告 | #8A5600 / #8A5600 | #8A5600 / #E0A643 |
| `danger/success/warning.subtle` | 各状态的浅底色 | 对应 solid 10% | 对应 solid 22% |
| `state.hover` / `state.pressed` | 一般元素的叠加层 | 墨 5% / 墨 9% | 石白 6% / 石白 10% |
| `state.solid-hover` / `state.solid-pressed` | 实色砖的叠加层 | 白 8% / 黑 10% | 白 8% / 黑 10% |

**矿物颜料**（只用于头像、分类标签、插图，不表示状态）

| 颜料 | `pigment.*`（砖色） | `-text`（石灰 / 夜窑） | `-subtle` |
|---|---|---|---|
| 朱砂 cinnabar | #C4472D | #93301C / #F0A08C | 砖色 14% / 26% |
| 赭石 ochre | #B7862B | #7A5512 / #E3B866 | 同上 |
| 青金 lapis | #2F4E9E | #243E80 / #9DB2EC | 同上 |
| 紫晶 amethyst | #7B4C9C | #5E3778 / #C9A6E2 | 同上 |
| 橄榄 olive | #6A7A2B | #4D5A1A / #BFCB7A | 同上 |

**用色规则**

- 孔雀釉是唯一的操作色：主按钮、选中、链接、焦点都用它。
- 红、绿、琥珀只表示状态，而且总是配图标或文字，不单靠颜色。颜料色只做装饰，不放在按钮和反馈上。
- 实色砖（`*.solid`）在两种模式下用同一个值，保证白字对比度达标；深色下调亮的版本只用于文字、图标和非文字控件。
- 对比度由 `npm run check:contrast` 自动检查，共 300 项全部通过 WCAG AA，报告见 [contrast-report.md](contrast-report.md)：所有文字色（含三级文字色）在各级底色、输入框底上 ≥ 4.5:1；状态文字、颜料文字在自己的浅底上 ≥ 4.5:1；实色砖上的白字在悬停、按下时仍 ≥ 4.5:1；反色砖上的文字 ≥ 4.5:1；焦点框、实色控件、增强对比度下的描边 ≥ 3:1。占位和禁用色按 WCAG 规定除外。

**增强对比度**

在浅色、深色之外各有一套增强对比度色值，只覆盖需要变化的 token：次要和占位文字各加深一档，`border.subtle` 加强，`border.surface` 和 `border.field` 出现实线描边，开关轨道加深。Windows 例外，见 6.2。

禁用状态：整体 40% 不透明度，不响应悬停和按下。

### 1.2 字体

| 用途 | 英文和数字 | 中文 |
|---|---|---|
| 标题（display、title-1/2/3） | **Fraunces**，可变字体，SOFT 轴 100（把衬线磨圆）、WONK 0 | 思源宋体 |
| 正文、标签、说明 | **Instrument Sans** | 系统黑体 |
| 代码、快捷键 | JetBrains Mono | — |

三种字体都是 SIL OFL 开源授权，可以随应用分发。

| 平台 | 标题里的中文 | 正文里的中文 | 英文回退 |
|---|---|---|---|
| Apple | 宋体-简 Songti SC（系统自带） | 苹方 | 系统字体 |
| Android | Noto Serif CJK（即思源宋体，多数设备自带） | Noto Sans CJK（即思源黑体） | Roboto |
| Windows | 思源宋体（系统不带，需打包；不打包时回退微软雅黑） | 微软雅黑 Microsoft YaHei UI | Segoe UI Variable |
| Web | Noto Serif SC（Google Fonts 按字切片加载） | 按苹方、思源黑体、微软雅黑依次回退 | system-ui |

- 只用两种字重：常规 400、半粗 600
- 字号随系统的“文字大小”设置缩放

| Token | 字号 | 行高 | 字重 | 字体 | 字距 | 用途 |
|---|---|---|---|---|---|---|
| `font.display` | 44 | 52 | 600 | 衬线 | −2% | 大标题 |
| `font.title-1` | 32 | 40 | 600 | 衬线 | −1.5% | 页面标题 |
| `font.title-2` | 24 | 32 | 600 | 衬线 | −1% | 区块标题、对话框标题 |
| `font.title-3` | 19 | 26 | 600 | 衬线 | 0 | 卡片标题、导航栏标题 |
| `font.body` | 16 | 26 | 400 | 无衬线 | 0 | 正文 |
| `font.body-sm` | 14 | 22 | 400 | 无衬线 | 0 | 次要正文、表单 |
| `font.label` | 14 | 20 | 600 | 无衬线 | 0 | 按钮、标签页 |
| `font.caption` | 12 | 18 | 400 | 无衬线 | 0 | 说明文字、标签 |
| `font.overline` | 11 | 16 | 600 | 无衬线 | +12%，全大写 | 眉题：区块标题上方的小字 |

单位都是 px，各平台 1:1 换算为 pt（Apple）、dp/sp（Android）、有效像素 epx（Windows）。长篇阅读的正文，行高可以放宽到 1.75 倍。

### 1.3 间距与尺寸

- 基础单位 4px：`space.1` = 4、`space.2` = 8、`space.3` = 12、`space.4` = 16、`space.5` = 20、`space.6` = 24、`space.8` = 32、`space.10` = 40、`space.12` = 48、`space.16` = 64
- 常用值：卡片内边距 20–24，手机页边距 16，区块之间 32–48（展示型页面可到 96）
- 控件高度：`size.sm` 32、`size.md` 40（默认）、`size.lg` 48
- 移动端可点击区域不小于 44×44（看起来可以小，热区要够）
- **拼贴**：`tile.grout` = 3（砖缝宽），`tile.edge` = 2（砖厚）

### 1.4 圆角与形状

| Token | 值 | 用在 |
|---|---|---|
| `radius.grout` | 6 | 拼贴组的内角、单块小砖 |
| `radius.sm` | 8 | 标签、徽标（复选框用 7） |
| `radius.md` | 14 | 按钮、输入框、图标按钮（md 尺寸；sm 用 11，lg 用 17，约为高度的 35%） |
| `radius.lg` | 18 | 菜单、提示消息、列表等拼贴组的外角、多行文本框 |
| `radius.xl` | 24 | 卡片 |
| `radius.2xl` | 32 | 弹窗、底部抽屉 |
| `radius.full` | 9999 | 只用于单选 |

- **单个控件是圆角方砖，不是胶囊。** 控件圆角约为高度的 35%：明显圆润，但仍看得出是方砖、不是胶囊。头像是 36% 圆角的方砖；开关轨道 52×30、圆角 13，滑块 24×24、圆角 10（轨道圆角 − 内边距 3 = 10，里外两条弧线平行）。
- **拼贴组外角大、内角小**：组的四个外角用 `lg`（或控件自身的 `md`），砖与砖相邻的内角一律 `grout` 6。
- 圆角采用连续曲率（squircle）：直边转进弯角的地方没有折点。Apple 原生支持（`.continuous`）；Web 暂不启用 `corner-shape`（Chromium 当前实现的边缘抗锯齿不足，放大看有锯齿），先用普通圆角；Android、Windows v0.1 先用普通圆角，v0.2 提供 squircle Shape。
- **砖面质感的画法（防锯齿）**：釉光、砖厚用渐变绘制，跟着圆角一起被裁切；凹槽用带 2px 模糊的内阴影。**不要用不模糊的偏移内阴影**（如 `inset 0 -2px 0`）——它在圆角处会切出两个尖角，看起来有锯齿。各平台同理：Apple 用 `clipShape` 裁切的色带，Android 用 `drawBehind` + `clip`，Windows 用被同圆角 Border 裁切的 Rectangle。
- 嵌套规则：里层圆角 = 外层圆角 − 内边距。

### 1.5 阴影与层级

**阴影**——颜色用 `shadow.color`（浅色是带暖调的墨色，不是纯黑）

| Token | 值（浅色） | 用在 |
|---|---|---|
| `shadow.1` | `0 1px 2px 墨 5%, 0 4px 14px 墨 5%` | 卡片 |
| `shadow.2` | `0 2px 6px 墨 7%, 0 14px 36px 墨 10%` | 菜单、提示消息 |
| `shadow.3` | `0 4px 12px 墨 9%, 0 28px 72px 墨 16%` | 弹窗、底部抽屉 |

深色模式下，各级阴影改为黑色 40% 不透明度，同时卡片和浮层加 1px `border.surface` 描边。

阴影只负责“浮起来”（卡片、浮层）。控件本身的立体感交给砖厚和釉光，不用阴影。

**材质：可选毛玻璃**

- 默认不用毛玻璃：导航栏、标签栏用不透明的 `bg.canvas`，靠一条 `border.subtle` 和下面的内容分开。
- 需要时可以打开：单个组件加 `.ts-glass`，或在根元素上写 `data-material="glass"` 全局打开。适用于导航栏、标签栏、菜单、提示消息，以及开关滑块、分段控制的选中砖。
- 参数：`material.glass` 底色，背景模糊 20px（滑块类 6–8px），饱和度 180%，边缘一圈 `material.glass-rim` 高光。
- 滑块类的毛玻璃会透出下面轨道的颜色；按住时放大成透镜。
- 系统开启“降低透明度”时自动退回不透明底色；浏览器不支持 `backdrop-filter` 时同样退回。
- 各平台对应：Apple 用 `.ultraThinMaterial` / `.regularMaterial`；Windows 用 Acrylic（浮层）、Mica（窗口底）；Android 12+ 用 `RenderEffect` 模糊，更低版本退回不透明底色。

**材质：Web 液态玻璃**

- 通过 `data-material="liquid-glass"` 为导航栏、标签栏、菜单、提示消息、气泡卡片、对话框、底部面板和抽屉启用 Glisse 的液态玻璃。单个容器可用 `data-liquid-glass="regular"` 或 `data-liquid-glass="clear"`。
- Glisse 根据宿主圆角绘制边缘高光，并对底图进行折射。Glisse 的材质变量由 Tessera 令牌驱动：底色取 `material.glass`，投影取 `shadow.color`，边线与文字取文字色，填充取强调色，焦点环取 `focus.ring`，所以浅色、深色与三种外观无需另配。浮层保留各自的投影层级。降低透明度或增强对比度时采用实色。接入示例见 [Web 端文档](../platforms/web/README.md#liquid-glass)。

**层级**（从下往上）

| Token | 值 | 用在 |
|---|---|---|
| `z.sticky` | 100 | 吸顶栏 |
| `z.overlay` | 200 | 遮罩 |
| `z.modal` | 300 | 弹窗、抽屉 |
| `z.popover` | 400 | 下拉菜单、气泡卡片 |
| `z.toast` | 500 | 提示消息 |
| `z.tooltip` | 600 | 工具提示 |

下拉菜单放在弹窗之上，弹窗里打开的下拉菜单才不会被盖住。

### 1.6 栅格与断点

| 断点 | 宽度 | 列数 | 列间距 | 页边距 |
|---|---|---|---|---|
| 手机 | < 640px | 4 | 16 | 16 |
| 平板 | 640–1024px | 8 | 24 | 32 |
| 桌面 | > 1024px | 12 | 24 | 内容最宽 1200，居中 |

---

## 2. 动效

### 2.1 规则

- 位置、大小、缩放用弹簧动画；颜色、透明度用“时长 + 曲线”。
- **按下是“沉”而不是“缩”**：砖往下沉 1px、砖厚从 2px 变 1px，80ms；松手用 snappy 弹回。
- **进场是“落砖”**：从上方 6px、放大 1.5% 落到位并淡入，smooth。
- **成片出现时“铺砖”**：网格按对角线（行号 + 列号）依次出现，每步 30ms，最多错开 8 步。
- 元素越大，回弹越小；整页级别的动画不回弹。
- 退出比进入快，时长约为进入的 70%。
- 同一时间只让一个主要元素在动，其他元素保持静止或只做淡入。
- 只对 transform 和 opacity 做动画，避免页面重新排版。

### 2.2 弹簧 token（质量都取 1）

| Token | 时长 | 回弹 | 刚度 | 阻尼 | 用在 |
|---|---|---|---|---|---|
| `spring.snappy` | 0.3s | 0.15 | 439 | 36 | 按钮回弹、开关、复选框、指示器前沿、动态图标 |
| `spring.smooth`（默认） | 0.4s | 0 | 247 | 31 | 弹窗、抽屉、菜单、卡片展开、页面转场 |
| `spring.bouncy` | 0.5s | 0.25 | 158 | 19 | 提示消息、拖拽松手归位 |

- 换算公式：刚度 = (2π ÷ 时长)²，阻尼 = 4π × (1 − 回弹) ÷ 时长
- 公式由构建脚本计算，表中数值和导出到各平台的数值一致
- SwiftUI：填“时长 + 回弹”，`Animation.spring(duration:bounce:)`
- Jetpack Compose：填“阻尼比（= 1 − 回弹）+ 刚度”，`spring(dampingRatio, stiffness)`
- Windows：Composition 的 `SpringNaturalMotionAnimation` 填“阻尼比 + 周期（= 时长）”；XAML Storyboard 没有弹簧，用 `BackEase` 近似
- Web（JS）：库自带的 `Spring` 类，填“刚度 + 阻尼”，支持打断和初速度
- Web（纯 CSS）：用构建脚本模拟出的 `linear()` 曲线，`--ts-spring-*`；CSS 曲线的时长是弹簧完全停稳的时间（snappy 460ms、smooth 616ms、bouncy 704ms），比“感知时长”长

### 2.3 时长与曲线 token

| Token | 值 | 用在 |
|---|---|---|
| `duration.instant` | 100ms | 悬停、按下时的变色 |
| `duration.fast` | 150ms | 复选框、输入框聚焦、关闭类动画 |
| `duration.normal` | 250ms | 遮罩淡入、内容切换、主题切换 |
| `duration.slow` | 350ms | 不支持弹簧时，给大元素位移用 |
| `ease.standard` | `cubic-bezier(0.2, 0, 0, 1)` | 元素在屏幕内变化 |
| `ease.enter` | `cubic-bezier(0.05, 0.7, 0.1, 1)` | 进场，先快后慢 |
| `ease.exit` | `cubic-bezier(0.3, 0, 0.8, 0.15)` | 离场，先慢后快 |
| `ease.linear` | `linear` | 只用于进度条和骨架屏 |

### 2.4 组件动效

| 组件 | 动效 |
|---|---|
| 按钮及所有可点击元素 | 按下 80ms 下沉 1px、砖厚变薄，松手用 snappy 弹回 |
| 开关 | 可以点，也可以按住滑块左右拖：拖动 1:1 跟手，拖出两端有橡皮筋阻力；拖过中线时轨道先变色，提示松手后的结果；松手按位置（过半）或速度（> 500px/s 朝甩的方向）决定开关，滑块用 snappy 弹到位。按住时滑块横向拉宽 6px，开启时向左长。轨道里有开（竖线）/ 关（小圆圈）标记，不只靠颜色区分 |
| 复选框 | 150ms 填色，勾号从左往右描出来 |
| 单选 | 中间的小方砖从 −45° 转正并放大，snappy |
| 输入框 | 聚焦时 150ms 内底色变成 `bg.surface`，`focus.glow` 光晕从 0 扩到 3px |
| 下拉菜单 | 从触发位置展开（从 0.96 缩放到 1 并淡入），smooth；关闭时只淡出，150ms |
| 弹窗 | 遮罩 250ms 淡入；面板从 0.96 缩放到 1 并淡入，smooth；关闭 150ms，缩到 0.98 并淡出 |
| 底部抽屉 | smooth 滑入；拖动跟手，松手按 2.5 的规则停到档位 |
| 选中指示器（标签页、分段控制） | 朝移动方向的那条边用 snappy，另一条边用 smooth；两边速度不同，移动时自然拉长，到位后收拢。分段控制的选中砖是一块墨色釉面砖，在底砖之间滑过，圆角跟随落脚的那块砖（首尾外角大）；也可以按住任意一块左右拖：从选中砖起手时它 1:1 跟手；从别的块起手时选中砖先追到手指下面再跟着走。松手落到最近的一块，甩得够快就朝甩的方向走一块。细条指示器用 scaleX 拉长；选中砖改宽度，因为 scaleX 会压扁圆角——它是绝对定位元素，改宽度不会引起页面重排 |
| 提示消息 | 反色砖从顶部落下，同时从 0.9 放大到 1，bouncy；停留 3 秒（带操作按钮的 5 秒）；可以上滑甩掉；离场 150ms |
| 卡片展开 | 位置、尺寸、圆角（20→0）一起过渡，smooth；详情内容晚 50ms 淡入；可以下拉手势返回 |
| 列表、网格进场 | 落砖；列表每块错开 30ms，网格按对角线错开，最多 8 步 |
| 骨架屏 | 光带 1.5 秒扫一次，linear 循环 |
| 动态图标 | 菜单↔关闭、播放↔暂停、勾选、收藏做变形动画，snappy |

### 2.5 手势

- 拖动时元素和手指 1:1 同步移动，不加任何缓动。
- 松手时把手指当时的速度交给弹簧作为初速度。“流畅感”主要来自这一步。
- 松手速度超过 500px/s，就朝滑动方向切到下一档；没超过就停到最近的档位。
- 拖出边界后阻力越来越大，像拉橡皮筋。

---

## 3. 深色模式

色值见 1.1，本节是规则。

- 两套主题叫“石灰”（浅色）和“夜窑”（深色）：都是暖调，夜窑是窑烧后的炭色，不是冷灰。
- 深色模式不是把颜色反过来，而是“越靠前的层越亮”：页面底 → 卡片 → 浮层 → 浮层上的浮层，依次变亮，用亮度代替阴影表现层级。砖缝（页面底）始终最暗，所以拼贴在深色下依然清楚。
- 背景不用纯黑，文字不用纯白（石白 #F0ECE4）：看着不刺眼，OLED 屏滚动时也不容易拖影。
- 卡片和浮层加 1px `border.surface` 描边，把边界勾出来；阴影规则见 1.5。
- 釉光、砖厚在深色下保留，只调不透明度。
- 主题三选一：石灰、夜窑、跟随系统，默认跟随系统。
- 切换主题时整屏做一次 250ms 交叉淡化，不让每个组件各自过渡颜色。
- 图标颜色跟随文字色（currentColor）；插图和品牌图形另外准备深色版本。
- 状态栏文字颜色跟随当前主题；Windows 标题栏随主题切换深浅色。

---

## 4. 图标（全部自己画）

### 4.1 绘制规格

- 画布 24×24，四周各留 2px，图形画在中间 20×20 的区域里
- 线条 1.5px，线头和转角都是圆的；图标里的方形带 3–4px 圆角（小方形 1.5–2.5px），和组件的“圆角方砖”一致
- 基准形状：圆形直径 20，正方形 18×18，竖长方形 16×20，横长方形 20×16。按这些尺寸画，不同形状的图标看起来才一样大
- 尺寸：16、20、24 三档。16px 单独画一版，线条不变细，同时删减细节，免得糊成一团
- 样式：线性（默认）和实心（选中状态）。例如底部标签栏里，选中的图标从线性切换成实心
- 颜色：单色，跟随文字颜色（currentColor）
- 同一类图标的细节量保持一致，例如所有文件类图标的折角大小相同

### 4.2 首批图标（v0.1 已完成：141 个线性 + 16 个实心 = 157 个）

分类表在 `icons/source.mjs` 的 `categories` 里，构建时会检查每个图标都有分类。

| 分类 | 数量 | 图标 |
|---|---|---|
| 箭头方向 | 18 | arrow-left/right/up/down、arrow-up-right、arrow-down-left、chevron-left/right/up/down、chevrons-up-down、corner-up-left、corner-down-right、undo、redo、expand、collapse、external-link |
| 通用操作 | 33 | plus、minus、close、check、plus-circle、minus-circle、edit、trash、copy、paste、share、download、upload、refresh、search、zoom-in、zoom-out、filter、sliders、sort、more、more-vertical、link、bookmark、flag、tag、eye、eye-off、print、archive、send、history、check-square |
| 导航 | 13 | home、menu、settings、grid、list、sidebar、maximize、minimize、compass、globe、location、calendar、clock |
| 状态 | 7 | success、warning、error、info、help、loader、bolt |
| 文件 | 10 | file、file-text、file-plus、folder、folder-open、image、video、paperclip、cloud、book |
| 通讯 | 8 | message、message-circle、phone、mail、bell、bell-off、at-sign、inbox |
| 媒体 | 14 | play、pause、stop、skip-back、skip-forward、volume、mute、camera、mic、mic-off、music、headphones、shuffle、repeat |
| 用户 | 10 | user、users、user-plus、login、logout、lock、unlock、shield、shield-check、key |
| 商务 | 14 | cart、bag、wallet、credit-card、coupon、receipt、package、gift、store、truck、chart-bar、trending-up、percent、briefcase |
| 其他 | 14 | heart、star、sun、moon、smile、sparkle、wifi、bluetooth、battery、layers、scan、lightbulb、code、terminal |

实心版（16 个）：home、star、heart、user、bell、bookmark、flag、message、folder、location、play、pause、stop、shield、moon、success。

还没做：16px 的精简版（目前 16px 直接缩小 24px 版本）。

### 4.3 命名与交付

- 命名：小写英文加短横线，实心版加后缀 `-fill`，例如 `heart` 和 `heart-fill`
- 源文件：SVG
- 导出：Web 用 SVG 组件，Apple 用矢量资源（Asset Catalog，保留矢量数据），Android 用 VectorDrawable，Windows 用 SVG（WinUI 的 `SvgImageSource`）或 PathIcon
- 规范检查：`npm run check:icons` 自动检查画布、线宽、圆头圆角、单色、命名

---

## 5. 组件

### 5.1 通用规范

- 尺寸：sm 32、md 40（默认）、lg 48，适用于按钮、输入框、分段控制等
- 状态：每个组件都要有默认、悬停、按下、聚焦、禁用；需要时再加加载、错误、选中
- 外观：浅色、深色两套都要做
- 能按的控件是凸起的砖（见 0.1 釉面砖）；成组时用拼贴，不用分割线
- 输入类控件是凹槽：`fill.default` 底色、顶部内阴影、没有边框；聚焦时底色变成 `bg.surface`，出现 1px `focus.ring` 内描边和 3px `focus.glow` 光晕
- 键盘聚焦：2px 实色 `focus.ring` 描边，和组件之间留 2px 间隙
- 移动端可点击区域不小于 44×44

### 5.2 组件清单

共约 80 个，标 ★ 的 22 个为首批。

**操作**
按钮 Button ★（主要/次要/文字/危险）、图标按钮 IconButton ★、按钮组 ButtonGroup、分割按钮 SplitButton、悬浮按钮 FAB、链接 Link

**输入**
文本框 TextField ★、多行文本 TextArea、密码框 PasswordField、搜索框 SearchField ★、数字步进器 NumberInput、验证码输入 OTPInput、下拉选择 Select ★、自动补全 Autocomplete、标签输入 TagInput、复选框 Checkbox ★、单选 Radio ★、开关 Switch ★、滑块 Slider（单值/范围）、分段控制 SegmentedControl ★、评分 Rating、文件上传 FileUpload

**选择器**
日期 DatePicker、时间 TimePicker、日期范围 DateRangePicker、滚轮选择器 WheelPicker、颜色选择器 ColorPicker、日历 Calendar

**表单**
表单 Form、表单项 FormField（含标签、帮助文字、错误提示、校验状态）、表单分组 FieldGroup

**导航**
顶部导航栏 NavBar ★、底部标签栏 TabBar ★、标签页 Tabs ★、侧边栏 Sidebar、面包屑 Breadcrumb、分页 Pagination、步骤条 Steps、菜单 Menu ★、右键菜单 ContextMenu、命令面板 CommandPalette、目录锚点 Anchor

**数据展示**
卡片 Card ★、列表 List ★、表格 Table（排序、筛选、固定列）、树 Tree、折叠面板 Accordion、头像 Avatar ★、头像组 AvatarGroup、徽标 Badge ★、标签 Tag ★、工具提示 Tooltip、气泡卡片 Popover、描述列表 DescriptionList、时间线 Timeline、统计数字 Stat、轮播 Carousel、图片预览 ImageViewer、空状态 EmptyState、代码块 CodeBlock、快捷键提示 Kbd

**开发者（v0.6.1 新增）**：代码编辑器 CodeEditor（语法高亮、行号、自动缩进、诊断提示）、十六进制查看 HexView（偏移 / 字节 / ASCII 三栏、区段着色、虚拟滚动）

**反馈**
提示消息 Toast ★、横幅警告 Banner、对话框 Dialog ★、确认框 ConfirmDialog、底部抽屉 BottomSheet ★、侧边抽屉 Drawer、操作面板 ActionSheet、进度条 Progress（线形/环形）、加载指示 Spinner（只用在按钮和小区域里）、骨架屏 Skeleton ★、结果页 Result（成功/失败/404）

**布局**
容器 Container、栅格 Grid、堆叠 Stack、分割线 Divider、滚动区域 ScrollArea、可拖拽分栏 SplitPane、宽高比容器 AspectRatio、安全区 SafeArea

**移动端手势**
左滑操作 SwipeAction、下拉刷新 PullToRefresh、上拉加载 InfiniteScroll、字母索引栏 IndexBar

---

## 6. 原生控件重绘

**原则**：外观完全自己画，底层尽量沿用原生元素，保留键盘操作、读屏软件和输入法支持。

### 6.1 Web 端

| 原生控件 | 处理方式 |
|---|---|
| 滚动条 | 全部隐藏（v0.3.2 起）；仍可用滚轮、触控板、手指和键盘滚动，可滚动区域用边缘渐隐、吸附、内容露出一截来提示 |
| 下拉选择 `<select>` | 触发框用凹槽输入框样式，弹出列表用库里的菜单；手机上改成从底部抽屉里选 |
| 日期、时间输入 | 桌面上弹出日历；手机上在底部抽屉里放滚轮选择器 |
| 复选框、单选、滑块、进度条、文件选择按钮 | 换成库里的组件 |
| 数字输入框的上下小箭头、搜索框自带的 × | 去掉，换成自己的按钮 |
| 选中文字、输入光标 | 选中底色用主色 20%，光标用主色 |
| 自动填充底色 | 浏览器自动填充时出现的黄色或蓝色底，改回输入框底色 |
| 悬停提示（title 属性） | 换成库里的工具提示 |
| `alert()`、`confirm()` | 一律不用，改用库里的对话框 |

### 6.2 App 端

**Apple、Android 通用**

- 开关、分段控制、滚轮选择器、日期和时间选择器
- 警告框、底部操作面板、长按菜单
- 导航栏和底部标签栏。自己画导航栏时，返回手势要一起重新实现：iOS 的边缘右滑返回；Android 13+ 的预见式返回（Predictive Back）
- 下拉刷新的指示器
- 键盘上方的工具条（上一项 / 下一项 / 完成）

**Windows（WinUI 3）**

- 按钮、文本框、下拉框、复选框、开关等：通过重写控件模板（ControlTemplate）换外观，保留 WinUI 控件本身的键盘、UI 自动化（读屏）和输入法支持
- 焦点框：用 WinUI 自带的焦点视觉（FocusVisual），把颜色、粗细、间隙改成 5.1 的规格
- 右键菜单（ContextFlyout / MenuFlyout）、工具提示：改圆角、材质和动效
- 标题栏：扩展内容到标题栏（`ExtendsContentIntoTitleBar`），保留系统的最小化、最大化、关闭按钮
- 滚动条：隐藏（ScrollViewer 的滚动条可见性设为 Hidden），仍可滚动
- **对比度主题**：Windows 的高对比度由用户自选整套配色，应用必须改用系统色（`SystemColorWindowColor` 等），不能用自己的色值。TesseraUI 的 `HighContrast` 主题字典已把每个语义 token 映射到对应的系统色；此时叠加层、阴影、砖厚、釉光全部关闭

### 6.3 改不了、也不建议改的

系统键盘、权限申请弹窗、系统分享面板、相册和文件选择器、支付弹窗、系统通知的样式；Windows 上还有用户账户控制（UAC）弹窗、系统文件对话框、通知中心的通知样式、窗口外框。这些由操作系统控制，只需要让自己的界面和它们衔接自然。

### 6.4 中文输入法

自己画的输入框必须正确处理 composition 事件：打拼音、还没选定汉字的这段时间里，不能触发搜索、校验或字数统计，按回车也不能提交表单。否则拼音字母会被当成真正的输入内容。

- Web：库提供 `onCommittedInput()` 和 `guardEnterWhileComposing()`；Safari 在选字结束后会补发一次 keyCode 229 的回车，也要拦掉
- Apple：`UITextInput.markedTextRange` 不为空时视为正在输入
- Android：`TextFieldValue.composition` 不为空时视为正在输入
- Windows：`TextBox.TextCompositionStarted` / `TextCompositionEnded` 事件

---

## 7. 无障碍

- 对比度：正文 ≥ 4.5:1，大字和图标 ≥ 3:1（1.1 的色值已满足）
- 键盘：所有操作都能只用键盘完成，焦点顺序和视觉顺序一致，聚焦样式见 5.1
- 读屏：自己画的控件要补齐角色、名称和状态，例如开关要读出“已开启”或“已关闭”。对应接口：VoiceOver（Apple）、TalkBack（Android）、讲述人 / UI Automation（Windows）、ARIA（Web）
- 减弱动态效果：系统开启后，去掉位移、缩放和视差，统一改成 150ms 淡入淡出，骨架屏停止扫光。对应系统设置：Apple“减弱动态效果”、Android“移除动画”、Windows“动画效果”、Web `prefers-reduced-motion`
- 增强对比度：系统开启后，输入框和卡片补上 1px 描边，次要文字的对比度提高一档
- 触控：可点击区域不小于 44×44

---

## 8. 实施计划

| 阶段 | 内容 | 完成标志 |
|---|---|---|
| 一、基础 ✅ v0.1 | 原始色板、全部语义 token、字体、间距、圆角、阴影、层级、断点、动效 token；写成 JSON 源文件，再导出到四端 | 切换浅色/深色只改 token；对比度自动检查全部通过 |
| 二、首批（四端代码 ✅ v0.3） | 首批约 150 个图标 + 标 ★ 的 22 个组件 | 每个组件都达到下面的“组件完成标准” |
| 三、原生重绘 | 第 6 节列出的全部原生控件 | 主流浏览器和系统上外观一致；中文输入法测试通过 |
| 四、补全（Web ✅ v0.2） | 其余约 60 个组件 | 达到“组件完成标准” |
| 五、文档 | 文档站（每个组件的用法、参数、示例、注意事项）+ 设计工具里的组件库 | 新人只看文档就能搭出一个完整页面 |

### v0.1 实际完成情况

- **阶段一全部完成**：token 源文件、四端导出、对比度自动检查（300 项）
- **设计语言**：在方案稿基础上确立了“拼贴、釉面砖、软衬线、矿物色”四个识别要素（第 0 节），颜色、字体、圆角、阴影、动效随之重新定义
- **图标**：首批 157 个全部完成（见 4.2）
- **提前做了一部分阶段二、三（只在 Web 端）**：按钮、图标按钮、文本框、搜索框、下拉选择、复选框、单选、开关、分段控制、标签页、卡片、列表、头像、徽标、标签、骨架屏、菜单、对话框、底部抽屉、提示消息、顶部导航栏、底部标签栏，正好是方案里标 ★ 的 22 个首批组件；滚动条、选中文字、自动填充底色等原生控件重绘
- **原生三端只有参考实现**：token、主题和一个按钮组件，用来验证 token 在各平台用得顺手；尚未在 Xcode、Android Studio、Visual Studio 中编译验证
- 这 22 个 Web 组件还没有逐项达到下面的“组件完成标准”（例如截图对比测试还没做），所以阶段二不算完成

### v0.2 实际完成情况

- **阶段四（Web 端）完成**：5.2 清单里其余 62 个组件全部实现，Web 端共 84 个组件
  - 操作：ButtonGroup、SplitButton、FAB、Link
  - 输入：TextArea、PasswordField、NumberInput、OTPInput、Autocomplete、TagInput、Slider（单值 / 范围）、Rating、FileUpload
  - 选择器：DatePicker、TimePicker、DateRangePicker、WheelPicker、ColorPicker、Calendar
  - 表单：Form、FormField、FieldGroup（中文校验提示）
  - 导航：Sidebar、Breadcrumb、Pagination、Steps、ContextMenu、CommandPalette、Anchor
  - 数据展示：Table、Tree、Accordion、AvatarGroup、Tooltip、Popover、DescriptionList、Timeline、Stat、Carousel、ImageViewer、EmptyState、CodeBlock、Kbd
  - 反馈：Banner、ConfirmDialog、Drawer、ActionSheet、Progress（线形 / 环形）、Spinner、Result
  - 布局：Container、Grid、Stack、Divider、ScrollArea、SplitPane、AspectRatio、SafeArea
  - 移动端手势：SwipeAction、PullToRefresh、InfiniteScroll、IndexBar
- **原生控件重绘（6.1）补齐**：`<select>`、日期 / 时间输入在手机上改为底部抽屉；`title` 悬停提示替换为工具提示；`alert()` / `confirm()` 由 ConfirmDialog 替代
- **代码结构**：Web 端拆为核心（`core.js`）与 7 个组件模块（`modules/*.js`），样式按类别拆为 8 个文件，构建时合并
- **端到端测试**：42 项交互测试（键盘、鼠标、触屏、输入法、手机布局），全部通过
- **仍未完成**：原生三端组件（计划 v0.3）；截图对比测试；文档站（阶段五）

### v0.3 实际完成情况

- **阶段二的代码在原生三端完成**：标 ★ 的 22 个组件在 Android（Compose）、Apple（SwiftUI）、Windows（WinUI 3）上全部实现，并在持续集成中编译
  - 三端共用的基础层：拼贴形状（外角大、内角 6）、釉面砖质感（釉光 + 2px 砖厚）、按下下沉 1px、聚焦光晕、三组弹簧与“减弱动态效果”
  - 开关与分段控件三端都可拖动；分段控件可从任意一格按下拖动，开关 / 分段滑块可选毛玻璃
  - 文本框三端都区分“输入法组合中”和“已提交”，搜索、校验只在提交后触发（Android 读取 composition 区间，iOS 读取 `markedTextRange`，Windows 端用系统 TextBox 的 `TextCompositionStarted` / `TextCompositionEnded` 事件，见 Windows README）
  - 菜单、下拉、底部抽屉（Apple）与标签栏 / 标签页（Windows）沿用系统交互，只替换外观，保证读屏与键盘可用
- **图标**：157 个图标导出到 Android ImageVector、Apple Asset Catalog、Windows 路径数据
- **截图对比测试**：Android 端用 Paparazzi，浅色、深色各 6 张；Apple、Windows 端尚未建立
- **Web 表格重做**：多选与批量操作、分页、加载状态、固定列阴影、窄容器卡片布局；端到端测试增至 48 项
- **仍未完成**：原生三端其余约 60 个组件；Apple / Windows 截图测试；中文输入法在真机上的逐项测试；文档站（阶段五）

### v0.3.1 实际完成情况（圆融与流韵外观）

- **与 v0.3.0 功能对齐**：Web 端 84 个组件、原生三端首批 22 个组件全部提供圆融与流韵外观（见 0.4）；Windows 端的流韵暂时只有形状、按压与分段控制的液面张力
- **测试**：Web 端交互测试在三种外观下各跑一遍（拼贴 49 项、圆融 51 项、流韵 53 项）；Android 截图基准图 36 张（三种外观各 12 张）；Apple、Windows 在持续集成中编译
- **今后**：三种外观共用全部组件代码，新增或修改组件时同时适配三种外观、同时测试

### 组件完成标准

- [ ] sm / md / lg 三种尺寸（适用时）
- [ ] 默认、悬停、按下、聚焦、禁用等全部状态
- [ ] 浅色、深色、增强对比度三种外观
- [ ] 动效符合第 2 节，并支持减弱动态效果
- [ ] 能用键盘操作，读屏软件能正确读出
- [ ] 输入类组件通过中文输入法测试
- [ ] 有文档和示例
- [ ] 有自动化测试和截图对比测试

### 版本管理

使用语义化版本号（主版本.次版本.修订号），每次发布都附更新日志。

---

## 9. 待定事项

- [x] 目标平台：Apple、Android、Windows、Web 四端（Flutter 不做）
- [ ] 四端组件的先后顺序（建议：Web 先补齐完成标准，再 Apple、Android、Windows）
- [ ] 设计语言（第 0 节）和主色孔雀釉 #0F6B63 是否认可
- [ ] 首批图标清单（4.2）是否需要增删
