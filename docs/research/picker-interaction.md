# 双栏选择器交互调研

> 对象：ZiDrinkWhat 手机端 PWA 的「换一款 → 双栏选择 → 确认卡片」三段交互。
> 基准机型：iPhone 390 × 844 pt（14/15/16 系列），Safari 与「添加到主屏幕」两种形态，单手握持。
> 本文只定**呈现层**的尺寸、层级与交互，不改产品前提（「只能从词典里选」「默认值必须显式提问」，见 `docs/archive/superpowers/specs/2026-12-04-zidrinkwhat-design.md` §8.5）。
> 依据标记：`[S#]` 对应文末来源；标「经验判断」的是无官方规范支撑、由几何或工程约束推出来的结论，落地前应在真机复核。
> 调研日期：2026-12-04。技术栈前提：Vue 3 + `@ui-sdk/vue`（只提供 popup / listbox / selection 行为，视觉全部自写）。

## 0. 五问速答

| # | 问题 | 结论 | 关键数值 |
|---|---|---|---|
| 1 | 左列多宽、右列怎么滚 | 左列 88px 固定不滚动；右列 302px 独立滚动；整页三段式，只有中段滚 | 左列 88 / 项高 56 / 右列 302 |
| 2 | 卡片几行、多高 | **两行**（品种名 + 香型/别名），不要第三行产地 | 卡高 72，名 16/24/500，香 14/20/400 |
| 3 | 分组标题放哪一级 | 只在右列滚动区做**静态**组标题，只有凤凰单丛有；卡片不带花/果/蜜标签 | 组标题 12/16/500，高 32 |
| 4 | 选填项怎么不显成必填 | 选填**默认收起成一行入口**；默认值用文本展示而非下拉；只有一个实心主按钮 | 入口 44 高 / 主按钮 48 高 / 弹层上限 50dvh |
| 5 | 最容易点错的地方 | 整卡热区、滚动穿透、下滑关闭与滚动争手势、底部安全区、无按压态 | 见第 5 节 15 条 |

---

## 1. 双栏布局在 iPhone Safari 上的手感

### 1.1 结论

1. **左列固定 88px**（390pt 基准下 22.6%）。行业三家双栏点单页落在 19%～24.5%，88px 处在区间中部，既能容下 4 个四字族名，又不至于把右列压窄 [S14][S15][S16]。
2. **左列不滚动**。只有 4 项、总高 248px，任何 iPhone 都放得下，加滚动反而制造"这里还有东西"的错觉。
3. **右列是唯一的滚动容器**，宽 302px，`overflow-y: auto` + `overscroll-behavior: contain`。
4. **整页三段式**（顶栏 / 中段 / 底栏搜索），高度用 `100dvh`，不用 `100vh`。
5. **分组小标题不吸顶**。见 §3.1 的容量推算。

### 1.2 依据

**双栏是不是对的形态**：瑞幸、喜茶、霸王茶姬的点单页都是「左分类栏 + 右商品列表」，左栏独立固定、右列独立滚动 [S14][S15][S16]。星巴克是反例——手机端用单列分类钻取（分类行 → 点进分类 → 商品列表），根本没有左栏 [S17]。这说明双栏不是行业唯一解，但**钻取每层要多一次全屏跳转和一次返回**；本文的 4 个族需要同屏对比，双栏更省动作。

**左列宽度的来源**：规范里没有这个数。它由两件事夹出来——最长族名「武夷岩茶」4 字，14px 字号约 56px 宽，加左右 16px 内边距正好 88px；同时行业实测区间是 74～96px（喜茶 ≈19%，瑞幸 ≈21%，霸王茶姬 ≈24.5%）[S14][S15][S16]。**这是推导值，不是规范值。**

**左列项的触控尺寸**：每项 56px 高、88px 宽，同时满足 HIG 的 44×44pt [S1] 与 Material 的 48×48dp、相邻 ≥8dp [S7]。三家触控阈值不能混用单位：Apple 44pt、Material 48dp、WCAG AA 24 CSS px [S1][S7][S26]、WCAG AAA 44 CSS px [S29]。在 390pt 宽的 iPhone 上 1pt = 1 CSS px = 3 物理像素，CSS 里按 pt 数直接写即可。

