# 参与贡献

感谢你愿意让学府的感染潮更紧张、更快、更好玩。

## 开发环境

- Node.js ≥ 20，`npm install`
- 新版 Edge / Chrome（WebGL 2）用于本地测试；默认读取 Windows Edge 路径，其他系统请设置 `EDGE_PATH`
- 构建：`npm run build` → 生成 `学府校区·丧尸危机·实景重制版.html`
- Android 壳源码在 `android/`（见其 README）；网页端改动不需要构建 Android 就能运行

## 提交前

1. 保持改动聚焦；不要破坏已校正的地形、玩家碰撞体与室内布局。
2. 球类 / 丧尸碰撞独立，不得向玩家 `colliders` 添加条目。
3. 修改后重新构建，至少运行：

   ```bash
   npm test                 # 17 个功能/回归脚本
   npm run test:stress      # 改到丧尸/渲染/性能时
   ```

   测试默认使用 Windows Edge，其他浏览器请设置 `EDGE_PATH`；测试为真实 WebGL 2 headless，需要 GPU 或可用的软件渲染。
4. 若改动 GLB、模型或构建流程，请重新跑 `tests/v12_stage_probe.cjs` 并更新性能说明；不要直接提交未压缩的 40 MB GLB。
5. UI 改动请附截图（`docs/screenshots` 使用 WebP）；APK 壳改动需在真实 Android 设备上验证安装、启动、横屏与返回键（并注明设备与 Android/WebView 版本）。
6. 新增素材需确认有再分发权利，并在 `ASSETS-NOTICE.md` 登记。
7. PR 中说明改动、测试结果与已知边界。

## Issue

- Bug 反馈请附：设备 / 系统、浏览器或 APK 版本、复现步骤、实际结果、控制台错误 / 截图。
- 手机问题请注明横竖屏、机型、Android 版本与 Android System WebView 版本。
- 请勿在公开 Issue 发密码、token 或个人隐私。

## 提交信息建议

- `feat(zombie): add new weapon pickup`
- `fix(mobile): keep touch guide button above controls`
- `perf(web): shrink embedded model with meshopt`
- `docs(readme): update screenshots`
