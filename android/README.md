# 泉外丧尸危机 · Android APK 壳（v8.8.9 · 双版本切换）

最小 Android 离线 WebView 壳：系统 WebView 加载 APK 内 `assets/` 的离线页面，不需要联网。

- 包名：`com.xuefu.outbreak`
- 应用名：`泉外丧尸危机`
- versionName **8.8.9** / versionCode **88900**
- minSdk 24（Android 7.0）/ targetSdk 34 / `sensorLandscape` 强制横屏 / 沉浸式全屏 / 保持屏幕常亮
- 不申请任何权限（**无 INTERNET**）
- 返回键：游戏中 → `__game.pause()` 打开暂停；暂停/标题页再按 → 退出
- WebView：JS / DOM Storage / 文件访问 / 禁止缩放 / 禁用长按选择 / 硬件加速 / `LOAD_NO_CACHE`

## v8.8.9 的 assets

APK 的 `assets/` 放三份自包含 HTML；`MainActivity` 仍然只 `loadUrl("file:///android_asset/index.html")`。本次 APK 只内置普通版与 2027 元旦特别版，**不含圣诞版**：

| assets 文件 | 内容 | 字节 | SHA-256 |
|---|---|---:|---|
| `index.html` | 版本选择页（普通版 / 2027 元旦特别版两张卡片） | 7,071 | `cbbff471f68b08ba8e11ba78ecab9c60b83a28bba9e04f692165238a47028204` |
| `normal.html` | 普通版 v8.8.9 + 设置同步 + 隐藏冒烟 + 跑跳互斥 + 「⇄ 切换版本」按钮 | 4,592,802 | `ca6afbc5bab086aa7ef9bc861d10f97ff4c025363f5b1bac45a887536050e0d1` |
| `newyear.html` | 2027 元旦特别版 v8.8.9 + 设置 + 隐藏冒烟 + 跑跳互斥 + 「⇄ 切换版本」按钮 | 4,900,111 | `ffaa326f20a113ebea72386370f9e5c9507efbb63c745372e9a039b53668056e` |

- 选择页来源：`android/apk_chooser.html`（复制为 `assets/index.html`）。
- `android/make_apk_v889_assets.cjs` 从仓库根目录的 `index.html`（普通版）与 `newyear.html`（元旦版）出发，把「⇄ 切换版本」按钮注入两个成品页面（button id `apkSwitchEdition`，只在 `#start` 主菜单显示；点击 `location.href='index.html'` 返回选择页），并准备 staging（`android/build/staging_v889`，被 `.gitignore` 忽略）。
- 两个版本的主菜单左下角有「⇄ 切换版本」；游戏里先暂停 → 返回主菜单即可切换。
- 页面导航全部是 `file:///android_asset/` 相对路径，无需网络 / JS Bridge。
- 选择页与切换按钮用 Playwright（桌面 + 844×390 触屏）走过 file:// 往返，0 报错。

## v8.8.9 的内容

- 普通版同步元旦版的全部设置：灵敏度 / FOV / 视野加载范围 / 触屏键位大小 / 尸潮上限 / 无限模式 / 60 秒倒计时与 G 跳过 / 通关继续无限提示；设置存 `xuefu-extra-settings-v1`。
- 两版都带隐藏「冒烟」：进入东北弯道·双层卫生间一层最后一间杂物间并从里面关门 0.45 秒后触发；3D 浮空香烟（17 个网格，无手、无 2D 卡通香烟）；22 秒自动消失。
- 两版都修复跑跳互斥：冲刺中按跳跃无效；空中不能进入冲刺；落地恢复冲刺。
- 新基底为 v8.8.9 校门双斑马线；元旦版保留新年装饰 / 夜景 / 烟花会 / 无限尸潮。
- 测试结果与截图说明见仓库 [docs/v8.8.9更新说明.md](../docs/v8.8.9更新说明.md)。

## 本地构建（v8.8.9 APK）