**高度与安全区**：HIG 要求内容避开灵动岛、圆角和 Home 指示条 [S2]；`dvh` 系列从 Safari 15.4 起支持 [S5]；`vh` 等价于 `lvh`，不随地址栏伸缩，所以裸 `100vh` 会算进被浏览器栏遮住的高度 [S6]。异形屏要用 `viewport-fit=cover` 配 `env(safe-area-inset-bottom)`，矩形屏该值为 0 [S3][S4]；带 Home 指示条的机型底部实测约 34pt（经验值，以真机 `env()` 读数为准，不要写死）。

**滚动穿透**：`overscroll-behavior: contain` 能切断滚动链，Safari 16.0 起支持 [S8]。这比在 body 上加 `overflow: hidden` 可靠——后者在 iOS Safari 上拦不住手指拖拽，WebKit 有长期 bug 记录 [S23]。

**左列 4 项为什么不顶对齐**（经验判断）：4 项共 248px，顶对齐会落在 y≈48～300，正是单手拇指最难够到的上三分之一。改为在中间可用区**垂直居中**，四项落在 y≈284～532，处于握持时拇指的自然弧内。左列与右列不需要行对齐，底色差异已经足够分区。

### 1.3 落地到本项目

```
390 × 844，viewport-fit=cover
┌─────────────────────────────────┐
│ 顶栏 48（padding-top: safe-top）  │
├───────┬─────────────────────────┤
│ 左列   │ 右列 302                 │
│ 88px   │ overflow-y: auto         │
│ 项 56  │ overscroll: contain      │
│ 4 项   │ 卡片 72 / 组标题 32       │
│ 垂直居中│                          │
├───────┴─────────────────────────┤
│ 搜索框 44 + 上下 8 + safe-bottom  │
└─────────────────────────────────┘
```

| 元素 | 尺寸 | 说明 |
|---|---|---|
| 页面高度 | `100dvh`，回退 `100vh` | 三段式 flex 纵向布局，只有中段 `flex: 1; overflow-y: auto` |
| 左列 | 宽 88 / 底色取容器层级（surface-container） | 无分隔线；用底色差与右列区分，避免"线"被当成可点区（见 §5 第 3 条） |
| 左列项 | 56 高，项间 8 | 未选：透明底 + 60% 前景色；选中：白底圆角 12 + 左侧 3px 竖条 + 500 字重 |
| 右列 | `width: 302`（`flex: 1`） | `-webkit-overflow-scrolling` 已废弃，不必再写（现代 Safari 默认带惯性，经验判断） |
| 右列内容内边距 | 上 8 / 下 `16 + env(safe-area-inset-bottom)` | 底部留白要含安全区，否则最后一张卡贴住 Home Indicator |
| 底部搜索 | 输入框 44 高，`padding-bottom: max(8px, env(safe-area-inset-bottom))` | 固定在底栏，不随右列滚动 |
| 切族行为 | 右列 `scrollTop = 0`，淡入 120ms | 每族独立记录滚动位置属于加分项，不是 v1 必需（见 §5 第 11 条） |

---

## 2. 右侧品种卡片承载多少信息

### 2.1 结论

**两行，不做三行。** 卡高 72px，第一行品种名 16/24/500，第二行香型或别名 14/20/400 且降到 60% 前景色。

### 2.2 依据

**72 这个数从哪来**：Material 3 的列表项分三档——单行 56dp、双行 72dp、三行 88dp，官方 Web 实现的默认值同为 56/72px，内边距上下 12、左右 16 [S12][S13]。72 = 12 + 24 + 4 + 20 + 12，正好装下 16/24 与 14/20 两行加 4px 行间距。iOS 侧 HIG **没有规定列表行高**，UIKit 的 `rowHeight` 默认是按内容自适应 [S10]，所以这里借 Material 的档位，并明确标注它是 Android 口径的数值（在 CSS 里 1dp 按 1px 用）。

