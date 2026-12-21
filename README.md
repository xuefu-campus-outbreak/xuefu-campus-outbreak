# 学府校区·丧尸危机

> 那年学府路 · 实景五版的校园地图，变成了一场需要你亲手守住的三维感染潮。  
> 捡起 9mm 手枪、冲锋枪、霰弹枪、步枪、狙击枪，扔出手榴弹和啤酒瓶，抡起红色撬棍，击退五波丧尸——累了，还能回球场投一篮、踢一脚球。

[![License: MIT](https://img.shields.io/badge/License-MIT-2f855a.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/build-single%20HTML-edb65e.svg)](#-快速开始)
[![Three.js](https://img.shields.io/badge/Three.js-r180-0d211b.svg)](https://threejs.org/)
[![GitHub Pages](https://img.shields.io/badge/demo-GitHub%20Pages-497ca9.svg)](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)

**▶ [在线试玩](https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/)** · **[操作说明](docs/操作说明.md)** · **[功能测试报告](docs/功能测试报告.md)** · **[v6 Release](../../releases/latest)**

> 在线试玩直接由 GitHub Pages 发布，首次打开需加载约 14 MB 的单文件构建。

---

## 🧟 这是什么样的游戏

- **第一人称 3D 校园求生**：保留实景校园的楼宇、内院、教室、楼梯、环校跑道与地图；在熟悉的回字楼、篮球场、北庭、足球场、外操场间应战。
- **真实武器手感**：五把枪械各有独立的弹匣容量、备弹、射速、散布、后坐力、换弹时间与音效。左键开火，`Tab`/滚轮切枪，`R` 换弹，命中头部有额外伤害。
- **五波感染潮**：游荡者、疾行者、巨躯者从四周生成并追踪你；清完五波即危机解除。每波结束掉落补给，击杀也有概率掉落。
- **不只有开枪**：手榴弹延时爆炸范围清场、啤酒瓶撞击碎裂并眩晕、红色撬棍近战击退；空手时还有急救包与弹药箱可捡。
- **保留所有有趣功能**：动态 LED 点阵屏、10 枚校园印记、14 个地标、473 m 环校跑道、11 个真实篮筐投篮与四种篮球挑战、3 个足球和四类足球玩法 + AI 守门员。
- **桌面 + 手机**：完整键鼠；手机有摇杆、触屏开火/换弹/切枪、触屏运动按钮与轻点弹出的操作指南。
- **单文件离线**：最终成品是一个约 14 MB 的 HTML，不依赖外部资源、音频或网络。

---

## 📸 画面

| 第一人称：手枪与三种丧尸 | 五把枪械与完整武器栏 |
|---|---|
| ![第一人称手枪](docs/screenshots/02-pistol-zombies.webp) | ![武器栏](docs/screenshots/06-armory.webp) |

| 守门员霰弹枪开火 | 手榴弹范围爆炸 |
|---|---|
| ![霰弹枪](docs/screenshots/03-shotgun.webp) | ![手榴弹](docs/screenshots/04-grenade.webp) |

| 红色撬棍近战 | 第一波感染潮 |
|---|---|
| ![撬棍](docs/screenshots/05-crowbar.webp) | ![波次](docs/screenshots/07-wave.webp) |

| 手机触屏自动射击 | 手机篮球功能保留 |
|---|---|
| ![手机开火](docs/screenshots/11-mobile-auto.webp) | ![手机篮球](docs/screenshots/13-sports-preserved.webp) |

更多画面见 [`docs/screenshots/`](docs/screenshots/)。

---

## 🚀 快速开始

### 直接运行

用新版 Edge / Chrome / Safari 打开仓库根目录的：

```
学府校区·丧尸危机.html
```

或在本地执行 `npm install && node build.cjs` 重新生成。成品单文件内嵌全部 JS/CSS/GLB/地图。

### 在线试玩

**https://xuefu-campus-outbreak.github.io/xuefu-campus-outbreak/**

GitHub Pages 从 `main` 根目录的 `index.html` 自动跳转到成品。维护者在 **Settings → Pages → Source：Deploy from a branch → main → / (root)** 即可。

---

## 🎮 操作速览

| 操作 | 电脑键鼠 | 手机触屏 |
|---|---|---|
| 移动 / 环顾 | `W A S D` · 鼠标 | 左摇杆 · 空白处滑动 |
| 奔跑 / 跳跃 | `Shift` / `空格` | 「疾跑」/「跳跃」 |
| 拾取武器、弹药、急救包、球、印记 | 靠近按 `E` | 「互动」 |
| 开火 / 挥撬棍 / 投掷 | **左键**（按住可自动连发） | 红色「开火/挥棍/投掷」 |
| 切换武器 | `Tab` / 鼠标滚轮（Shift+Tab 反向） | 「切枪」 |
| 换弹 | `R`（当前持枪时） | 「换弹」 |
| 快速切出/收回撬棍 | `C` | 「切枪」切到撬棍 |
| 放球 / 重置球 | `Q` / `T` | 运动面板 |
| 切换运动模式 / AI 守门员 | `Z` / `X` | 运动面板标签 |
| 释放鼠标点面板 | `U` | — |
| 地图 / 暂停 | `M` / `Esc` | 右上按钮 |
| 数字键直达 | `1–9`、`0`、`G`、`B` | — |
| 自由穿行 | `F` | — |
| 通关/安全漫游后重开 | `Y` 或 HUD「再来一轮」 | HUD「再来一轮」 |

> 持篮球/足球时左键仍用于蓄力投篮/射门；想开枪先按 `Q` 放下球。`R` 只在持枪时换弹，其他时候仍是回出生点。

完整规则（伤害/弹匣/波次/丧尸血量等）见 **[docs/操作说明.md](docs/操作说明.md)**。

---

## 🔫 武器与丧尸一览

### 五把枪

| 枪 | 弹种 | 弹匣 | 备弹 | 单发伤害 | 射速 | 特点 |
|---|---|---:|---:|---:|---|---|
| 9mm 学府哨兵（手枪） | 9mm | 12 | 24 | 36 | 0.24 s | 出生点起手，爆头 2.2× |
| 北庭疾风（冲锋枪） | 9mm | 24 | 48 | 19 | 0.078 s | 全自动，散布较大 |
| 德文守门员（霰弹枪） | 12G | 6 | 12 | 15×8 弹丸 | 0.78 s | 泵动近战之王，距离衰减 |
| 回字楼卫士（突击步枪） | 5.56 | 30 | 60 | 25 | 0.105 s | 全自动均衡主力 |
| 钟楼之眼（狙击枪） | 7.62 | 5 | 10 | 190 | 1.25 s | 180 m 射程，爆头 3× |

### 近战与投掷

- **红色撬棍**：左键挥击 62 伤害，约 2.5 m 前向扇形可同时打中多只，带击退与短眩晕。
- **手榴弹**：左键抛出，2.2 s 后爆炸，半径 6.2 m，中心最高约 260 伤害并衰减。
- **啤酒瓶**：撞击丧尸/地面立即碎裂，约 2.5 m 范围、中心约 100 伤害，附近丧尸眩晕约 0.85 s。
- **弹药箱**：9mm +30 / 12G +12 / 5.56 +30 / 7.62 +10；**急救包** +35 生命（波次补给 +25）。

### 丧尸

| 类型 | 生命 | 速度 | 每击伤害 | 得分 |
|---|---:|---:|---:|---:|
| 游荡者 walker | 68 | 1.50 m/s | 10 | 100 |
| 疾行者 runner | 44 | 2.75 m/s | 8 | 150 |
| 巨躯者 brute | 235 | 1.08 m/s | 22 | 420 |

生命每波 +10%。五波数量：8 → 12 → 16 → 21 → 26，共 83 只；初始 7 秒准备，两波之间 6 秒补给。清完五波即胜利；玩家生命归零可「重新迎战」或「安全漫游」。

---

## 🏫 保留的校园与运动

- **原校园全部保留**：回字教学楼、内院、北庭、外操场、下沉条纹草坪、教室、楼梯、连桥、地图；`colliders` 与 v5 基线完全一致（12137 项），丧尸/子弹使用独立网格，不新增玩家空气墙。
- **动态 LED**：60 条标语，8.89–14.39 s 自动轮播；352×36 颗独立点阵灯珠。
- **篮球**：4 个场地、8 个球、11 个真实篮筐；空心/打板/弹框/三不沾；自由、60 秒、三分、连续命中。**真实篮板**：投出后落地弹跳留在场上，要自己跑过去按 `E` 捡起再投，不自动回球。
- **足球**：3 个足球、两座可碰撞球门与可变形球网；自由、点球 5 球、九宫格 9 格、限时 60 秒；AI 守门员三档，真实扑救反弹。
- **手机运动**：持球时自动出现「投篮/射门」「放下」「传球」，触屏蓄力投篮已保留；丧尸按钮与运动按钮会自动互斥显示。

---

## 🧱 源码结构

```text
├─ 学府校区·丧尸危机.html        # 成品单文件（直接打开）
├─ index.html                    # GitHub Pages 跳转入口
├─ build.cjs / game_entry.js     # esbuild + sharp 单文件构建
├─ zombie.js / zombie.css        # 丧尸危机：AI、武器、投掷物、波次、HUD、存档
├─ game.js / game_shell.html / game.css   # 第一人称主循环、校园、交互、输入
├─ sports.js / sports.css        # 篮球/足球物理、挑战、触屏操作
├─ led.js / render_fx.js         # 动态 LED / 后期渲染
├─ game_data.json / aerial.png / Xuefu.glb
├─ docs/                         # 操作说明、测试报告、WebP 截图
├─ tests/                        # 可复现验收脚本
└─ .github/ISSUE_TEMPLATE/       # Issue/PR 模板
```

### 构建

```bash
npm install
node build.cjs
```

只修改了 `zombie.js` / `zombie.css`，或 `game.js` 的接口接线；原有 `sports.js` 只增加了 `heldBallId` / `controlledBallId` 只读 getter，运动物理没有改动。

### 测试脚本（摘要）

| 脚本 | 验证内容 |
|---|---|
| `tests/zombie_core_test.cjs` | 真实 E 拾取、五把枪真实鼠标开火、自动连发、爆头、R 换弹、撬棍 |
| `tests/zombie_modes_test.cjs` | 手榴弹、啤酒瓶、五波通关、按 Y 重开、死亡/重试/安全漫游 |
| `tests/zombie_ai_test.cjs` | 自然生成、追踪距离、近战伤害、暂停冻结 |
| `tests/zombie_pickup_test.cjs` | 七类物资真实 E 拾取与库存变化 |
| `tests/zombie_mobile_test.cjs` | 390×844 手机互动、开火自动连发、换弹、切枪、指南 |
| `tests/v6_mobile_sports_test.cjs` | 手机篮球/足球原有触控回归 |
| `tests/v6_regression_test.cjs` | 原校园印记/墙体/F/M/Esc/环校一圈回归 |
| `tests/zombie_stress_test.cjs` | 45.5 s 丧尸潮压力：平均 59.8 FPS、0 错误 |
| `tests/zombie_final_shots.cjs` | 生成交付截图 |

> 测试脚本默认 Windows Edge 路径，其他系统请改 `executablePath`；运行前建 `shots_work/`。全量自动化中部分场景用 `window.__game.zombies.debug.*` 提供确定性前置条件，真实鼠标/键盘/触屏输入另行验证。

详细数据与边界说明见 **[docs/功能测试报告.md](docs/功能测试报告.md)**。

---

## ⚠️ 素材与许可

- **源代码、测试与文档：MIT License**，见 [LICENSE](LICENSE)。
- `Xuefu.glb`、`aerial.png` 为原有校园模型与航拍底图，维护者确认可随仓库公开；商业使用请核实学校/原始素材权利人的授权。详见 [ASSETS-NOTICE.md](ASSETS-NOTICE.md)。
- 丧尸、枪械、投掷物、爆炸粒子、UI 与音效均为本项目运行时程序生成，无外部美术/音频素材。

## 🙏 致谢

- 原《学府校区·第一人称探索》系列的校园模型、建筑布局与探索玩法。
- Three.js、esbuild、sharp、Playwright Core 等开源工具。

---

**版本：** v6.0.0（丧尸危机） · 2026-12-22  
**上一版：** [实景五版 v5.0.0 Release](../../releases/tag/v5.0.0)（同一仓库历史中保留）
