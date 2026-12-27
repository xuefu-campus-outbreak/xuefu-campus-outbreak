# v8.8.5 · 3D 浮空香烟「冒烟」事件 + 跑跳互斥（当前版 · 2026-12-27）

> 以 **v8.8.5 后操场与主席台 / 校门西南弯道 / 原生昼夜系统** 为基底，同步发布普通版、2027 元旦特别版、圣诞特别版与 APK。
> **隐藏事件「冒烟」**必须躲进东北弯道·双层卫生间一层最后一间杂物间、从里面关上门后才触发；抽烟表现改为**真正 Three.js 建模的 3D 浮空香烟**（无手、无 2D 卡通贴图）。
> 修复**跑和跳不能同时进行**：冲刺中按跳跃无效，腾空不能进入冲刺，落地自动恢复。
> 网页版已改为**单文件自包含**，不再依赖 v8.6.0 的拆分 `assets/app-*.js` 壳。

- 在线试玩（普通版 + 昼夜开关，首页）：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/
- 2027 元旦特别版（独立链接）：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/newyear.html
- 圣诞特别版（独立链接）：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/christmas.html
- 下载页：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/download.html
- APK 直链：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.8.5.apk （**5.29 MiB**，8.8.5 / 88500，普通版 + 元旦版双切换）
- Release：https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.8.5
- 更新说明：[docs/v8.8.5更新说明.md](docs/v8.8.5更新说明.md) · 历史记录：[CHANGELOG.md](CHANGELOG.md)