**字号层级**：主 16/24 取 M3 的 title-medium（500），次 14/20 取 body-medium（400）[S11]。之所以主标签用 500 而不是 body-large 的 400，是因为这张卡没有图、没有价格、没有加购按钮，唯一的层级杠杆就是字重；三家里瑞幸、喜茶、霸王茶姬的商品名也都是加粗的 [S14][S15][S16]。次行的 60% 前景色对应 M3 的 on-surface-variant 角色（近似值，规范未给百分比）。

**为什么第三行放不下产地**：

| 方案 | 卡高 | 凤凰单丛 16 项总高 | 代价 |
|---|---|---|---|
| 两行（推荐） | 72 | 1152 + 组标题 | 无 |
| 三行（加产地） | 88 | 1408 + 组标题 | 多 256px ≈ 多滚三分之一屏 |
| 三行但压字号 | 不成立 | — | 88dp 档位下 M3 要求元素顶部对齐，两行文字会被挤到上半部 [S13] |

更关键的是**产地在这里是冗余信息**：用户从左列「凤凰单丛」进来，族本身已经交代了产区；`region` 字段留给记录详情页和统计页（按产区族去重计数）用，不必在选择的瞬间重复一遍。三家中确实有往卡片上堆风味的（瑞幸写「销量突破3亿杯」，霸王茶姬写茶底描述），但那是**带图带价的电商卡片，3～4 段信息**，与这里纯文字的 7～16 项列表不是一类东西，不能直接类比 [S14][S16]。

### 2.3 落地到本项目

| 元素 | 字号 / 行高 | 字重 | 颜色 | 备注 |
|---|---|---|---|---|
| 品种名 | 16 / 24 | 500 | 前景色 100% | 单行，不设 `nowrap` |
| 香型或别名 | 14 / 20 | 400 | 前景色 60% | 词典里 `aroma_type` 优先，为空时退回 `aliases[0]` |
| 卡片 | 高 72（min-height） | — | 透明底 | 上下内边距 12，左右 16，两行间距 4 |
| 卡片圆角 | 12 | — | — | 取 M3 的 medium 档 [S28] |
| 按压态 | 底色 8% 前景色，`touchstart` 即出现 | — | — | 不等 click（见 §5 第 9 条） |
| 名称长度 | 现有词典最长 6 字（「清香型铁观音」） | — | — | 270px 内容宽可容 16 个 16px 字，**不需要截断**；别名放第二行而非拼接，避免撑爆 |

右列内容宽 = 302 − 16 × 2 = 270px。若将来出现超长商品名，先允许两行并临时抬高该卡到 84，不要用省略号（两个相似品种会被截成同一个前缀）。

---

## 3. 分组小标题出现在哪一级

### 3.1 结论

**只在右列滚动区做组标题，且只有凤凰单丛有；卡片上不再挂「花香/果香/蜜香」标签。组标题是静态的，不吸顶。**

### 3.2 依据

**为什么只有凤凰单丛有组标题**：四族条目数是 14 / 7 / 16 / 10，只有 16 这一族到了"需要分段"的量级。其余三族一屏半内能扫完，加组标题只是多一层噪音，还会让四族的视觉结构不一致。三家的做法也是这样——一级分类在左栏，右列内部**只有大分类才摊开二级标题**（瑞幸的「美式家族」、霸王茶姬的「活力轻果茶」）[S14][S16]。

**为什么卡片不再带香型族标签**：组标题说"类"，卡片第二行说"种"，两者是包含关系不是重复——「桂花香」必然属于花香组，再挂一个「花香」标签就是同一件事说两遍。而且四族里只有一族带标签，切换族时整列卡片会变形，得不偿失。

**为什么不吸顶**：

| 推算项 | 数值 |
|---|---|
| 可用视口高 | 844 − 48（顶栏）− 76（底栏含安全区）≈ 720 |
| 单组高（4 项 + 标题） | 4 × 72 + 32 = 320 |
| 同屏可见组数 | ≈ 2.2 组 |

一组只有 320px，远小于视口，吸顶的收益仅在"跨组滚动时仍能看见组名"，而代价是三条实打实的风险：吸顶标题会压住刚滚到顶的第一张卡（要用 `scroll-padding-top` 补）、两个组标题可能叠压、标题在容器边界反复吸附脱附造成抖动 [S9][S27]。**规范层面也给不出支持**：Material 3 没有独立的 subheader 组件规格，也没有任何 sticky 的官方表述，列表分组首选 gap、divider 只在需要更强分隔时用 [S13]。HIG 侧同样只有 grouped 列表的用法描述，没有吸顶规则 [S10]。

