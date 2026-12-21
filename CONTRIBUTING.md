# 参与贡献

感谢你愿意让守夜校园更紧张、更快、更好玩。

## 开发环境

- Node.js ≥ 20，`npm install`
- 新版 Edge / Chrome（WebGL 2）用于本地测试
- 构建：`node build.cjs` → 生成 `学府校区·丧尸危机.html`

## 提交前

1. 保持改动聚焦；不要破坏第四版已校正的地形、玩家碰撞体与室内布局。
2. 球类/丧尸碰撞必须独立，不得向玩家 `colliders` 添加条目。
3. 修改后重新构建，并至少运行：
   ```bash
   mkdir shots_work   # PowerShell: New-Item -ItemType Directory -Force shots_work
   node tests/zombie_core_test.cjs
   node tests/zombie_modes_test.cjs
   node tests/zombie_ai_test.cjs
   node tests/zombie_mobile_test.cjs
   node tests/v6_regression_test.cjs
   ```
   脚本默认使用 Windows 的 Edge 路径；其他系统请修改脚本首部 `executablePath`。
4. PR 中说明改动、测试结果；UI 改动请附截图。
5. 新增素材需确认有再分发权利，并在 `ASSETS-NOTICE.md` 登记。

## Issue

- Bug 反馈请附：浏览器、设备、复现步骤、实际结果、控制台错误。
- 功能建议请说明场景（如某把枪手感、某波丧尸强度、手机按键位置）。
- 请勿在公开 Issue 发密码、token 或个人隐私。

## 提交信息建议

- `feat(zombie): add new weapon pickup`
- `fix(zombie): keep survivor health after revive`
- `docs(readme): update screenshots`
