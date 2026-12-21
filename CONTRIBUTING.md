# 参与贡献

感谢你愿意让这个校园世界更真实、更好玩。

## 开发环境

- Node.js ≥ 20，`npm install`
- 新版 Edge / Chrome（WebGL 2）用于本地测试
- 构建：`node build.cjs` → 重新生成 `学府校区·第一人称探索·实景五版.html`

## 提交前

1. 尽量保持改动聚焦；不要移动第四版已校正的建筑、地形、玩家碰撞体与室内布局。
2. 球类碰撞必须保持独立，不得向玩家 `colliders` 添加条目。
3. 手动改完源码后重新构建并至少运行：
   ```bash
   mkdir shots_work   # PowerShell: New-Item -ItemType Directory -Force shots_work
   node tests/test_all_hoops.cjs
   node tests/manual_rebound_test.cjs
   node tests/regression_test.cjs
   node tests/touch_help_test.cjs
   ```
   测试脚本默认使用 Windows 的 Edge 路径；其他系统请先修改脚本首部的 `executablePath`。
4. 在 PR 中说明改动点、测试结果；涉及 UI 的改动附上截图。
5. 新增素材必须确认有再分发权利，并在 `ASSETS-NOTICE.md` 登记。

## Issue

- Bug 反馈请附：浏览器、电脑/手机、复现步骤、实际结果、控制台错误（如有）。
- 功能建议请说明使用场景，例如“某个球场/某个教学区域希望增加什么互动”。
- 素材授权问题请直接联系维护者，不要在公开 Issue 中粘贴个人隐私信息。

## 提交信息建议

使用简短清晰的 Conventional Commits 风格，例如：

- `feat(sports): add free-throw drill`
- `fix(basketball): keep rebounding ball pickable after score`
- `docs(readme): update screenshots`