若将来某一族超过 20 项（单组高度 > 720），再启用吸顶，且必须同时配 `scroll-padding-top: 32px` 与固定高度的不透明标题底。

### 3.3 落地到本项目

| 项 | 规格 |
|---|---|
| 出现位置 | 只在右列滚动内容流里；左列永远是族级，不放二级 |
| 适用族 | 仅凤凰单丛（16 项，分 4 组，每组 3～5 项） |
| 标题样式 | 12 / 16 / 500，字距 0.5px，前景色 60%，取 M3 label-medium [S11] |
| 标题占位 | 上边距 16、下边距 8，总高 32；组与组之间靠这 16px 留白分隔，不加分割线 |
| 吸顶 | 关闭。`position: static`，父级不要嵌套多层带 overflow 的容器（会改变 sticky 基准，也拖慢滚动） [S9] |
| 其他三族 | 不加组标题，第一张卡直接顶到内容区上边距 8 |
| 语义 | 组标题在 DOM 里用 `role="presentation"` 或列表分组容器，**不进焦点序列、不绑 click**，避免被误认为可点（§5 第 3 条） |

---

## 4. 确认卡片：选填项怎么呈现才不像必填

### 4.1 结论

1. **默认值不做成控件**：香型、焙火显示为一行文本（「兰花香 · 中轻焙」），右侧一个轻量「改」入口，而不是两个下拉框。
2. **选填项默认收起**成一行入口：「＋ 山场、风味（选填）」，点击才展开。
3. **视觉权重分三级**：主按钮 100% → 默认值文本 60% → 选填入口 40%（无边框、无底色、纯文字按钮）。
4. **只有一个实心按钮**「记下」；不设「取消」按钮，关闭靠右上角 × 与点遮罩。
5. 弹层高度按内容自适应，**上限 50dvh**，顶部圆角 28，**不装拖拽手柄**。

### 4.2 依据

**必填/选填的规范表述**：Material 3 的规则是——必填字段在标签旁加 `*`，并用 supporting text 或表单开头一句总说明解释星号；**M3 并没有规定给选填字段加 "Optional" 标签** [S18]。也就是说"到处写（选填）"不是标准做法，反而会让整张卡片看起来像一张待填的表单。本项目更特殊：真正必填的只有"选一个品种"这一步，香型和焙火是**词典给的默认值**，山场和风味才是附加信息——所以正确做法不是标注，而是**把待办事项的数量降到零**：卡片打开时没有任何空框，只有一行可以点开的「＋」。

**为什么默认值不用下拉**：一旦把已定值做成 select，视觉上就变成"这里需要你确认一下"，四次确认会把一次点击的记录变成五次。三家的做法可作旁证——瑞幸、霸王茶姬都是预选好推荐规格并挂「推荐」角标，用户不碰也能直接下单 [S14][S16]；喜茶更进一步，推荐项标「(推荐)」、反向项标「(不推荐)」，并给一行说明「喜茶推荐…最适合此款饮品」，把"默认"讲清楚而不是要求逐项确认 [S15]。本项目的前提是"显式提问、不静默预填"，这条已经在主屏兑现了（「还是这款？」），进到确认卡片时默认值应当退为**可改的陈述**，而不是**待确认的控件**。

**为什么弹层不装手柄、不绑下滑关闭**：M3 的模态底部弹层初始上限是屏高 50%，内容超过 50% 再上拉全屏内部滚动；手柄是可选的，且它本身要占 48dp 的可访问热区 [S19][S20]。这张卡片只占约 220px（不到半屏），装了手柄等于承诺"可以拖"，而实际拖不动。更麻烦的是**下滑关闭会和卡片内部滚动抢同一个纵向手势**：想滚列表却把卡片关了，或想关卡片却只滚了内容 [S20]。HIG 对 sheet 的要求是"范围有限、与上下文相关"、支持下滑关闭、Cancel 左上 Done 右上 [S21]——我们保留它的精神（轻量、相关、有明确出口），但出口用 × 和点遮罩，不用手势。

