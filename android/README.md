# 泉外丧尸危机 · Android APK 壳（v8.6.0 · 双版本切换）

最小 Android 离线 WebView 壳：系统 WebView 加载 APK 内 `assets/` 的离线页面，不需要联网。

- 包名：`com.xuefu.outbreak`
- 应用名：`泉外丧尸危机`
- versionName **8.6.0** / versionCode **86000**
- minSdk 24（Android 7.0）/ targetSdk 34 / `sensorLandscape` 强制横屏 / 沉浸式全屏 / 保持屏幕常亮
- 不申请任何权限（**无 INTERNET**）
- 返回键：游戏中 → `__game.pause()` 打开暂停；暂停/标题页再按 → 退出
- WebView：JS / DOM Storage / 文件访问 / 禁止缩放 / 禁用长按选择 / 硬件加速 / `LOAD_NO_CACHE`

## v8.6.0 的「元旦特别版切换」怎么实现

APK 的 `assets/` 放三份自包含 HTML；`MainActivity` 仍然只 `loadUrl("file:///android_asset/index.html")`：

| assets 文件 | 内容 | 字节 | SHA-256 |
|---|---|---:|---|
| `index.html` | 版本选择页（普通版 / 2027 元旦特别版两张卡片） | 6,802 | `A0C24A8B90A40981862FEFE319B1BF7D9DA563CDDC72DDF462A0C25808D1389D` |
| `newyear.html` | 2027 元旦特别版 v8.6.0 + 「⇄ 切换版本」按钮 | 4,376,711 | `14A42018BBB3697AF00CD4534A8386F197AB4F6D6987D8AF62B8ADDC0DD1E23B` |
| `normal.html` | 普通版 v8.1.7 + 昼夜开关 + 「⇄ 切换版本」按钮 | 4,060,288 | `9F03153875E82EE88BB7AC1F3D12DB8BF2A0963A99B56ECE566898A6AD0375ED` |

- 选择页来源：`android/apk_chooser.html`（复制为 `assets/index.html`）。
- `android/make_apk_v86_assets.cjs` 会把「⇄ 切换版本」按钮注入两个成品页面（button id `apkSwitchEdition`，只在 `#start` 主菜单显示；点击 `location.href='index.html'` 返回选择页），并准备 staging。
- 两个版本的主菜单左下角有「⇄ 切换版本」；游戏里先暂停 → 返回主菜单即可切换。
- 页面导航全部是 `file:///android_asset/` 相对路径，无需网络 / JS Bridge。
- 选择页与切换按钮用 `android/test_apk_chooser.cjs` 在桌面与 844×390 触屏模拟下走过 file:// 往返（0 报错）。
- 参与此功能的源码：`android/make_apk_v86_assets.cjs`、`android/apk_chooser.html`、`android/test_apk_chooser.cjs`。

## 本地构建（v8.6.0 APK）

工具与 v8.1.7 相同：JDK 17、Android SDK Platform 34、build-tools 34.0.0、7-Zip、原 keystore（`quanwai-release.keystore`，别名 `quanwai`）。本环境工具位于旧工作目录：

```powershell
$jdk = 'E:\AI\2026-12-21\1-affb46ae-mp4-2-3-4\work\android-tools\jdk17'
$sdk = 'E:\AI\2026-12-21\1-affb46ae-mp4-2-3-4\work\android-tools\sdk'
$bt  = Join-Path $sdk 'build-tools\34.0.0'
$jar = Join-Path $sdk 'platforms\android-34\android.jar'
$ks  = 'E:\AI\2026-12-21\1-affb46ae-mp4-2-3-4\work\android-build\quanwai-release.keystore'
$env:JAVA_HOME = $jdk; $env:Path = "$jdk\bin;$bt;$env:Path"

# 0) staging：复制 android 的 res/src/AndroidManifest.xml；assets 放上面三个 HTML
#    生成 assets 见 make_apk_v86_assets.cjs（在本地工作目录运行）
# 1) 资源
aapt2 compile --dir res -o compiled\res.zip
aapt2 link -o build\base-unsigned.apk -I $jar --manifest AndroidManifest.xml --java gen -A assets --auto-add-overlay compiled\res.zip
# 2) Java
javac --release 8 -encoding UTF-8 -classpath $jar -d classes gen\com\xuefu\outbreak\R.java src\com\xuefu\outbreak\MainActivity.java
Push-Location classes; jar cf ..\classes.jar .; Pop-Location
d8 --release --lib $jar --min-api 24 --output dexout classes.jar
# 3) dex 放入 APK
Copy-Item build\base-unsigned.apk build\base-with-dex.apk -Force
Push-Location dexout; & 'C:\Program Files\7-Zip\7z.exe' a -tzip ..\build\base-with-dex.apk classes.dex; Pop-Location
# 4) 对齐 + 签名
zipalign -f -p 4 build\base-with-dex.apk build\aligned.apk
apksigner sign --ks $ks --ks-key-alias quanwai --ks-pass 'pass:<keystore密码>' --key-pass 'pass:<keystore密码>' --out build\quanwai-outbreak-v8.6.0.apk build\aligned.apk
# 5) 验证
apksigner verify --verbose --print-certs build\quanwai-outbreak-v8.6.0.apk
aapt dump badging build\quanwai-outbreak-v8.6.0.apk
zipalign -c -v 4 build\quanwai-outbreak-v8.6.0.apk
```

## v8.6.0 APK 结果

- `downloads/quanwai-outbreak-v8.6.0.apk`：**4,957,195 字节**；SHA-256 `E900F5820ADE13E75642164244A6125692C0FA6D92CF325D601F235202DDDB52`
- versionName 8.6.0 / versionCode 86000；package `com.xuefu.outbreak`；minSdk 24 / targetSdk 34；无 INTERNET
- 签名：APK Signature Scheme **v2 ✅ + v3 ✅**；证书 SHA-256 `D6:FE:91:EB:0C:96:4D:B9:DD:A8:79:BE:7A:42:01:AC:D0:89:F2:80:A4:8D:93:9C:B8:5C:14:00:EA:DB:75:69`（与 v8.1.7 同证书，可直接覆盖安装）
- 包内 assets 3 个 HTML 与 staging 哈希逐字节一致；`zipalign -c 4` 通过
- **无 Android 真机/模拟器**：未做真机启动测试；请用 Android 7.0+ 实机复测安装、双版本选择/切换与系统 WebView 渲染。
