# v8.6.0 · 2027 元旦特别版（当前版 · 2026-12-27）

> 2027 元旦版正式上线：**新年装饰 + 夜晚模式（4500K 暖窗）+ 吉祥花/财源广进 80 发高空大花 + 鞭炮/摔炮/仙女棒 + 放置/右键删除烟花**。
> **新 APK 同一个安装包内置「普通版（昼夜开关）」与「2027 元旦特别版」，启动时可选、主菜单可随时切换。**
> **网页版首页 = 普通版 + 昼夜开关**；**2027 元旦特别版与圣诞版一样是独立链接 `newyear.html`**（单文件 `学府校区·丧尸危机·2027元旦特别版.html` 也保留）。

- 网页在线试玩（普通版 + 昼夜开关）：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/
- 2027 元旦特别版（独立链接，同圣诞版）：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/newyear.html
- 下载页：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/download.html
- APK：https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.6.0.apk （**4.73 MB**，8.6.0 / 86000，双版本切换）
- Release：https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.6.0
- 更新说明：[docs/v8.6.0更新说明.md](docs/v8.6.0更新说明.md) · 历史记录：[CHANGELOG.md](CHANGELOG.md)

[![在线试玩](https://img.shields.io/badge/网页版-普通版%20%2B%20昼夜开关-2f855a?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)
[![2027 元旦版](https://img.shields.io/badge/独立网页-2027%20元旦特别版-c9272d?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/newyear.html)
[![安卓 APK](https://img.shields.io/badge/Android-APK%20双版本切换-eda55b?style=for-the-badge)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/downloads/quanwai-outbreak-v8.6.0.apk)
[![Version](https://img.shields.io/badge/version-v8.6.0%20%E5%85%83%E6%97%A6-2f855a.svg)](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.6.0)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f855a.svg)](LICENSE)

## 下载 / 进入

| 入口 | 大小 | 说明 |
|---|---:|---|
| **[安卓 APK（双版本切换）](downloads/quanwai-outbreak-v8.6.0.apk)** | **4.73 MB**（4,961,291 B） | 离线 WebView；启动先选 **普通版** 或 **2027 元旦特别版**；主菜单左下「⇄ 切换版本」；无网络权限；同证书覆盖升级 |
| **[网页在线试玩（普通版 + 昼夜开关）](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)** | 冷启 2.41 MB / 3.80s | 首页 `index.html` + app-3d86 + campus + aerial；v19 手机加载 PASS |
| **[2027 元旦特别版（独立在线链接）](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/newyear.html)** | 冷启 2.59 MB / 3.92s | 与圣诞版同理独立页面：`newyear.html` + app-ea62 + campus/aerial |
| **[2027 元旦特别版 · 单文件](学府校区·丧尸危机·2027元旦特别版.html)** | 4.17 MiB（4,377,606 B） | 离线双击；完整元旦特别版 |
| **[普通版 + 昼夜开关 · 单文件](学府校区·丧尸危机·实景重制版.html)** | 3.87 MiB（4,058,944 B） | v8.1.7 实景基底，默认白天；主菜单/暂停/N 切夜晚；无元旦装饰与烟花 |
| **[v8.6.0 Release](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.6.0)** | — | APK、元旦/普通版 HTML、源码 ZIP、SHA256SUMS |
| **[下载页](download.html)** | — | APK 安装说明、哈希、版本切换说明、更新内容 |

### APK 里的「元旦特别版切换选项」是怎么做的
- APK `assets/` 内放三份页面：`index.html`（版本选择页）+ `normal.html`（普通版 v8.1.7 + 昼夜开关）+ `newyear.html`（2027 元旦特别版 v8.6.0）。
- 打开 APK → 版本选择页两张卡片：**普通版** / **2027 元旦特别版**。
- 两个版本的主菜单左下角都有 **「⇄ 切换版本」**，点击回选择页；游戏内可先暂停 → 返回主菜单再切。
- 纯离线；不需要改 Android 原生代码（`MainActivity` 沿用 v8.1.7）；页面导航在 `file:///android_asset/` 下完成。
- 生成脚本：`android/make_apk_v86_assets.cjs`；选择页：`android/apk_chooser.html`；测试：`android/test_apk_chooser.cjs`。

## v8.6.0 元旦特别版 · 内容
### 🧧 新年装饰 / 教室
- 回字楼 2027 大横幅（HAPPY NEW YEAR · 2027 / 2027 新年快乐）、春联、福字、2 盏大红灯笼；
- 篮球场 2027 拱门、9 盏灯笼串、福牌；德文广场 / 外操场 2027 霓虹与灯笼串；
- LED 点阵屏 10 条 2027 新年标语；后操场红底「2027 新年快乐 · 万事如意」；报告厅英文檐口 `HAPPY NEW YEAR 2027 · XUEFU CAMPUS`；
- **4 间东楼 E1 教室**：黑板/国旗上方小横幅「2027 新年快乐 · 学业进步」+ 前角 2 盏小灯笼 + 两侧福字（不铺满、不挡板书）；
- 僵尸 **5 种新年服饰**轮换：红围巾 / 红棉袄 / 红帽 / 福牌组合；主菜单 2027 徽章。

### 🌙 夜晚模式（约 4500K 室内白炽灯观感）
- 元旦版**默认开**；普通版默认白天。切换：主菜单右上按钮 / 暂停菜单 / 设置底部勾选 / **N** / 漫游 Dock。
- 深蓝夜空 + 程序化星星 + 大月亮；约 900 扇 4500K 暖白窗灯（按 173 间教室坐标生成，InstancedMesh）+ 346 条教室暖顶灯 + 3 盏暖色建筑 PointLight。
- 白天恢复原光照（sun 3.02 / hemi 1.26 / exposure 1.02）；夜间 sun 0.24 / hemi 0.62 / exposure 0.98。

### 🎆 烟花会（安全漫游）
| 项目 | 说明 |
|---|---|
| 吉祥花 / 财源广进（80 发） | 3 个 3D 烟花箱（德文广场·吉祥花、篮球场·财源广进、外操场·吉祥花），贴图来自烟花箱参考图；每发真正升空到 **15–31m** 再炸；8 套配色 × 8 花型；约 1 分钟（57.9s 实测）放完；粒子 0.42 + 96px 星芒 |
| 大烟花（3 发） | `court-wall` 撞回字楼墙提前炸（y≈14.5）；对空 31–38m；升空用 colliderBoxes 三维建筑碰撞 |
| 鞭炮（5 秒） | 安全漫游 **F**（旧键 X）；落地 5 秒后爆炸并同帧消失；引信光晕/火星；5m/100 伤害；**无屏幕抖动**；K 可清除未爆 |
| 摔炮 | **R**（旧键 V）；触地即爆 |
| 仙女棒 | **G**（旧键 B）；约 12 秒 |
| 脚边大烟花 | **C** |
| 点燃附近 | **E**（大烟花 / 吉祥花 / 财源广进 / 鞭炮串） |
| 放置烟花菜单 | **O** / Dock ➕：大烟花、鞭炮串、吉祥花、财源广进；面前 2.55m；上限 12；电脑 1–4 选、手机点卡片 |
| 删除烟花 | **右键烟花**（锁鼠标用准星中心）或长按 0.68s → 删除/关闭菜单；电脑 Delete/Enter/Y，O 关闭；手机触摸长按后点删除 |
| 全部熄灭 | **K** |
| 夜晚 | **N** |

- 无自动背景烟花 / 自动鞭炮声：只手动操作才响。
- v8.2 设置（灵敏度 / FOV / 视野加载 / 触屏键位大小 / 尸潮上限 / 无限模式）/ 60 秒倒计时 / 通关继续弹窗保留在元旦版。

## 文件与校验（v8.6.0）
| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `downloads/quanwai-outbreak-v8.6.0.apk` | 4,961,291 | `6549B9E449C75364D43DBE08C7DD74A1FB039CD0262921182E4A0A65DC1B0FE9` |
| `学府校区·丧尸危机·2027元旦特别版.html` | 4,377,606 | `0ADD19946A654E542FD458544D16F24207A13A391D0E70BD676F8BFFD5F73D69` |
| `学府校区·丧尸危机·实景重制版.html`（普通版 + 昼夜） | 4,058,944 | `2B9E8F403AA9C4A9FE2B5C074600100CE237FF353DDF02BB3B399B8AA74B53C8` |
| `index.html`（在线 · 普通版+昼夜 拆分壳） | 213,284 | `B67CFDA4FAB8A8330CBF013FCE1AA72751BF1E68B13DA2D5180F72ADED7A63BC` |
| `newyear.html`（在线 · 2027 元旦版 独立壳） | 534,077 | `C73A1E591FC79AEF84E2986CB69406769254A5E62C5FF288A353DBBC5832F65F` |
| `assets/app-3d86204c1c57aff9.js`（普通版） | 1,243,747 | `3D86204C1C57AFF94A1522D11B61C0A2769972590B004BFA3C5ECC87850CE430` |
| `assets/app-ea62a1eecef91b3b.js`（元旦版） | 1,241,620 | `EA62A1EECEF91B3BDEADF00E1309BD98F67FC1D66A0F21903A3FED4895588545` |
| `assets/campus-e62de4c3dd19fce4.bin` | 1,654,300 | `E62DE4C3DD19FCE417A7E5374B2B4C1754B2B199790C56F1D4FB272A61DFF238` |
| `assets/aerial-068d3f08fd94cd01.webp` | 297,504 | `068D3F08FD94CD010CE69B8D302DCB859BE073BA83FEC282922999086AD21983` |

- APK：versionName **8.6.0** / versionCode **86000**；包名 `com.xuefu.outbreak`；minSdk 24 / targetSdk 34；无 INTERNET；v2+v3 签名（同 v8.1.7 证书 `D6:FE:91:...:75:69`）；`zipalign -c 4` 通过。
- APK 内三页面哈希见 [docs/v8.6.0更新说明.md](docs/v8.6.0更新说明.md)。
- 旧 v8.1.7 `downloads/quanwai-outbreak-v8.1.7.apk`、`christmas.html` / 圣诞特别版文件保留作历史归档；旧版本完整记录见 [CHANGELOG.md](CHANGELOG.md) 与 [v8.1.7 Release](https://github.com/xuefu-campus-outbreak/xuefu-campus-outbreak/releases/tag/v8.1.7)。

### 手机「互动」点燃 & 脚步音量
- **手机点燃**：安全漫游靠近大烟花 / 鞭炮串时，右下「互动」按钮会临时启用并金色高亮（提示显示「互动」而非 E）；点「互动」或 Dock「点燃」都能用打火机点燃。离开烟花范围后恢复游戏原本互动状态。
- **脚步音量**：走路 / 奔跑脚步声降到约 1/3（噪声 0.075→0.024、奔跑 0.11→0.035、低频 0.055→0.018），普通版与元旦版同步；其他音效不变。

## 验证摘要
- 5 秒鞭炮：0.6s fuse4.32 → 1.5s 落地 fuse3.45 → 3.9s fuse1.03 → 5.4s 爆炸 + 消失；`camShake` 全程 0，1.8s 相机位置/旋转偏移 0。
- 战斗伤害：脚边丢让尸群靠近 → 5 秒后 `kills 1`；v8.2 回归通过（cap 60 → 31 只第 6 波、HUD ∞）。
- 右键 / 长按删除、放置菜单、F/R/G/C 快键、手机 844×390 全通过，0 pageerror；**手机点「互动」成功点燃 court-wall 大烟花（disabled→enabled、lit 0→1）**。
- 吉祥花：57.9s / 80 发 / 78 爆 + 2 收尾 / 15.4–31.4m / 8 配色 × 8 花型 / 最大帧 16.9ms。
- v19 手机加载 PASS：**普通版在线**冷启 2,405,487 B / 3.803s、热启 0 B / 1.320s、gzip-bin 2,274,427 B；**元旦版在线**冷启 2,588,711 B / 3.922s、热启 0 B / 1.656s、gzip-bin 2,457,651 B。
- **无 Android 真机/模拟器**：APK 做了 aapt badging、apksigner verify、zipalign -c、包内 HTML 哈希校验与 file:// 页面导航测试；真机安装请实机复测。

## 构建 / 源码
- 元旦版是在最新 v8.1.7 成品内联包上打补丁：v8.2 设置与无限模式 → 元旦 bundle 补丁（THREE 暴露、LED/标语/服饰）→ 元旦 addon（装饰、烟花、夜晚、菜单）→ 拆分成 `newyear.html` 独立在线壳。
- 普通版在线壳来自 `work/preview_plain_online`（普通版离线拆分）；只拆 `index.html`，元旦在线壳单独为 `newyear.html`。
- 普通版 = v8.1.7 内联包 + 独立昼夜 addon（`night_normal_addon.js`），不加载元旦 addon。
- APK 源码在 [`android/`](android/)；APK 的 assets 生成与页面选择见 [`android/README.md`](android/README.md) 和 `android/make_apk_v86_assets.cjs`。
- 构建脚本与补丁保存在本地工作目录（未全部提交）；离线成品与 APK 为最终发布准绳。
- 校园模型 / 航拍底图按 [ASSETS-NOTICE.md](ASSETS-NOTICE.md) 随仓库公开再分发；代码 MIT。

## 操作（安全漫游 · 元旦版）
`WASD` 移动 · `E` 点燃/互动 · `F` 鞭炮（5 秒，旧 X）· `R` 摔炮（旧 V）· `G` 仙女棒（旧 B）· `C` 脚边烟花 · `L` 打火机 · `O` 放置菜单 · 右键/长按烟花删除 · `K` 全部熄灭 · `N` 夜晚 · `Esc` 暂停。详细见 [操作说明](docs/操作说明.md) 与 [v8.6.0 更新说明](docs/v8.6.0更新说明.md)。