**为什么没有「取消」按钮**：主按钮旁并列一个「取消」，会把"记下"变成一道二选一的题，也暗示这次打开是一次正式提交。M3 的模态弹层明确提供了"点 scrim 关闭"作为默认出口 [S20]，够用了。

### 4.3 落地到本项目

```
┌ 弹层（自适应高，上限 50dvh，顶角 28）──────┐
│ 凤凰单丛 · 桂花香            20/28/600  [×]│
│ 兰花香 · 中轻焙            14/20/400 60%  改│
│ ＋ 山场、风味                    14/20/400 40%│
│ ──────────────────────────────────────  │
│            [   记 下   ]  48 高 实心主按钮   │
└────────────────────────────────────────┘
```

| 元素 | 规格 | 理由 |
|---|---|---|
| 弹层高度 | 内容自适应（约 220px），`max-height: 50dvh` | 超过 50dvh 才有必要内部滚动，这也与 M3 模态弹层的初始上限一致 [S19] |
| 顶部圆角 | 28 | M3 bottom sheet 顶部圆角 28dp，底部两角贴屏 [S19][S28] |
| 遮罩 | 前景色 40%，点遮罩关闭 | M3 未给固定不透明度，40% 是**经验判断** |
| 关闭按钮 | 右上 × ，热区 44×44 | HIG 将 Done/关闭放在右上 [S21]；44pt 为 HIG 下限 [S1] |
| 标题 | 20 / 28 / 600，单行 | 比列表卡大一级，宣告"这一屏是别的东西" |
| 默认值行 | 14 / 20 / 400，60% 前景色；行尾「改」为文字按钮，热区 44×44 | 「改」是慢路径，不配底色、不做成描边按钮 |
| 选填入口 | 高 44，14 / 20 / 400，40% 前景色，文案 `＋ 山场、风味` | 比默认值行更弱一档；"选填"两字只在这里出现一次 |
| 展开后·山场 | ui-sdk `Select`（listbox 行为），触发器高 44，当前值用 100% 前景色 + 「未选」用 40% | 不用原生 `<select>`：iOS 会拉起约 260pt 的系统滚轮，把卡片顶出视口（经验判断） |
| 展开后·风味 | chip 视觉高 36，行距 52，热区 44，水平间距 8 | 36 + 16 = 52 行距，热区 44 之间留 8 净间隔，同时满足 M3 的 ≥8dp 间隔 [S7] |
| chip 选中态 | 填充主色 + 勾号 + 字重 500；未选为 1px 描边 + 60% 前景色 | 双重编码，不只靠颜色 [S32] |
| 主按钮 | 高 48，通栏（左右 16），实心主色，位于 `safe-area-inset-bottom` 之上 | 48 高于 44 下限，单手拇指最稳的落点 [S1] |
| 临界情况 | 展开后内容超过 50dvh 时，中部区域滚动，按钮**始终吸底不滚动** | 按钮随内容滚走是这类卡片最常见的失败（§5 第 6 条） |

---

## 5. 反面案例：手机上最容易让人反复点错的地方

每条按「出错时用户会做什么」写，规避做法可直接落到 CSS 或交互逻辑。

