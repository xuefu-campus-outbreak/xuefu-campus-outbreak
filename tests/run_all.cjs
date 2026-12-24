#!/usr/bin/env node
/**
 * 泉外丧尸危机 v8.0.0 — 功能/回归测试总入口
 * 用法：在仓库根目录执行 `npm test`（或 node tests/run_all.cjs）
 * 注意：需要已构建的 学府校区·丧尸危机·实景重制版.html 与 npm install 依赖。
 * 默认使用 Edge；设置环境变量 EDGE_PATH 可指向 Chrome/Edge。
 * 压力测试不在默认列表：npm run test:stress。
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
fs.mkdirSync(path.join(root, 'shots_work'), { recursive: true });
process.chdir(root);

const tests = [
  ['v9_features_test.cjs', '标题/双入口/横屏/坤子/远刷/ADS/受击方向/击杀播报'],
  ['v10_pause_return_test.cjs', '暂停返回主菜单/重开/手机优化/辅助瞄准'],
  ['v8_ui_test.cjs', '战斗 vs 安全漫游界面分离/通关'],
  ['v8_loot_test.cjs', '随机装备 10 轮'],
  ['v8_wave_fat_test.cjs', '第 4/5 波胖子名额'],
  ['v8_fat_test.cjs', '中/大胖子模型、戴字与受击'],
  ['zombie_core_test.cjs', '枪械核心、爆头、连发、换弹、撬棍'],
  ['zombie_modes_test.cjs', '手榴弹/啤酒瓶/五波通关/死亡重试'],
  ['zombie_ai_test.cjs', '丧尸 AI 追踪、近战与暂停'],
  ['zombie_pickup_test.cjs', '七类拾取'],
  ['v8_route_test.cjs', '路线绕障、战斗禁用运动'],
  ['sports_v7_test.cjs', '球类 376 项回归'],
  ['v6_regression_test.cjs', '校园探索与环校回归'],
  ['room_test.cjs', '教室回归'],
  ['led_play_test.cjs', 'LED 回归'],
  ['v8_mobile_sports_test.cjs', '手机横屏安全漫游篮球'],
  ['v9_mobile_combat_test.cjs', '手机横屏战斗触屏'],
  ['v17_quality_default_probe.cjs', '原画质默认验证（手机默认全高画质 / 原始 GLB）'],
  ['v19_mobile_load_test.cjs', '手机首屏加载（拆分资源/缓存/gzip 兼容）'],
  ['v20_stage_flag_test.cjs', '德文广场主席台/两侧台阶/南侧旗杆'],
  ['v21_north_continuous_test.cjs', '北庭连续教室/两端楼梯/外廊贯通'],
  ['v22_road_21345_test.cjs', '21345 路段：照片墙/绿玻璃雨棚/圆柱柱廊/跑道净空'],
  ['v23_entry_b692_test.cjs', '入校 b692：去橙色牌坊/红砖白条塔/教师风采墙/日新楼'],
  ['v24_rear_field_test.cjs', '后操场 2m 抬高/楼梯/外场篮筐随高/灰格栅场馆与红标语'],
  ['v25_court_facade_test.cjs', '回字楼内院红褐竖肋立面与内院球场'],
  ['v26_settings_touch_test.cjs', '设置：原画质/流畅画质、音量/静音、触屏键位自定义与防重叠'],
  ['v27_christmas_test.cjs', '圣诞特别版：独立文件/飘雪/祝福，不污染主版本'],
  ['v28_menu_snow_test.cjs', '主菜单落雪：可见飘雪、不挡点击、圣诞版不重复叠加'],
];

const results = [];
for (const [file, label] of tests) {
  process.stdout.write(`\n=== [${results.length + 1}/${tests.length}] ${file} — ${label} ===\n`);
  const t = Date.now();
  const r = spawnSync(process.execPath, [path.join('tests', file)], { cwd: root, stdio: 'inherit', env: process.env });
  results.push({ file, label, ok: r.status === 0, ms: Date.now() - t });
}

console.log('\n================ 测试汇总 ================');
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.file}  (${(r.ms / 1000).toFixed(1)}s)`);
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} 通过。`);
if (failed.length) {
  console.error('失败：' + failed.map(f => f.file).join(', '));
  process.exit(1);
}
console.log('提示：压力测试请单独执行 npm run test:stress（约 45 秒）。');
