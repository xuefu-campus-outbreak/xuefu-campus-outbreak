# 素材与第三方权利说明

## 代码、文档、测试与自绘内容

除另有说明外，本仓库的源代码（`*.js`、`*.css`、`build.cjs`、`game_shell.html`、`tests/`、`android/` 壳源码等）、文档与自绘图标/界面采用根目录 [LICENSE](LICENSE) 中的 **MIT License**。

## 校园模型与航拍底图

以下文件来自原《学府校区·第一人称探索》项目的校园实景资料，**不是由本仓库代码从零生成**：

| 文件 | 说明 |
|---|---|
| `Xuefu.glb` | 根据实拍校正的校园 3D 几何（v8.0.0 使用 `@gltf-transform/cli` + meshoptimizer 压缩量化后为 **8,663,116 字节**，原未压缩约 39,842,888 字节；节点名称、24,818 项碰撞盒与原版一致）。运行时由 Three.js GLTFLoader + MeshoptDecoder 解码。 |
| `aerial.png` | 校园鸟瞰底图（构建时转 1200×1240 WebP 并内嵌，同时用于小地图/大地图；12.39 MB） |
| `docs/` 中的校园名称、地标、建筑描述 | 对原项目的说明性引用 |
| `docs/screenshots/*.webp`、`android/icon.svg` 等 | 由本仓库成品截图或自绘生成；包含从模型渲染的校园画面 |

项目维护者在开源前已确认：上述模型与航拍底图可以随本仓库公开再分发。它们的原始著作权 / 素材权利仍归原权利人所有，不因本仓库的 MIT 代码许可而改变；如需将其单独用于商业项目或再发布，请自行核实学校及原始素材权利人的授权。

> v8.0.0 的 `Xuefu.glb` 为原 40 MB 模型的量化 + meshopt 版本，未改变节点结构、名称与碰撞盒；原未压缩几何未随仓库重复提交，保存在维护者本地备份中。

## 程序生成内容

以下内容由本仓库代码在运行时程序生成，不包含第三方版权素材：

- 球类贴图（Canvas 绘制）、篮球/足球网格、篮网、球门/球网、守门员、瞄准轨迹、动态 LED 灯珠着色器；
- 全部 WebAudio 合成音效；
- 运动 HUD、运动面板、手机触屏操作指南的界面图标与样式；
- 丧尸、枪械、投掷物、拾取物等程序模型与贴花（部分基于本项目原有代码）；
- Android 应用图标 `android/icon.svg` 与 `android/icon-512.png`（本项目自绘：标题字 + 金色圆环）；
- 下载页 `download.html`、标题页与界面 CSS。

## 依赖

- 运行时：Three.js 0.180.0（MIT），内嵌构建；`MeshoptDecoder` 来自 three 的 addons（meshoptimizer，MIT）。
- 构建依赖：`esbuild` 0.28.2、`sharp` 0.35.6、`playwright-core` 1.56.1；模型压缩用 `@gltf-transform/cli` 4.5.1（仅开发时使用，不随运行时分发）。
- Android：JDK 17、Android SDK Platform 34、build-tools 34.0.0（`aapt2`、`d8`、`zipalign`、`apksigner`），系统 WebView；包内不包含第三方原生库或网络 SDK。
- 各依赖遵循各自的开源许可；`package-lock.json` 记录本构建使用的精确版本。

## 平台名称

「Android」为 Google LLC 的商标；其他平台或项目名称属于其各自权利人。本项目与福建泉州外国语学校官方无隶属关系，仅为校园题材的同人创作。
