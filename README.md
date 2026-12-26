# v8.1.7 · 双桥与卫生间重制版（当前版 · 2026-12-26）

> **v8.1.7 更新**：北庭东侧 **双层卫生间重制**（洗手区/男女卫生间/可开合隔间门/盥洗镜/烘手机/洗手七步法）、**北庭西桥 + 三层横桥 + 东侧露台**；德文广场北侧平台继续细化（红褐嵌板/浅色柱/石基/银色横杆球头/开槽台阶/西侧台地）；保留 v8.1.2 全部功能。
>
> - 网页版：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/
> - 圣诞特别版：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/christmas.html
> - APK：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.1.7.apk （2.33 MB，8.1.7 / 81007）
> - Release：https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.1.7
> - 离线成品 SHA-256：7C172F802B4010BD7B4C153A7B45E0A4DBBB614FACF20CF2AEA16968F285CD2E；APK SHA-256：4B0EC5EA7932BC389D04B27FE3C9521EAE71AAD3B7E90B7B09F78C224882AC9F
> - 更新说明：[docs/v8.1.7更新说明.md](docs/v8.1.7更新说明.md)

---

# v8.1.3 · 德文广场主席台重做 + 手机加载优化

> **2026-12-26 更新。** 依据 6 段校园实拍视频与 3 张照片完成校园实景修正，并重做德文广场北侧主席台前沿，同时把手机首屏从 10.18 MB 降到约 **2.37 MB / 3.3 秒**，画质一点不压缩；新增触屏键位自定义、画质设置、音量/静音与独立的 **🎄 圣诞特别版**。
>
> **v8.1.1 追加**：后操场西北侧补上 **10 级实体楼梯**（5m 宽、2m 高，白踏步 + 红砖矮墙 + 钢柱），与 2m 抬高地形无缝对齐；圣诞特别版为 **所有丧尸戴上圣诞帽**，并给校园建筑加 **7 个花环、3 棵圣诞树、197 颗彩灯**（主版本不加载）。
>
> **v8.1.2 追加**：**主版本主菜单也下雪了**——标题页轻量 Canvas 飘雪（不挡按钮、不降画质，进入游戏即停绘）；圣诞版继续用全屏雪，不重复叠加。**后操场台面补实体挡土墙**（红砖 + 白压顶 + 石基，封住 2m 高差四周边界与东侧连接口）+ **整圈红跑道同色台面填实层**（补满墙内缘到跑道之间约 1.5m 环带与内部空腔）；楼梯/挡土墙顶统一 **2.079m** 与环形跑道齐平，填实层 2.077m；678 点全周射线扫描 0 孔洞，不再悬空/露底或对接不齐。旧浮空“品学力行”金字已隐藏，按实景照片重建 **毛主席题词石墙**（“发展体育运动 增强人民体质 毛泽东”，深红石面 + 浅石框/柱 + 压顶），并为后操场边界加 **铁艺围栏**（88 立柱 / 948 竖杆 / 上下横杆；楼梯口、东侧通道、题词墙处留口）。
>
> - 网页版：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/ （或 [christmas.html](christmas.html) 圣诞特别版）
> - APK：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.1.7.apk （2.33 MB，versionName 8.1.2 / versionCode 81007）
> - Release：https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.1.7
> - **场景修正**：德文广场平抬高主席台 + 报告厅门廊 / 旗杆移到草坪南侧；北庭 N3 连续教室（仅两侧楼梯）；21345 绿玻璃雨棚、身边榜样照片墙、灰圆柱柱廊；入校日新楼、红砖白条塔、教师风采墙、白色门框；后操场整体抬高 2m（6 副外场篮筐 / 球随高）并改灰格栅场馆 + 红底标语；回字楼内院红褐竖肋立面。
> - **手机设置**：设置面板含画质（默认原画质·无损 / 流畅模式·省电）、主音量 0–100 + 静音、触屏键位自定义（8 键可拖动，按屏幕比例持久化，可恢复默认）；默认布局已修复“指南”与“投篮”按钮重叠。
> - **教室**：179 间（原 167 间正西讲台 + 5 间沿街斜课堂 + 北庭连续化后增加的 7 间），全部由同一套模板生成；原 172 间口径不再适用。
> - **未压缩画质**：仍为原始 39,842,888 B 校园 GLB、完整阴影/环境反射/抗锯齿、手机默认 1.25× 像素比；在线拆分/打包是逐位可逆无损，不量化、不换低清贴图。仅手动选择“流畅模式”才降渲染开销。
> - **完整测试**：28 项（26 项核心套件 + 圣诞特别版）见 28 项测试记录见 docs/测试报告.md。本轮在无 Android 真机环境重签 APK，已做 aapt/apksigner/zipalign/包内 HTML 哈希校验。

