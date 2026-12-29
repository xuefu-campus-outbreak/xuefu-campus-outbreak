# 六十七危机 · v8.8.9（当前版 · 2026-12-30）

> **免责声明：仅供娱乐，禁止恶意传播，非现实建筑。**
>
> 本作品为虚构互动内容；游戏中的校园、建筑、校名、人物与事件均为虚构或艺术化呈现，不对应任何现实学校、建筑、人物或事件。

> **版本号保持 v8.8.9 / 88900，不新建版本号。** 本次是在 GitHub 原有 v8.8.9 构建上进行的同版本更新。
> 普通版与 2027 元旦版的标题、校名文本与免责声明已更新；**隐藏「冒烟」事件、3D 浮空香烟、战斗模式、设置同步、元旦装饰与烟花会等功能全部保留**。
> APK 已同版本重打包，仍为 **v8.8.9 / 88900**（普通版 + 2027 元旦版双切换）。
> 圣诞版页面已从 GitHub 删除，不再提供入口。
> 页面与 APK 保留不可见作者标识 `linjialiang`（多处代码层，不影响界面与玩法）。

- 在线试玩（普通版，首页）：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/
- 2027 元旦特别版（独立链接）：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/newyear.html
- 下载页：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/download.html
- APK 直链：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.8.9.apk （**5.39 MiB**，v8.8.9 / 88900）
- Release：https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.8.9
- 更新说明：[docs/v8.8.9更新说明.md](docs/v8.8.9更新说明.md) · 历史记录：[CHANGELOG.md](CHANGELOG.md)