| # | 场景 | 出错时用户会怎样 | 规避做法 | 依据 |
|---|---|---|---|---|
| 1 | 相邻卡片贴太近 | 拇指落在两卡交界，选到隔壁品种 | 卡片本身就是热区（72 高，远超 44/48 下限），卡间**不留可点空白**，视觉间距靠内边距而非 margin | [S1][S7] |
| 2 | 只有文字可点 | 点卡片留白没反应，以为列表坏了，反复点 | 整张卡作为一个容器绑事件，用 `padding` 外扩而不是撑大文字；事件不挂在内部 span 上 | [S1] |
| 3 | 分隔线和组标题像可点 | 点在不可点的标题/线上无反馈，误判功能失效 | 可点项用底色 + 按压态拉开层级；组标题与分隔线不绑事件、不进焦点序列 | 经验判断 [S13] |
| 4 | 弹层打开背景还在滚 | 关掉卡片后主屏位置被滚走，找不到刚才那一屏 | 打开时 `body` 置 `position: fixed` 并记录 `scrollY`（关闭后恢复）；弹层容器 `overscroll-behavior: contain`；遮罩用 `passive: false` 的 touchmove 兜底 | [S23][S8] |
| 5 | 弹层滚到底继续拖 | 内容滚完把背后页面一起拖走 | 只在弹层自身滚动容器上设 `overscroll-behavior: contain`，不要只给 body 加 `overflow: hidden`（iOS 拦不住） | [S8][S23] |
| 6 | 下滑关闭与列表滚动抢手势 | 想滚列表却把卡片关了，或想关却只滚了内容 | 不绑定下滑关闭；只留 × 与点遮罩两个出口；按钮吸底不参与滚动 | [S20] |
| 7 | 底部按钮压到 Home Indicator | 拇指按主按钮时被系统手势抢走 | `viewport-fit=cover` + `padding-bottom: env(safe-area-inset-bottom)`，交互元素全部落在安全区内 | [S3][S4] |
| 8 | 底栏随地址栏伸缩跳动 | 滚动时按钮上下漂移，点空 | 高度用 `100dvh`，不用 `vh` 算 `top/bottom` | [S5][S6] |
| 9 | 点了没反馈 | 以为没点上，连点两三次，造成重复记录 | 按压态在 `touchstart`/`:active` 出现；关掉 `-webkit-tap-highlight-color` 后必须自绘按压态 | [S22][S32] |
| 10 | 选中态太弱 | 不确定选没选上，来回切换 | 底色 + 3px 竖条 + 字重三重编码；左列与卡片选中态用同一套语言 | [S32] |
| 11 | 切族后右列跳回顶部 | 丢失刚才浏览到的品种，重新翻找 | v1 切族即回顶，但右列首屏给 120ms 淡入作为"已切换"的反馈；不要"位置不变又没有提示"，那最像点击失灵 | 经验判断 |
| 12 | 名称被省略号吃掉 | 「水仙」和「老丛水仙」显示成同一个前缀，不敢选 | 270px 内容宽可容 16 字，现有最长 6 字，**不设 `nowrap` + ellipsis**；别名放第二行 | [S30] |
| 13 | 连点触发双击缩放 | 页面突然放大，要再点一次复位 | 可点容器统一 `touch-action: manipulation`；不要只靠 `user-scalable=no` | [S24] |
| 14 | 长按弹系统菜单 | 选择条遮住列表，得先取消才能继续 | 展示型卡片 `user-select: none` + `-webkit-touch-callout: none` | [S31] |
| 15 | 键盘把弹层顶出视口 | 展开山场时键盘弹起，确认按钮看不见也点不到 | 山场改用 ui-sdk `Select` 弹出 listbox，不拉键盘；万一日后加输入框，监听 `visualViewport.resize` 重算位置，键盘收起时同步复位 | [S25] |

**优先级**：单手场景下最该先解决的是 1、4、6、7、9——误触、背景滚走、卡片被误关、按钮被系统手势抢走、点完没反应，这五条任何一条都会让人当场把一次记录做废。11、12、13、14 属于"烦但不致命"，可以在真机联调时再收。

---

## 6. 还需要真机验证的三件事

1. **左列垂直居中的实际手感**：248px 落在 y≈284～532 是几何推算，实际握姿下（尤其小屏 iPhone SE 的 667 高）要复核是否反而太靠下。
2. **吸顶的替代方案**：若凤凰单丛的 16 项在真机上仍嫌长，先试「组标题 + 组间 16px 留白」是否够用，再考虑吸顶；不要一上来就吸顶。
3. **弹层展开后的高度**：chips 换行后卡片可能逼近 50dvh，需实测按钮吸底时是否与 Home Indicator 挤在一起。

## 7. 来源