---

# 泉外丧尸危机 · 学府校区实景重制版

> 福建泉州外国语学校 · 学府校区，五波感染潮已经漫进学府。  
> 守住球场，还是先在校园里走一圈？

[![在线试玩](https://img.shields.io/badge/网页版-在线试玩-2f855a?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)
[![安卓 APK](https://img.shields.io/badge/Android-APK%20直链-eda55b?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.1.7.apk)
[![Version](https://img.shields.io/badge/version-v8.1.2%20原画质-2f855a.svg)](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.1.7)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f855a.svg)](LICENSE)

**▶ [立即网页试玩](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)** · **⬇ [安卓 APK 直接下载](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.1.7.apk)** · **[APK 下载页](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/download.html)** · **[v8.1.2 Release](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.1.7)**

| 下载 / 进入 | 大小 | 说明 |
|---|---:|---|
| **[安卓 APK 直链（原画质）](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.1.7.apk)** | **2.33 MB**（2,442,122 字节） | 离线 WebView 安装包，Android 7.0+，内置原画质最终版游戏；无损 zip 封装；无需联网 |
| **[网页版在线试玩](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)** | **3.87 MiB**（4,054,433 字节；gzip 约 2.32 MB） | 原画质单文件 HTML；桌面 / 手机横屏；标题页有安卓 APK 下载入口 |
| **[网页版单文件下载](学府校区·丧尸危机·实景重制版.html)** | 同上网页版 | 离线双击可玩；需要支持 WebGL 2 的现代浏览器 |
| **[v8.1.2 Release](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.1.7)** | — | APK、网页成品、源码 ZIP、SHA256SUMS |

> **v8.1.2 是原画质版本。** 2026-12-24 收到「画质太差」反馈后，已撤销 v8.0.0 的两项降质优化：**不再用 14-bit 量化 / meshopt 压缩模型，不再让手机默认流畅画质**。现在使用原始 39.84 MB 校园模型，手机与电脑默认都开启阴影、环境反射、抗锯齿、1.25× 像素比与全量植被/细节。`?quality=low` 仅保留为手动省流选项，默认不启用。旧 v8.0.0 低画质 APK 已从 main / 下载页 / Release 下架。

---

## 📱 安卓 APK

- **直链（点击即下载，2.33 MB）**：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.1.7.apk
- **下载页（安装说明）**：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/download.html
- **GitHub Release 附件**：`quanwai-outbreak-v8.1.7.apk`
- 包名 `com.xuefu.outbreak` · versionName `8.1.2` · versionCode `81007` · minSdk 24（Android 7.0）· targetSdk 34
- 应用名「泉外丧尸危机」；纯 Android WebView 壳 + 本地 `assets/index.html`，**不申请任何网络权限**，安装后完全离线运行。
- 强制横屏（sensorLandscape）、沉浸式全屏、屏幕常亮；系统返回键先打开暂停菜单，再按一次退出。
- 文件校验：`4B0EC5EA7932BC389D04B27FE3C9521EAE71AAD3B7E90B7B09F78C224882AC9F`（SHA-256）。
- 安装：下载后若系统提示「未知来源 / 外部应用」，允许当前浏览器/文件管理器安装即可；部分国产系统会再弹一次风险确认。
- APK 源码（`MainActivity.java`、Manifest、图标）在 [`android/`](android/)；未在仓库中提交签名私钥，Release APK 使用维护者本地自签证书（v2 + v3 签名）。本构建环境无 Android 真机，APK 已做 `aapt2 dump badging`、`apksigner verify`、`zipalign -c` 与包内 HTML 哈希校验，未做真机启动测试（详见 [测试报告](docs/测试报告.md)）。

---

## 🧟 这一版是什么

**《泉外丧尸危机》** 是在学府校区实景 3D 校园中进行的 FPS 丧尸求生 + 校园探索 + 真实篮球/足球：

- **两种入口**：标题菜单先选 **「01 漫游地图」**（安全漫游 / 校园探索 / 球类挑战）或 **「02 丧尸危机」**（五波感染潮 / 随机武器求生）；暂停菜单可切换，通关自动进入安全漫游。
- **五波感染潮**：游荡者、疾行者、巨躯者，以及后期肚皮上写着「戴」字的中/大胖子；清完 5 波即胜利。开局先遇到一只弱小的「**坤子**」（42 HP、0.78 倍体型、无「戴」字）。
- **随机装备**：每轮 26 件物资重新随机——五把枪、弹药箱、手榴弹、学府啤酒瓶、急救包；起手枪为手枪/冲锋枪/霰弹枪随机之一；五枪与五类弹药始终齐全。
- **五把枪 + 近战 + 投掷**：9mm 学府哨兵、北庭疾风、德文守门员、回字楼卫士、钟楼之眼；红色撬棍；手榴弹；学府啤酒瓶。右键 ADS 瞄准、受击方向弧、击杀播报、爆头提示、动态准星、抛壳、后坐力。
- **校园与球类全部保留**：179 间教室（同一套教室模型）、10 枚校园印记、14 个地标、478 m 环校跑道、10 枚校园印记、14 个地标、478 m 环校跑道、动态 LED 60 条标语；篮球 4 模式、足球 4 玩法、AI 守门员、376 项球类回归。
- **手机横屏优化（不降画质）**：专用「指南」按钮（不再误触弹出）、66px 开火键、52px 切枪/换弹、70px 互动、暂停紧凑布局、刘海安全区、触屏辅助瞄准（±9.2° 锥形内吸附躯干）；默认仍是完整高画质。
- **暂停菜单「← 返回主菜单」**：保存本轮成绩 → 清场 → 回到标题页；再进战斗是新随机布局 + 满血 + 新坤子的全新一局。
- **离线单文件**：网页成品是 3.78 MB 单 HTML，无外部网络请求；APK 为同一份 HTML 的无损本地封装。

---

## 📸 画面（原画质）

| 网页版开始界面（含 APK 下载入口） | 手机横屏开始界面（原画质） |
|---|---|
| ![开始界面](docs/screenshots/01-start-apk-link.webp) | ![手机开始](docs/screenshots/02-start-mobile-web.webp) |

| 手机加载阶段提示（真实进度） | 开局坤子（肚皮无「戴」字） |
|---|---|
| ![加载进度](docs/screenshots/03-loading-progress-mobile.webp) | ![开局坤子](docs/screenshots/04-opening-kunzi.webp) |

| 第 4 波战斗（探索 HUD 隐藏） | 安全漫游（探索/运动界面恢复） |
|---|---|
| ![第4波战斗](docs/screenshots/05-combat-wave4.webp) | ![安全漫游](docs/screenshots/06-safe-roam.webp) |

| 五类丧尸 | 中胖子与大胖子 · 肚皮「戴」字 |
|---|---|
| ![五类丧尸](docs/screenshots/07-five-zombies.webp) | ![戴字胖子](docs/screenshots/08-fat-dai.webp) |

| 五把枪械与撬棍 | 暂停页 ·「返回主菜单」 |
|---|---|
| ![武器](docs/screenshots/09-weapons.webp) | ![暂停](docs/screenshots/10-pause-desktop.webp) |

| 手机横屏暂停（紧凑布局） | 手机「指南」按钮与 18 项触屏指南 |
|---|---|
| ![手机暂停](docs/screenshots/11-pause-mobile.webp) | ![手机指南](docs/screenshots/12-mobile-guide.webp) |

| 手机横屏战斗 · 连续开火（高画质） | 触屏辅助瞄准 |
|---|---|
| ![手机战斗](docs/screenshots/13-mobile-combat.webp) | ![辅助瞄准](docs/screenshots/14-mobile-aim-assist.webp) |

| 手机安全漫游 · 篮球蓄力（高画质） |
|---|
| ![手机篮球](docs/screenshots/15-mobile-sports.webp) |

---

## 🎨 画质：v8.1.2 原画质恢复清单

| 项目 | v8.0.0（低画质省流测试，已下架） | **v8.1.7 双桥与卫生间重制版（当前）** |
|---|---|---|
| 校园 3D 模型 | meshopt 14-bit 量化 8.66 MB | **原始 39,842,888 B GLB，不量化、不简化** |
| 手机默认画质 | 流畅：关阴影/环境贴图/抗锯齿、DPR1、树叶减半 | **完整高画质：阴影/环境反射/抗锯齿/1.25× DPR/全量植被** |
| 桌面画质 | 完整高画质 | 完整高画质（不变） |
| 网页成品 | 6.07 MB | **3.78 MB**（原画质水平；gzip 约 2.32 MB） |
| APK | 4.09 MB | **2.33 MB**（无损 zip 封装） |
| 小地图 | LOW 90 ms | 高画质 60 ms（与旧版一致） |

- 想要原版观感：**直接打开即原画质**，不需要加任何参数。`?quality=low` 仍保留给低端设备/省流用户手动选择。
- v8.1.2 仍保留的优化：加载阶段 25%→40%→60%→78%→92% 提示（手机横屏也可见）、暂停返回主菜单、指南按钮、触控按钮尺寸、安全区、辅助瞄准、点击直链下载；这些都是交互/加载反馈优化，**不降低渲染画质**。
- 保留 gzip（网页传输）与 APK zip（无损）压缩，不会丢失模型精度；网页 gzip 传输与 APK 大小见上表。

---

## 🎮 操作速览

| 操作 | 电脑 | 手机（横屏） |
|---|---|---|
| 移动 / 环顾 | WASD / 鼠标 | 左下摇杆 / 右侧画面滑屏 |
| 奔跑 / 跳跃 | Shift / 空格 | 疾跑 / 跳跃 |
| 开火 / 挥棍 / 投掷 | 左键（自动武器按住连发） | 右下「开火」 |
| 瞄准（ADS） | 按住右键 | 触屏辅助瞄准（自动吸附） |
| 切枪 / 换弹 / 撬棍 | Tab 或滚轮 / R / C | 切枪 / 换弹 |
| 互动（拾取 / 拿球） | E | 互动 |
| 地图 / 暂停 / 运动模式 | M / Esc / Z | 地图按钮 / 暂停按钮 / 指南 |
| 查看指南 | 开始界面与帮助按钮 | 右下 **指南** 按钮（52×52） |
| 返回主菜单 | 暂停 →「← 返回主菜单」 | 暂停 →「← 返回主菜单」 |

- 手机竖屏会自动显示「请把手机横过来」提示；点击「横屏进入」会尝试全屏并锁定横屏。
- 安全漫游中按 `E` 或手机「互动」拾球，篮球/足球的蓄力、传球、起跳、重置等操作保留。
- 战斗界面只显示战斗 HUD；探索/运动 HUD 仅在安全漫游出现，两套界面严格分开。

更细的规则见 [docs/操作说明.md](docs/操作说明.md)。

---

## 🛠 本地构建

需要 **Node.js 20+**（开发时用 Node 24）。

```bash
npm install
npm run build          # 生成 学府校区·丧尸危机·实景重制版.html（约 14.8 MB）
npm test               # 18 项功能/回归/画质探针脚本（约 4 分钟）
npm run test:stress    # 45 秒压力测试
```

- 测试默认用 Windows 的 Edge（`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`）；可用环境变量 `EDGE_PATH` 指向本机 Chromium 内核浏览器（Chrome / Edge）。
- 测试使用真实 WebGL 2（headless GPU），需要可用的显卡/驱动；部分 CI 环境可能需 `--use-angle=swiftshader` 之类的参数。
- 功能测试从仓库根目录运行（脚本内用相对路径读取成品 HTML）；`npm test` 会用 `tests/run_all.cjs` 依次跑完 18 个脚本。
- 构建流程：`game.js` + 各模块 → esbuild 打包；`aerial.png` → WebP；`Xuefu.glb` → gzip → base64 内嵌；`game_shell.html` → 成品单文件。**模型不做量化/简化。**
- **APK**：`android/` 包含 AndroidManifest、`MainActivity.java`、资源与图标；构建方法见 [android/README.md](android/README.md)。APK 与网页版使用同一份 `assets/index.html`，校验哈希即代表内容一致。

### 目录

```
├─ 学府校区·丧尸危机·实景重制版.html  原画质单文件成品（3.78 MB）
├─ index.html                           GitHub Pages 入口（跳转成品）
├─ download.html                        安卓 APK 下载页
├─ downloads/quanwai-outbreak-v8.1.7.apk
├─ game.js / zombie.js / sports.js ...  游戏源码与模块
├─ game.css / zombie.css / sports.css   界面样式
├─ build.cjs / game_shell.html         单文件构建脚本与壳
├─ Xuefu.glb / aerial.png              原始校园模型（39.84 MB）/ 航拍底图
├─ android/                            Android WebView 壳源码
├─ tests/                              功能、回归、画质、性能与压力测试
├─ docs/                               操作说明、性能与画质说明、测试报告、截图
├─ CHANGELOG.md / ASSETS-NOTICE.md / LICENSE
```

---

## 🧪 测试与已知边界

- v8.1.2 最终成品：**18 项功能/回归/画质脚本 + 45 秒压力测试全部通过，页面错误 0**；压力测试 59.5 FPS、2,693 帧、最差帧 50.1 ms、0 错误。
- 画质默认探针：手机 844×390、DPR 2 下默认 `shadows=true`、`environment=true`、`antialias=true`、`pixelRatio=1.25`、canvas 1055×487；只有 `?quality=low` 才降到 shadows/env off、DPR1。模型使用原始 GLB（39,842,888 B）。详见 [测试报告](docs/测试报告.md)。
- 包含：暂停返回/重开、手机按钮/指南/辅助瞄准、坤子与后期戴字胖子、随机装备 10 轮、五波及通关闭环、球类 376 项、教室与 LED、路线绕障、手机篮球与手机战斗。
- 浏览器要求 WebGL 2 + `DecompressionStream('gzip')`（Chromium 80+/现代 Edge/Safari 16.4+ 等；手机 WebView 需较新版本）。手机竖屏只显示旋转提示。
- APK 已完成签名、对齐、badging 与包内资源哈希验证，但本环境无 Android 真机/模拟器，**未做真机启动验证**；首次启动若厂商 WebView 过旧，请先在应用商店更新「Android System WebView」。详见 [测试报告](docs/测试报告.md)。
- 网页成品回到原画质体积（约 3.78 MB），下载会比你之前体验的省流测试版慢；这是保留原画质的取舍。`?quality=low` 仅作为手动省流选项。
- 校园模型与航拍底图来自原实景项目资料，权利说明见 [ASSETS-NOTICE.md](ASSETS-NOTICE.md)；代码与文档 MIT。

---

## 📜 许可与致谢

- 代码、测试、文档：[MIT License](LICENSE) © 2026 Xuefu Campus Outbreak contributors（泉外丧尸危机 contributors）。
- Three.js r180（MIT）；构建依赖 esbuild、sharp、playwright-core。
- 实景校园模型与航拍底图权利归原权利人，详见 [ASSETS-NOTICE.md](ASSETS-NOTICE.md)。
- 特别鸣谢：每一位在学府校区里走过、投过篮、也一起打过丧尸的人。

**祝你守住球场。** 🧟‍♂️🏀\n