[![在线试玩](https://img.shields.io/badge/网页版-普通版%20%2B%20昼夜开关-2f855a?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)
[![2027 元旦版](https://img.shields.io/badge/独立网页-2027%20元旦特别版-c9272d?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/newyear.html)
[![圣诞版](https://img.shields.io/badge/独立网页-圣诞特别版-2f855a?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/christmas.html)
[![安卓 APK](https://img.shields.io/badge/Android-APK%20双版本切换-eda55b?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.8.5.apk)
[![Version](https://img.shields.io/badge/version-v8.8.5%20%E5%85%83%E6%97%A6-2f855a.svg)](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.8.5)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f855a.svg)](LICENSE)

### 本次事件实际画面

| 躲进杂物间并关门后的事件卡 | 3D 浮空香烟 + 烟雾（无手） |
|---|---|
| ![事件卡](docs/screenshots/v8.8.5-smoke-event-card.png) | ![3D 浮空香烟](docs/screenshots/v8.8.5-smoke-3d-floating.png) |

## 下载 / 进入

| 入口 | 大小 | 说明 |
|---|---:|---|
| **[安卓 APK（普通版 / 元旦版双切换）](downloads/quanwai-outbreak-v8.8.5.apk)** | **5.29 MiB**（5,551,115 B） | 离线 WebView；启动先选普通版或 2027 元旦特别版；主菜单左下「⇄ 切换版本」；无网络权限；原证书覆盖升级 |
| **[网页首页 · 普通版 + 昼夜开关](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)** | 4.30 MiB（4,508,718 B） | 独立单文件；默认白天，`N` / 主菜单 / 暂停菜单切夜；含隐藏「冒烟」与 3D 浮空香烟 |
| **[2027 元旦特别版](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/newyear.html)** | 4.60 MiB（4,820,538 B） | 独立单文件；新年装饰 / 夜景 / 烟花会 / 无限尸潮；含本次事件与 3D 香烟 |
| **[圣诞特别版](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/christmas.html)** | 4.31 MiB（4,514,323 B） | 独立单文件；圣诞主题、飘雪、圣诞帽、圣诞树/花环；含本次事件与 3D 香烟 |
| **[v8.8.5 Release](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.8.5)** | — | APK、三版 HTML、SHA256SUMS、源码 ZIP |
| **[下载页](download.html)** | — | APK 安装说明、哈希、版本切换说明、更新内容 |

> 根目录的 `学府校区·丧尸危机·实景重制版.html` / `学府校区·丧尸危机·2027元旦特别版.html` / `学府校区·丧尸危机·圣诞特别版.html` 与在线三页内容一致，方便直接下载单文件离线玩。

### APK 两个版本怎么切换
- `assets/` 内三份自包含页面：`index.html`（版本选择页）+ `normal.html`（普通版）+ `newyear.html`（2027 元旦特别版）。
- 打开 APK → 版本选择页两张卡片：**普通版** / **2027 元旦特别版**；主菜单左下角 **「⇄ 切换版本」** 返回选择页。
- 纯离线；页面导航都在 `file:///android_asset/` 完成。
- 资产生成脚本：[android/make_apk_v885_assets.cjs](android/make_apk_v885_assets.cjs)；选择页：[android/apk_chooser.html](android/apk_chooser.html)；Android 说明见 [android/README.md](android/README.md)。

## v8.8.5 本次更新

### 🚬 隐藏事件「冒烟」
- **触发**：东北弯道·双层卫生间一层最后一间杂物间（约 `x=16.52, north=92.3`）。必须**在杂物间内 + 门关闭持续 0.45 秒**才触发；门外、门内开门都不触发。门内开门时显示持续提示「🚪 已躲进杂物间 · 再往里一步，按 E 或手机「互动」关上门」。
- **事件卡**：暂停、释放指针锁；「冒烟」/「先不抽」；`Esc` 等同放弃；点空白处也放弃。点「冒烟」后恢复游戏。手机「互动」按钮可开关门。
- **3D 浮空香烟**：没有手，也没有 2D SVG/Canvas 香烟；挂在 `__game.camera` 下的 Three.js 模型（`smoke-cigarette-viewmodel`）由 **17 个网格**组成：滤嘴、滤嘴端面、烟纸、金环、压纹、纸/环暗缝、炭化带、顶点扰动的凹凸烟灰、5 粒烟灰碎屑、火光半球、热核。材质为 `MeshStandardMaterial` + 运行时 Canvas 程序化贴图，夜晚自动抬升自发光。
- **浮空 / 燃烧**：轻微上下浮动与缓慢偏转；点燃后烟纸从烟头向滤嘴逐渐缩短，金环与滤嘴不动，烟灰/火芯/加色光晕随燃烧点下移；从烟头世界坐标冒出 3D `smoke-puff` 烟雾（约 0.105s 一团，3 秒约 28–31 团）；最后 1.15 秒淡出，**22 秒自动消失**并提示。
- **重新触发**：放弃/抽完后开门或离开并超过 0.8 秒才重新武装；再关门 0.45 秒可再次触发。
- 排查接口：`window.__SMOKE_EVENT.info()` 返回 `phase / insideRoom / doorClosed / secluded / lit / age / burn / viewmodel / scene3d / is3d / meshes / puffs / overlay`；`__SMOKE_EVENT.stop()` 可提前结束。

### 🏃 跑和跳互斥
- 起跳函数增加 `!et.sprinting`：冲刺中按空格 / 触屏「跳跃」**不会跳**，冲刺继续。
- 冲刺判定增加 `&&ta`：**腾空时不能进入冲刺**；落地后若仍按住 Shift / 触屏「疾跑」且有移动输入，自动恢复冲刺。
- 桌面键鼠与手机触屏各 8/8 项通过（0 pageerror）：冲刺中跳跃无效、松开冲刺可跳、空中不能冲刺、落地恢复、正常原地跳仍可用。

### 🧩 v8.8.5 基底
- **后操场与主席台**、**校门内侧水景花坛 / 宣传栏 / 西南弯道**、原生昼夜系统（重写天空 Shader、星空/月亮、分区暖窗灯、灯带、后处理光晕）均保留。
- **2027 元旦特别版**：2027 横幅/对联/福字/灯笼、LED 10 条标语、主席台与报告厅新年文字、E1 教室装饰、僵尸新年服饰、吉祥花/财源广进 80 发、大烟花、鞭炮/摔炮/仙女棒、放置/删除菜单、设置/60 秒倒计时/无限尸潮、默认夜景与独立 `xuefu-night-newyear`。
- **圣诞特别版**：圣诞主菜单、飘雪、丝带、祝福，3D 圣诞帽/圣诞树/花环/彩灯；默认白天、可切夜。

## 文件与校验（v8.8.5）

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `downloads/quanwai-outbreak-v8.8.5.apk` | 5,551,115 | `2f48a5e1ec174909f3297ff6f1d50fbecd433847ca442932b5ceb1a7aaffe232` |
| `index.html`（在线普通版 + 昼夜，单文件） | 4,508,718 | `487403388383432080c9d84eab7ddd19a9165ae9d8d9ceaa8ca4461362a308f8` |
| `newyear.html`（在线元旦版，单文件） | 4,820,538 | `747e72511d739f69b0b51adc0473b3f4b482d263e59c255e2d8170741d719e70` |
| `christmas.html`（在线圣诞版，单文件） | 4,514,323 | `40acdce3517321227867514065379982aa2eb3807b437bfd2d634164137d578f` |
| `学府校区·丧尸危机·实景重制版.html` | 4,508,718 | 同 `index.html` |
| `学府校区·丧尸危机·2027元旦特别版.html` | 4,820,538 | 同 `newyear.html` |
| `学府校区·丧尸危机·圣诞特别版.html` | 4,514,323 | 同 `christmas.html` |

- **APK**：versionName 8.8.5 / versionCode 88500；包名 `com.xuefu.outbreak`；minSdk 24 / targetSdk 34；**无 INTERNET / 无任何权限**；APK Signature Scheme **v2 + v3**（同 v8.1.7 / v8.6.0 证书 `D6:FE:91:...:75:69`，可直接覆盖安装）；`zipalign` 检查通过。
- APK 内三个页面（与 `android/make_apk_v885_assets.cjs` staging 逐字节一致）：
  - `index.html`：6,958 B，`678f11428b3a94dc4c1dd9f36f00b53c7813614126b0cf42ad699472cab414e5`
  - `normal.html`：4,510,063 B，`162455890ab9f2f96f79f174d7eef38c157bbb4c0d0126d0d565575a4c7944be`
  - `newyear.html`：4,821,883 B，`2190560193a335156378a0bce3d6503c6f98919ff50c7548748a557a9f2eca88`
- 旧 v8.6.0 拆分 `assets/app-*.js` 保留为历史归档，新三版页面不再引用；旧 APK 仍保留在 `downloads/` 与旧 Release。
- 完整说明：[docs/v8.8.5更新说明.md](docs/v8.8.5更新说明.md)；历史：[CHANGELOG.md](CHANGELOG.md)。

## 验证摘要

- **隐藏触发 / 边角**：三版桌面流程：走廊门外不触发 → 开门 → 进杂物间（开门仅提示）→ 关门 0.45 秒弹卡 → 点「冒烟」→ 3D 浮空香烟、3 秒约 28–29 团烟 → 0 pageerror。
- **重新触发 / 自动结束**：`Esc` 放弃、开门 0.8 秒重置、再次关门弹卡、23 秒后 `phase=finished / age=22.02 / viewmodel=false`、第三次触发成功；0 pageerror。
- **手机 844×390**：触屏「互动」关门 → 弹卡 → 点「冒烟」成功；3D 模型浮在右侧，不遮挡主要交互键；0 pageerror。
- **APK 内两版**：`normal.html` / `newyear.html` 均完整跑过隐藏触发、3D 点燃/烟雾、重进与放弃；APK 选择页桌面/手机切换往返正常；0 pageerror。
- **APK 包**：apksigner v2+v3 通过；aapt2 badging 8.8.5/88500；无 `uses-permission`；zipalign 通过；包内 HTML 哈希与 staging 一致。
- **没有 Android 真机/模拟器**：以上为 Edge（Chromium）+ Playwright 桌面 / 手机视口模拟验证；安装与系统 WebView 实际效果请在 Android 7.0+ 实机复测。

## 构建 / 源码

- 当前发布的三版页面是**最终单文件成品**：普通版与圣诞版直接以 v8.8.5 新基底成品为基础；元旦版以适配新基底的 2027 元旦成品为基础。
- 三版都在起跳/冲刺锚点做 2 处字符串替换（+19 B），再注入独立冒烟 addon（+45,849 B，含 CSS/JS/说明注释）；最终 HTML 中 `smoke-event-script`、`function hu(){ta&&!et.sprinting...`、`...&&Ue&&la>.015&&ta;` 各 1 处。
- 冒烟 addon 与回归脚本：`smoke_event_addon.js`、`smoke_event_style.css`、`apply_smoke_event.cjs`、`apply_jump_sprint.cjs`、`test_smoke_basic.cjs`、`test_smoke_mobile.cjs`、`test_smoke_edge.cjs`、`test_jump_sprint.cjs`（本地构建留档，未全部放入仓库）。
- APK：Android WebView 壳源码在 [`android/`](android/)；v8.8.5 资产 staging 用 [`android/make_apk_v885_assets.cjs`](android/make_apk_v885_assets.cjs)，之后用 aapt2 → javac → jar → d8 → 7z(`-tzip`) → zipalign → apksigner 构建，详见 [android/README.md](android/README.md)。
- 校园模型 / 航拍底图按 [ASSETS-NOTICE.md](ASSETS-NOTICE.md) 随仓库公开再分发；代码 MIT。

## 操作（安全漫游）

`WASD` 移动 · `Shift` 疾跑 · `空格` 跳跃（疾跑与跳跃互斥）· `E` 互动/开关门/点燃 · `N` 昼夜 · `Q` 球 · `Z` 运动模式 · `U` 释放鼠标 · `M` 地图 · `Esc` 暂停。
元旦版烟花：`E` 点燃 · `F` 鞭炮（5 秒）· `R` 摔炮 · `G` 仙女棒 · `C` 脚边烟花 · `L` 打火机 · `O` 放置菜单 · 右键/长按删除 · `K` 全部熄灭。
详细见 [操作说明](docs/操作说明.md) 与 [v8.8.5 更新说明](docs/v8.8.5更新说明.md)。
