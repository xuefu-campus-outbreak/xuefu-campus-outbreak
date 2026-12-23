# 泉外丧尸危机 · Android APK 壳

这是一个最小的 Android 离线 WebView 壳，用系统 WebView 加载仓库根目录的最终单文件：

- 包名：`com.xuefu.outbreak`
- 应用名：`泉外丧尸危机`
- versionName `8.0.1` / versionCode `80001`
- minSdk 24（Android 7.0）/ targetSdk 34
- `sensorLandscape` 强制横屏；沉浸式全屏；保持屏幕常亮
- 不申请任何权限（**无 INTERNET**）；本地 `file:///android_asset/index.html`；完全离线
- 系统返回键：游戏进行中 → 调 `__game.pause()` 打开暂停菜单；暂停/标题页再按 → 退出
- WebView：JS / DOM Storage / 文件访问 / 禁止缩放 / 禁用长按选择 / 硬件加速 / `LOAD_NO_CACHE`

## 目录

```
android/
├─ AndroidManifest.xml
├─ src/com/xuefu/outbreak/MainActivity.java
├─ res/values/strings.xml, styles.xml
├─ res/mipmap-*/ic_launcher.png
├─ icon.svg / icon-512.png
└─ README.md
```

`assets/index.html` 不重复提交：构建前从仓库根目录复制 `学府校区·丧尸危机·实景重制版.html` 到 `android/assets/index.html`。APK 内的 HTML 即网页成品，SHA-256 必须一致。

## 本地构建（无需 Gradle）

开发时使用：JDK 17（Temurin 17.0.21）、Android SDK Platform 34、build-tools 34.0.0、Windows PowerShell 7 + 7-Zip。下面是实际采用的等价命令（Path 用本机路径）：

```powershell
$repo   = (Resolve-Path '..').Path
$sdk    = 'C:\Android\sdk'                 # 含 platforms\android-34、build-tools\34.0.0
$jdk    = 'C:\Program Files\Eclipse Adoptium\jdk-17'
$bt     = Join-Path $sdk 'build-tools\34.0.0'
$jar    = Join-Path $sdk 'platforms\android-34\android.jar'
$env:JAVA_HOME = $jdk
$env:Path = "$jdk\bin;$bt;$env:Path"

# 0) 准备资产与目录（在 android/ 下执行）
New-Item -ItemType Directory -Force assets, compiled, gen, classes, dexout, build | Out-Null
Copy-Item (Join-Path $repo '学府校区·丧尸危机·实景重制版.html') assets\index.html -Force

# 1) 编译 Android 资源（mipmap + values）
aapt2 compile --dir res -o compiled\res.zip

# 2) 链接资源 + 打包 assets，生成 R.java 与基础 APK
aapt2 link -o build\base-unsigned.apk -I $jar --manifest AndroidManifest.xml `
  --java gen -A assets --auto-add-overlay compiled\res.zip

# 3) 编译 Java（--release 8，d8 兼容）
javac --release 8 -encoding UTF-8 -classpath $jar -d classes `
  gen\com\xuefu\outbreak\R.java src\com\xuefu\outbreak\MainActivity.java

# 4) 打成 classes.jar → d8 生成 classes.dex
Push-Location classes; jar cf ..\classes.jar .; Pop-Location
d8 --release --lib $jar --min-api 24 --output dexout classes.jar

# 5) 把 classes.dex 放到 APK 根目录（7-Zip；或任意 zip 工具）
Copy-Item build\base-unsigned.apk build\base-with-dex.apk -Force
Push-Location dexout; & 'C:\Program Files\7-Zip\7z.exe' a -tzip ..\build\base-with-dex.apk classes.dex; Pop-Location

# 6) 对齐 + 签名（需自备 keystore；本仓库未提交私钥）
zipalign -f -p 4 build\base-with-dex.apk build\aligned.apk
keytool -genkeypair -keystore build\release.keystore -alias quanwai -keyalg RSA -keysize 2048 `
  -validity 10000 -storepass '你的密码' -keypass '你的密码' `
  -dname 'CN=Quanwai Outbreak, OU=Game, O=Xuefu Campus Outbreak, L=Quanzhou, ST=Fujian, C=CN'
apksigner sign --ks build\release.keystore --ks-key-alias quanwai `
  --ks-pass 'pass:你的密码' --key-pass 'pass:你的密码' `
  --out ..\downloads\quanwai-outbreak-v8.0.1.apk build\aligned.apk

# 7) 验证
apksigner verify --verbose --print-certs ..\downloads\quanwai-outbreak-v8.0.1.apk
aapt dump badging ..\downloads\quanwai-outbreak-v8.0.1.apk
zipalign -c -v 4 ..\downloads\quanwai-outbreak-v8.0.1.apk
```

`build.cjs` 只负责网页单文件；Android 壳与网页成品无编译耦合，改网页后重新复制 `assets\index.html` 并重签 APK 即可。

## Release v8.0.1 的签名信息

- APK：`downloads/quanwai-outbreak-v8.0.1.apk`（10,290,058 字节；SHA-256 `13F374155B5651FE21457BAF29105714A16B00E3F75316796206BC9AFCD4E31A`）
- 自签证书：`CN=Quanwai Outbreak, OU=Game, O=Xuefu Campus Outbreak, L=Quanzhou, ST=Fujian, C=CN`
- 证书 SHA-256：`D6:FE:91:EB:0C:96:4D:B9:DD:A8:79:BE:7A:42:01:AC:D0:89:F2:80:A4:8D:93:9C:B8:5C:14:0E:AD:B7:56:9`
- APK Signature Scheme v2 ✅ / v3 ✅（minSdk 24，无需 v1）
- 签名私钥不随仓库公开；如果你自行构建，请使用自己的 keystore，因此安装时会与 Release 包签名不同（需要先卸载旧包再安装）。
- 本环境无 Android 真机/模拟器，Release 只做了 `aapt` / `apksigner` / `zipalign` / 包内 HTML 哈希校验；真机安装、系统 WebView 渲染与返回键请在 Android 7.0+ 设备上复测。若 WebView 过旧，请先在应用商店更新「Android System WebView」。
