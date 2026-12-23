# 泉外丧尸危机 · 学府校区实景重制版

> 福建泉州外国语学校 · 学府校区，五波感染潮已经漫进学府。  
> 守住球场，还是先在校园里走一圈？

[![在线试玩](https://img.shields.io/badge/网页版-在线试玩-2f855a?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)
[![安卓 APK](https://img.shields.io/badge/Android-APK%20直链-eda55b?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.0.0.apk)
[![Version](https://img.shields.io/badge/version-v8.0.0-2f855a.svg)](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.0.0)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f855a.svg)](LICENSE)

**▶ [立即网页试玩](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)** · **⬇ [安卓 APK 直接下载](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.0.0.apk)** · **[APK 下载页](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/download.html)** · **[v8.0.0 Release](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.0.0)**

| 下载 / 进入 | 大小 | 说明 |
|---|---:|---|
| **[安卓 APK 直链](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.0.0.apk)** | **4.09 MB**（4,088,714 字节） | 离线 WebView 安装包，Android 7.0+，内置最终版游戏，无需联网；下载后点开安装即可 |
| **[网页版在线试玩](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)** | **5.78 MiB**（6,065,832 字节；线上 gzip **3.98 MB** / 3,980,666 字节） | 单文件 HTML，桌面 / 手机横屏；首次加载可选安卓 APK |
| **[网页版单文件下载](学府校区·丧尸危机·实景重制版.html)** | 同上网页版 | 离线双击可玩；需要支持 WebGL 2 的现代浏览器 |
| **[v8.0.0 Release](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.0.0)** | — | APK、网页成品、源码包与校验值 |

> **手机网页版下载和加载已专门优化**：模型用 meshopt 压缩后体积下降约 78%，成品 HTML 从 14.90 MB 降到 6.07 MB，gzip 传输从 10.13 MB 降到约 3.98 MB（GitHub Pages 线上实测）；手机端默认启用流畅画质并显示真实加载阶段。详见 [性能优化与下载说明](docs/性能优化与下载说明.md)。

---

## 📱 安卓 APK

- **直链（点击即下载）**：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.0.0.apk
- **下载页（含安装说明）**：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/download.html
- **GitHub Release 附件**：`quanwai-outbreak-v8.0.0.apk`
- 包名 `com.xuefu.outbreak` · versionName `8.0.0` · versionCode `80000` · minSdk 24（Android 7.0）· targetSdk 34
- 应用名「泉外丧尸危机」；原生 Android WebView 壳 + 本地 `assets/index.html`，**不申请任何网络权限**，安装后完全离线运行。
- 强制横屏（sensorLandscape）、沉浸式全屏、屏幕常亮；游戏内按系统返回键会先打开暂停菜单，再按一次退出。
- 文件校验：`1DEE770EE52D313834A81A527798D67EAB485C46E3BEE3216C0FFE24665B37C8`（SHA-256）。
- 安装：下载后若系统提示「未知来源 / 外部应用」，允许当前浏览器/文件管理器安装即可；部分国产系统会再弹一次风险确认。

APK 源码（`MainActivity.java`、Manifest、图标）在 [`android/`](android/)；未在仓库中提交签名私钥，Release APK 使用维护者本地自签证书（v2 + v3 签名）。本构建环境无 Android 真机，APK 已做 `aapt2 dump badging`、`apksigner verify`、`zipalign -c` 与包内 HTML 哈希校验，未做真机启动测试（详见 [测试报告](docs/测试报告.md)）。

---

## 🧟 这一版是什么

**《泉外丧尸危机》** 是在学府校区实景 3D 校园中进行的 FPS 丧尸求生 + 校园探索 + 真实篮球/足球：

- **两种入口**：标题菜单先选 **「01 漫游地图」**（安全漫游 / 校园探索 / 球类挑战）或 **「02 丧尸危机」**（五波感染潮 / 拾取随机武器求生）；暂停菜单可切换，通关自动进入安全漫游。
- **五波感染潮**：游荡者、疾行者、巨躯者，以及后期肚皮上写着「戴」字的中/大胖子；清完 5 波即胜利。开局先遇到一只弱小的「**坤子**」（42 HP、0.78 倍体型、无「戴」字），第五波是大胖子与新胖子车轮战。
- **随机装备**：每轮 26 件物资重新随机 —— 五把枪、弹药箱、手榴弹、学府啤酒瓶、急救包；起手枪为手枪/冲锋枪/霰弹枪随机之一；五把枪与五类弹药始终齐全。
- **五把枪 + 近战 + 投掷**：9mm 学府哨兵、北庭疾风、德文守门员、回字楼卫士、钟楼之眼；红色撬棍；手榴弹；学府啤酒瓶。右键 ADS 瞄准、受击方向弧、击杀播报、爆头提示、动态准星、抛壳、后坐力。
- **校园与球类全部保留**：172 间教室 / 5,568 张课桌、24,818 项碰撞、10 枚校园印记、14 个地标、478 m 环校跑道、动态 LED 60 条标语；篮球 4 模式、足球 4 玩法、AI 守门员、真实篮筐与 376 项球类回归。
- **手机横屏优化**：专用「指南」按钮（不再误触弹出）、66px 开火键、52px 切枪/换弹、70px 互动、暂停紧凑布局、刘海安全区、触屏辅助瞄准（±9.2° 锥形范围内吸附躯干）、默认流畅画质。
- **暂停菜单「← 返回主菜单」**：保存本轮成绩 → 清场 → 回到标题页；再进战斗是新随机布局 + 满血 + 新坤子的全新一局。
- **离线单文件**：网页成品是 5.78 MiB 单 HTML，无外部网络请求；APK 为同一份 HTML 的本地封装。

---

## 📸 画面

| 网页版开始界面（含 APK 下载入口） | 手机横屏开始界面 |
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

| 手机横屏战斗 · 连续开火 | 触屏辅助瞄准 |
|---|---|
| ![手机战斗](docs/screenshots/13-mobile-combat.webp) | ![辅助瞄准](docs/screenshots/14-mobile-aim-assist.webp) |

| 手机安全漫游 · 篮球蓄力 |
|---|
| ![手机篮球](docs/screenshots/15-mobile-sports.webp) |

---

## 🚀 网页性能（v8.0.0）

| 指标 | v7.4.0 候选 | **v8.0.0** | 变化 |
|---|---:|---:|---:|
| 成品 HTML（未压缩） | 14,898,283 B | **6,065,832 B** | **−59.3%** |
| HTML gzip 传输估算 | 10,130,030 B | **3,957,650 B** | **−60.9%** |
| 内嵌 3D 模型 GLB | 39,842,888 B | **8,663,116 B** | **−78.3%** |
| 手机 844×390 加载到可开始（同机无节流） | 2,445 ms | **1,384 ms** | **−43%** |
| 手机 844×390，4× CPU 降速 | 6,063 ms | **4,272 ms** | **−30%** |
| 大地图打开（同机无节流） | 4 ms | **3 ms** | 保持即时 |

- 线上 GitHub Pages 实测：网页版响应 `Content-Encoding: gzip`、`Content-Length: 3,980,666`（3.80 MiB / 3.98 MB）；APK 直链响应 `Content-Type: application/vnd.android.package-archive`、`Content-Length: 4,088,714`，两处下载字节的 SHA-256 均与发布值一致。线上测试 0 页面错误。
- 3D 模型用 `meshopt` 压缩 + 量化（`gltf-transform 4.5.1`，不简化、不合并节点/网格）：**130 个节点名称与原版逐一相同，24,818 项碰撞盒完全一致**；`GLTFLoader` 通过 `MeshoptDecoder` 原样加载。
- 手机端自动切换到流畅画质（关闭阴影与环境贴图、像素比 1、减少树叶/细节），桌面画质不变；想用手机精细画质可在网址后加 `?quality=high`。
- 加载中在手机横屏也能看到阶段提示：25% → 40% → 60% → 78% → 92% → 进入选单，不再黑屏干等。
- 小地图重绘在流畅模式下限速 90 ms；大地图打开实测 3–13 ms。
- APK：同一份 HTML 打进 APK 后被 zip 压到约 4.0 MB，总包 **4.09 MB**；没有 ABI 原生库，任何 Android 7.0+ 手机都装同一包。

完整数据、方法与复现命令见 [docs/性能优化与下载说明.md](docs/性能优化与下载说明.md)。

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
npm run build          # 生成 学府校区·丧尸危机·实景重制版.html
npm run test:features  # 快速功能冒烟（需要 Edge/Chrome + Playwright）
npm test               # 完整功能/回归测试（约 3 分钟）
npm run test:stress    # 45 秒压力测试
```

- 测试默认用 Windows 的 Edge（`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`）；可用环境变量 `EDGE_PATH` 指向本机 Chromium 内核浏览器（Chrome / Edge）。
- 测试使用真实 WebGL 2（headless GPU），需要可用的显卡/驱动；部分 CI 环境可能需 `--use-angle=swiftshader` 之类的参数。
- 功能测试从仓库根目录运行（脚本内用相对路径读取成品 HTML）；`npm test` 会用 `tests/run_all.cjs` 依次跑完 17 个功能/回归脚本。
- 构建流程：`game.js` + 各模块 → esbuild 打包；`aerial.png` → WebP；`Xuefu.glb` → gzip → base64 内嵌；`game_shell.html` → 成品单文件。
- **APK**：`android/` 包含 AndroidManifest、`MainActivity.java`、资源与图标；构建方法见 [android/README.md](android/README.md)。APK 与网页版使用同一份 `assets/index.html`，校验哈希即代表内容一致。

### 目录

```
├─ 学府校区·丧尸危机·实景重制版.html  最终单文件成品（6.07 MB）
├─ index.html                           GitHub Pages 入口（跳转成品）
├─ download.html                        安卓 APK 下载页
├─ downloads/quanwai-outbreak-v8.0.0.apk
├─ game.js / zombie.js / sports.js ...  游戏源码与模块
├─ game.css / zombie.css / sports.css   界面样式
├─ build.cjs / game_shell.html         单文件构建脚本与壳
├─ Xuefu.glb / aerial.png              压缩后的校园模型 / 航拍底图
├─ android/                            Android WebView 壳源码
├─ tests/                              功能、回归、性能与压力测试
├─ docs/                               操作说明、性能说明、测试报告、截图
├─ CHANGELOG.md / ASSETS-NOTICE.md / LICENSE
```

---

## 🧪 测试与已知边界

- v8.0.0 最终成品：**17 项功能/回归 + 45 秒压力测试全部通过，页面错误 0**；压力测试 60.0 FPS、2,720 帧、最差帧 50 ms、0 错误。
- 包含：暂停返回/重开、手机按钮/指南/辅助瞄准、坤子与后期戴字胖子、随机装备 10 轮、五波及通关闭环、球类 376 项、教室与 LED、路线绕障、手机篮球与手机战斗。
- 浏览器要求 WebGL 2 + `DecompressionStream('gzip')`（Chromium 80+/现代 Edge/Safari 16.4+ 等；手机 WebView 需较新版本）。手机竖屏只显示旋转提示。
- APK 已完成签名、对齐、badging 与包内资源哈希验证，但本环境无 Android 真机/模拟器，**未做真机启动验证**；首次启动若厂商 WebView 过旧，请先在应用商店更新「Android System WebView」。详见 [测试报告](docs/测试报告.md)。
- 性能数字为 Windows Edge headless（真实 GPU）下 844×390 触屏模拟与 4× CPU 节流值，不代表所有手机；实际会因 SoC、WebView 版本与网络而变。
- 校园模型与航拍底图来自原实景项目资料，权利说明见 [ASSETS-NOTICE.md](ASSETS-NOTICE.md)；代码与文档 MIT。

---

## 📜 许可与致谢

- 代码、测试、文档：[MIT License](LICENSE) © 2026 Xuefu Campus Outbreak contributors（泉外丧尸危机 contributors）。
- Three.js r180（MIT）；构建依赖 esbuild、sharp、playwright-core；模型压缩工具 gltf-transform / meshoptimizer。
- 实景校园模型与航拍底图权利归原权利人，详见 [ASSETS-NOTICE.md](ASSETS-NOTICE.md)。
- 特别鸣谢：每一位在学府校区里走过、投过篮、也一起打过丧尸的人。

**祝你守住球场。** 🧟‍♂️🏀