工具：JDK 17、Android SDK Platform 34、build-tools 34.0.0、7-Zip、原 release keystore（本地私有，不在仓库）。示例：

```powershell
# 0) 资产 staging：从仓库根目录生成 android/build/staging_v889
node android/make_apk_v889_assets.cjs
Push-Location android/build/staging_v889
$jdk = '<JDK17 路径>'
$sdk = '<Android SDK 路径>'
$bt  = Join-Path $sdk 'build-tools\34.0.0'
$jar = Join-Path $sdk 'platforms\android-34\android.jar'
$env:JAVA_HOME = $jdk; $env:Path = "$jdk\bin;$bt;$env:Path"
# 1) 资源
& "$bt\aapt2.exe" compile --dir res -o compiled\res.zip
& "$bt\aapt2.exe" link -o build\base-unsigned.apk -I $jar --manifest AndroidManifest.xml --java gen -A assets --auto-add-overlay compiled\res.zip
# 2) Java
& "$jdk\bin\javac.exe" --release 8 -encoding UTF-8 -classpath $jar -d classes gen\com\xuefu\outbreak\R.java src\com\xuefu\outbreak\MainActivity.java
Push-Location classes; & "$jdk\bin\jar.exe" cf ..\classes.jar .; Pop-Location
d8.bat --release --lib "$jar" --min-api 24 --output dexout classes.jar
# 3) dex 放入 APK（APK 是 zip，7-Zip 需要 -tzip）
Copy-Item build\base-unsigned.apk build\base-with-dex.apk -Force
Push-Location dexout; & 'C:\Program Files\7-Zip\7z.exe' a -tzip ..\build\base-with-dex.apk classes.dex; Pop-Location
# 4) 对齐 + 签名
& "$bt\zipalign.exe" -f -p 4 build\base-with-dex.apk build\aligned.apk
& "$bt\apksigner.bat" sign --ks <keystore> --ks-key-alias <alias> --ks-pass pass:<password> --key-pass pass:<password> --out build\quanwai-outbreak-v8.8.9.apk build\aligned.apk
# 5) 验证
& "$bt\apksigner.bat" verify --verbose --print-certs build\quanwai-outbreak-v8.8.9.apk
& "$bt\aapt2.exe" dump badging build\quanwai-outbreak-v8.8.9.apk
& "$bt\zipalign.exe" -c -p 4 build\quanwai-outbreak-v8.8.9.apk
Pop-Location
```

## v8.8.9 APK 结果

- `downloads/quanwai-outbreak-v8.8.9.apk`：**5,645,323 字节**；SHA-256 `728eea4a82ff6f1ee0d07c3269bcd9b5cb8559bbdbd8fd39ad1f97d89fc16c5b`
- versionName 8.8.9 / versionCode 88900；package `com.xuefu.outbreak`；minSdk 24 / targetSdk 34；无任何权限（无 INTERNET）
- 签名：APK Signature Scheme **v2 ✅ + v3 ✅**；证书 SHA-256 `D6:FE:91:EB:0C:96:4D:B9:DD:A8:79:BE:7A:42:01:AC:D0:89:F2:80:A4:8D:93:9C:B8:5C:14:00:EA:DB:75:69`（与 v8.1.7 / v8.6.0 / v8.8.5 同证书，可直接覆盖安装）
- 包内 assets 3 个 HTML 与 staging 哈希逐字节一致；`zipalign -c -p 4` 通过；`aapt2 dump permissions` 只有包名行
- 测试：APK 选择页桌面/手机往返 0 报错；`normal.html` / `newyear.html` 隐藏触发、3D 浮空香烟、烟雾与跑跳互斥通过；`normal.html` 设置同步 18/18 通过；0 pageerror
- **无 Android 真机/模拟器**：未做真机安装测试；请用 Android 7.0+ 实机复测安装、双版本选择/切换与系统 WebView 渲染。