| 编号 | 内容 | 链接 |
|---|---|---|
| S1 | Apple HIG Accessibility（44×44pt、28×28pt 下限） | https://developer.apple.com/design/human-interface-guidelines/accessibility/ |
| S2 | Apple HIG Layout（safe area 与布局边距） | https://developer.apple.com/design/human-interface-guidelines/layout |
| S3 | WebKit：Designing Websites for iPhone X（safe-area / viewport-fit） | https://webkit.org/blog/7929/designing-websites-for-iphone-x/ |
| S4 | MDN `env()` | https://developer.mozilla.org/en-US/docs/Web/CSS/env |
| S5 | Safari 15.4 Release Notes（svh/lvh/dvh） | https://developer.apple.com/documentation/safari-release-notes/safari-15_4-release-notes.md |
| S6 | MDN `<length>`（vh ≡ lvh） | https://developer.mozilla.org/en-US/docs/Web/CSS/length |
| S7 | Material 3 · Designing/Structure（48dp、相邻 ≥8dp） | https://m3.material.io/foundations/designing/structure |
| S8 | MDN `overscroll-behavior` ／ Safari 16 Release Notes | https://developer.mozilla.org/en-US/docs/Web/CSS/overscroll-behavior |
| S9 | MDN `position`（sticky 与滚动祖先） | https://developer.mozilla.org/en-US/docs/Web/CSS/position |
| S10 | Apple HIG Lists and tables（无固定行高） | https://developer.apple.com/design/human-interface-guidelines/lists-and-tables |
| S11 | M3 type scale token（material-web v0.192） | https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/v0_192/_md-sys-typescale.scss |
| S12 | material-web 列表项实现（56/72px、12/16 内边距） | https://cdn.jsdelivr.net/npm/@material/web/list/internal/listitem/list-item-styles.js.map |
| S13 | Material 3 Lists（56/72/88dp、分组用 gap） | https://m3.material.io/components/lists |
| S14 | 掘金：从瑞幸小程序拆出的 LKCN UI 组件库（二手） | https://juejin.cn/post/7628784778842898484 |
| S15 | 人人都是产品经理：喜茶私域拆解（二手） | https://www.woshipm.com/operate/5163003.html |
| S16 | 36 氪：霸王茶姬营养分级与菜单截图（二手） | https://m.36kr.com/p/2755223396449031 |
| S17 | Mobbin：Starbucks iOS 菜单（单列钻取，反例） | https://mobbin.com/explore/screens/cc7374e8-2cc3-4929-b8b3-72c7812ac752 |
| S18 | M3 Text fields guidelines（必填 `*`，选填不加标签） | https://m3.material.io/components/text-fields/guidelines |
| S19 | M3 Bottom sheets（28dp 圆角、50% 初始高度、640dp 限宽） | https://m3.material.io/components/bottom-sheets |
| S20 | M3 Bottom sheets guidelines（scrim、下拉关闭、手柄热区） | https://m3.material.io/components/bottom-sheets/guidelines |
| S21 | Apple HIG Sheets（适用边界、下滑关闭、Cancel/Done 位置） | https://developer.apple.com/design/human-interface-guidelines/sheets |
| S22 | Apple HIG Buttons（避免间距 <60pt、按压态） | https://developer.apple.com/design/human-interface-guidelines/buttons |
| S23 | WebKit Bugzilla 240859 / 153852（body overflow:hidden 拦不住滚动） | https://bugs.webkit.org/show_bug.cgi?id=240859 |
| S24 | MDN `touch-action` | https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action |
| S25 | MDN VisualViewport | https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport |
| S26 | WCAG 2.2 · 2.5.8 Target Size (Minimum) | https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html |
| S27 | MDN `scroll-margin-top` / `scroll-padding-top` | https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-margin-top |
| S28 | M3 shape token（4/8/12/16/28） | https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/v0_192/_md-sys-shape.scss |
| S29 | WCAG 2.2 · 2.5.5 Target Size (Enhanced, 44×44 CSS px) | https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html |
| S30 | MDN `text-overflow` | https://developer.mozilla.org/en-US/docs/Web/CSS/text-overflow |
| S31 | MDN `-webkit-touch-callout` | https://developer.mozilla.org/en-US/docs/Web/CSS/-webkit-touch-callout |
| S32 | Material M2 States（selected 状态表达） | https://m2.material.io/design/interaction/states.html |