[![在线试玩](https://img.shields.io/badge/网页版-普通版%20%2B%20设置同步-2f855a?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)
[![2027 元旦版](https://img.shields.io/badge/独立网页-2027%20元旦特别版-c9272d?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/newyear.html)
[![安卓 APK](https://img.shields.io/badge/Android-APK%20双版本切换-eda55b?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.8.9.apk)
[![Version](https://img.shields.io/badge/version-v8.8.9-2f855a.svg)](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.8.9)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f855a.svg)](LICENSE)

### v8.8.9 当前画面

| 普通版主菜单：六十七危机 | 2027 元旦特别版主菜单 |
|---|---|
| ![普通版主菜单](docs/screenshots/v889-rebrand-menu.png) | ![2027 元旦特别版主菜单](docs/screenshots/v889-rebrand-newyear.png) |

| 校门校名景墙：纽约六十七学校 | 设置面板：免责声明与全部原有设置 |
|---|---|
| ![校门校名景墙](docs/screenshots/v889-rebrand-wall.png) | ![设置面板](docs/screenshots/v889-rebrand-settings.png) |

| 保留的隐藏「冒烟」3D 浮空香烟 | 游戏内 HUD 同步更新品牌 |
|---|---|
| ![3D 浮空香烟](docs/screenshots/v889-rebrand-smoke.png) | 内景 HUD 显示“六七路 / 六七学校 · 六十七危机”；战斗模式与隐藏事件均保留。 |

## 下载 / 进入

| 入口 | 大小 | 说明 |
|---|---:|---|
| **[安卓 APK（普通版 / 元旦版双切换）](downloads/quanwai-outbreak-v8.8.9.apk)** | **5.39 MiB**（5,653,515 B） | 离线 WebView；启动先选普通版或 2027 元旦版；主菜单左下「⇄ 切换版本」；无网络权限；同证书覆盖升级；应用名“六十七危机” |
| **[网页首页 · 普通版 + 昼夜 + 设置](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)** | 4.39 MiB（4,601,085 B） | 单文件自包含；默认白天，`N` / 主菜单 / 暂停菜单切夜；灵敏度 / FOV / 视野加载 / 触屏键位大小 / 尸潮上限 / 无限模式 / 60 秒等待均保留 |
| **[2027 元旦特别版](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/newyear.html)** | 4.68 MiB（4,908,419 B） | 单文件自包含；新年装饰 / 夜景 / 烟花会 / 无限尸潮 / 设置全部保留；含 3D 浮空香烟与跑跳互斥 |
| **[v8.8.9 Release](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.8.9)** | — | APK、普通版 / 元旦版 HTML、SHA256SUMS、源码 ZIP |
| **[下载页](download.html)** | — | APK 安装说明、哈希、版本切换说明、更新内容 |

> 根目录的 `六十七危机·实景重制版.html` / `六十七危机·2027元旦特别版.html` 分别是 v8.8.9 普通版 / 元旦版的单文件离线副本。
> 圣诞版页面与下载入口已按要求删除。

### APK 两个版本怎么切换
- `assets/` 内三份自包含页面：`index.html`（版本选择页）+ `normal.html`（普通版）+ `newyear.html`（2027 元旦版）。
- 打开 APK → 版本选择页两张卡片：**普通版** / **2027 元旦特别版**；主菜单左下角 **「⇄ 切换版本」** 返回选择页。
- 纯离线；页面导航都在 `file:///android_asset/` 完成；APK 仅含普通版与 2027 元旦版。
- 资产生成脚本：[android/make_apk_v889_assets.cjs](android/make_apk_v889_assets.cjs)；选择页：[android/apk_chooser.html](android/apk_chooser.html)；Android 说明见 [android/README.md](android/README.md)。

## 2026-12-30 同版本更新（v8.8.9）

版本号、APK versionCode 88900、功能与玩法均保持 v8.8.9；本轮只改品牌文案、3D 校牌/牌匾、免责声明与 GitHub 页面，并删除圣诞版：

1. **标题与菜单**：浏览器标题改为 **六十七危机**（元旦版为“六十七危机 · 2027 元旦特别版 v8.8.9”），主菜单 H1 改为 **六十七危机**；主菜单的第二个模式仍保留并显示为“六十七危机”。
2. **校名与图标**：校门口 3D 校名景墙改为 **纽约六十七学校 / New York 67 School**（隐藏旧 GLB 中英文字模，在原墙面叠加文字层）；主菜单、舞台布、主席台红幕、校运会横幅、运动会场牌、治安室牌、西侧立面校徽、日新楼圆形校徽等校名统一为 **纽约六十七学校** 或 **六七学校**；下载页图标与 APK 启动图标同步改为“六十七危机 / LIUQI OUTBREAK”。
3. **路名与地点**：主菜单 HUD 的旧路名改为 **六七路**；原带旧校名的地点、店招与武器名统一改为“六七…”（场景内部匹配 ID 保持不动）。
4. **运动会场牌**：牌匾文字改为 **纽约六十七学校**，与上方的“校园运动会”及“运动会场”牌面保持一致。
5. **主菜单提示**：新增并显示 **仅供娱乐，禁止恶意传播，非现实建筑。**
6. **设置免责声明**：设置面板顶部新增“免责声明”卡片，内容为：本作品为虚构互动内容，仅供娱乐，禁止恶意传播。游戏中的校园、建筑、校名、人物与事件均为虚构或艺术化呈现，不对应任何现实学校、建筑、人物或事件，非现实建筑。
7. **其他功能不变**：隐藏「冒烟」事件与 3D 浮空香烟、战斗模式、尸潮上限 / 无限模式 / 60 秒等待等全部原有设置、跑跳互斥、元旦装饰与烟花会均未被删除或停用；测试通过。
8. **GitHub 清理**：删除圣诞版页面及其中文离线副本，移除下载页 / 导航 / README 中的圣诞版入口；v8.8.5 Release 中的圣诞版专属附件也一并移除。旧标题的普通版 / 元旦版离线副本已更名为新标题文件名。

## 保留的 v8.8.9 功能

### 设置同步
普通版（网页与 APK 的 `normal.html`）继续拥有与元旦版相同的全部设置：

| 设置 | 范围 / 默认 | 实际效果 |
|---|---|---|
| 灵敏度 | 40%–250% / 100% | 鼠标与触屏环顾速度按倍数变化 |
| 视野角度 FOV | 55°–100° / 60°（触屏 69°） | 即时改变相机 FOV；开镜按比例拉近 |
| 视野加载范围 | 60%–160% / 100% | 改变近景细节 culling 距离 |
| 触屏键位大小 | 75%–135% / 100% | 放大摇杆与触屏按钮命中框 |
| 尸潮上限 | 26–200 / 26 | 无限模式第 6 波起每波 +5 直到上限 |
| 无限模式 | 关 / 开 | 开始即无限；第 5 波后不结束而直接进入第 6 波（60 秒等待） |
| 60 秒等待 / 跳过 | 默认 60 秒 | HUD 显示「下一波尸潮 01:00」；`G` 或「跳过等待」立即开波 |
| 五波通关提示 | 默认开启 | 普通模式清完第 5 波弹出提示，可继续无限或结束进入安全漫游 |
| 持久化 / 重置 | localStorage | 设置存 `xuefu-extra-settings-v1`，刷新保留，可一键恢复默认 |

### 隐藏「冒烟」与跑跳互斥
- 触发：进入东北弯道·双层卫生间一层最后一间杂物间，**从里面把门关上 0.45 秒**；门外 / 门内开门不触发，门内开门时显示持续提示。
- 3D 浮空香烟：挂在相机下的 Three.js 模型，17 个网格（无手、无 2D 卡通香烟）；烟纸缩短、烟灰/火芯下移、烟雾上浮，22 秒自动消失。
- 跑跳互斥：冲刺中按跳跃无效，腾空不能进入冲刺，落地自动恢复。
- 本轮复测冒烟结果：普通版 `PUFFS 29, CLICK ok, ERR 0 []`；元旦版 `PUFFS 27, CLICK ok, ERR 0 []`；APK 内普通版 `PUFFS 29`、元旦版 `PUFFS 28`，全部通过。

## 文件与校验（v8.8.9）

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `downloads/quanwai-outbreak-v8.8.9.apk` | 5,653,515 | `03b5da8e7bae1d14af5299d57e968d607474f1d8fdc733d80678f969807fac82` |
| `index.html`（在线普通版，单文件） | 4,601,085 | `973683182099e2a820c48a961dcafe4e850e817b2e561a81321f5e28ee303aaa` |
| `newyear.html`（在线元旦版，单文件） | 4,908,419 | `5f7fc2654c4b65086d7d1e897feae4722c0616ab55985de8df08a944d14553fd` |
| `六十七危机·实景重制版.html` | 4,601,085 | 同 `index.html` |
| `六十七危机·2027元旦特别版.html` | 4,908,419 | 同 `newyear.html` |

- **APK**：versionName 8.8.9 / versionCode 88900；应用名 `六十七危机`；包名 `com.xuefu.outbreak`；minSdk 24 / targetSdk 34；**无 INTERNET / 无任何权限**；APK Signature Scheme **v2 + v3**（同原证书，可直接覆盖安装）；`zipalign -c -p 4` 通过。
- APK 内三个页面（与 staging 逐字节一致）：
  - `index.html`：9,576 B，`d7f0c801874b29a836b53449f4ff3dd5ca0cd7e98fc2ab4c4254333cacb8b917`
  - `normal.html`：4,602,430 B，`862365a49a47f6670e0b9d132d8980c5e2b814a243771062e111344d80dda1da`
  - `newyear.html`：4,909,764 B，`656f7d917b7be4481a8bf41af61ba90711f3ecd2bb5210305a82504eeccb1b3f`
- 校验文件：[downloads/SHA256SUMS_v8.8.9.txt](downloads/SHA256SUMS_v8.8.9.txt)。
- 旧 v8.8.5 / v8.6.0 / v8.1.7 APK 保留在 downloads/ 作为历史归档；圣诞版网页与专属附件已删除，不再提供下载。

## 验证摘要（2026-12-30）

- **页面与免责声明**：普通版 / 元旦版页面标题、主菜单 H1、新增主菜单提示、设置免责声明均验证可见；0 pageerror。
- **校牌与场景**：校名墙旧中英文字模隐藏，新文字层显示正常；操场 / 其他牌面文案在源码中替换完成。
- **普通版设置 18/18 PASS**：设置面板、输入/存储、FOV 90°、灵敏度 2×、视野加载、尸潮上限、无限模式、60s 倒计时、G 跳过、刷新保留、重置默认、通关提示/继续无限、手机触屏全部通过；0 pageerror。
- **元旦版回归**：默认夜晚、设置与暂停入口、五波通关提示、继续无限模式（第 6 波总数 31）、0 pageerror。
- **跑跳互斥**：普通版 / 元旦版桌面各 8/8 PASS，冲刺中跳跃被阻止、腾空不能进入冲刺、落地恢复；0 pageerror。
- **冒烟事件**：普通版 / 元旦版与 APK 内两版全部通过（见上）；3D 模型 17 个网格，无手无 2D 香烟贴图。
- **APK**：apksigner v2+v3；aapt2 badging `8.8.9 / 88900`；label `六十七危机`；无 `uses-permission`；zipalign 通过；选择页桌面/手机往返与「⇄ 切换版本」通过；0 pageerror。
- **没有 Android 真机 / 模拟器**：验证为 Edge（Chromium）+ Playwright 桌面 / 手机视口模拟与 APK 解包检查；实际安装与系统 WebView 请在 Android 7.0+ 真机复测。

## 构建 / 源码

- 本次在 GitHub 原有 v8.8.9 页面（普通版 / 元旦版）上追加 `gh889-rebrand-style`、`gh889-rebrand-script`，仅做文本、校牌与免责声明更新；未改动 `smoke-event-script`、战斗逻辑、设置 addon 或元旦 addon。
- 3D 校名墙由运行时脚本按原墙面位置与朝向叠加透明文字层，原旧字模仅隐藏；场景内部匹配 ID 保持原样。
- 详细历史技术说明见 [docs/v8.8.9更新说明.md](docs/v8.8.9更新说明.md)（旧章节保留当时标题与校名，供追溯）与 [CHANGELOG.md](CHANGELOG.md)。
- 校园模型 / 航拍底图按 [ASSETS-NOTICE.md](ASSETS-NOTICE.md) 随仓库公开再分发；代码 MIT。

## 操作（安全漫游）

`WASD` 移动 · `Shift` 疾跑 · `空格` 跳跃（疾跑与跳跃互斥）· `E` 互动/开关门/点燃 · `G` 跳过尸潮等待 · `N` 昼夜 · `Q` 球 · `Z` 运动模式 · `U` 释放鼠标 · `M` 地图 · `Esc` 暂停。  
普通版 / 元旦版主菜单右上都有「⚙ 设置」，可调灵敏度、FOV、视野加载、触屏键位、尸潮上限与无限模式；设置面板可上下滚动。

详细见 [操作说明](docs/操作说明.md) 与 [v8.8.9 更新说明](docs/v8.8.9更新说明.md)。
