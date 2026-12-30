# 纽约六十七学校 · Android APK 壳（v8.8.13 · 双版本切换）

最小 Android 离线 WebView 壳：系统 WebView 加载 APK 内 `assets/` 的离线页面，不需要联网。

- 包名：`com.xuefu.outbreak`（保留旧包名以覆盖升级）
- 应用名：`纽约六十七学校`
- versionName **8.8.13** / versionCode **881300**
- minSdk 24（Android 7.0）/ targetSdk 34 / `sensorLandscape` 强制横屏 / 沉浸式全屏 / 保持屏幕常亮
- 不申请任何权限（**无 INTERNET / 无任何权限**）
- 返回键：游戏中 → `__game.pause()` 打开暂停；暂停/标题页再按 → 退出
- WebView：JS / DOM Storage / 文件访问 / 禁止缩放 / 禁止长按选择 / 硬件加速 / `LOAD_NO_CACHE`
- 启动图标由 `android/icon.svg` 生成，资源目录含 mdpi / hdpi / xhdpi / xxhdpi / xxxhdpi 五种密度；图标文字为“纽约 / 六十七 / 学校 / NEW YORK 67 SCHOOL”。

## v8.8.13 的 assets

APK 的 `assets/` 放三份自包含 HTML；`MainActivity` 只 `loadUrl("file:///android_asset/index.html")`。内置普通版与 2027 元旦特别版，不含圣诞版：

| assets 文件 | 内容 | 字节 | SHA-256 |
|---|---|---:|---|
| `index.html` | 版本选择页（普通版 / 2027 元旦特别版两张卡片） | 9,705 | `2cfd60702be342a06c56225c0ed2b594ea5f0c799790df41c4978f6c08570e2a` |
| `normal.html` | 普通版 v8.8.13 + 自由放车 + 角色衣橱 + 指南在设置 + 「⇄ 切换版本」 | 8,350,055 | `037926cbe4e3fe6600c09517cf0669180ff2ac54e181bb678ce8f53353cfd217` |
| `newyear.html` | 2027 元旦特别版 v8.8.13 + 载具/衣橱/指南在设置 + 载具按键优先 + 「⇄ 切换版本」 | 8,611,970 | `d06b1115f630320b13d46cf9648db6943f8fb136c8cf6e748ff4ffc1fbb0d93d` |

- 选择页来源：`android/apk_chooser.html`（复制为 `assets/index.html`）。
- `android/make_apk_v8813_assets.cjs` 从仓库根目录的 `index.html`（普通版）与 `newyear.html`（元旦版）出发，注入仅 APK 使用的「⇄ 切换版本」按钮（`#apkSwitchEdition`，位于 `#start` 主菜单；点击返回 `index.html`），并准备 staging（`android/build/staging_v8813`，被 `.gitignore` 忽略）。
- 选择页含新主标题、v8.8.13 功能说明和免责声明；选择页与资产页面均保留 `linjialiang` 的不可见 HTML/CSS/JS 标识，未重写。
- `AndroidManifest.xml`、`res/values/strings.xml` 继续保留 `linjialiang` 作者元数据；版本已更新为 881300 / 8.8.13，应用标签为“纽约六十七学校”。
- 两版页面导航均为 `file:///android_asset/` 相对路径，无网络 / 无 JS Bridge；页面自包含。
- 隐藏作者标识：`assets/index.html` 10 处、`normal.html` 13 处、`newyear.html` 13 处；作者标识原样保留。

## v8.8.13 的内容

- **自由放车**：`I` 放车 / 地图「放置载具」、`E` 确认并上车、`C` 跟车/车头视角、`1–5` 换挡、`Shift` 加速、`空格` 抬头、`L` 车灯、`E/I` 下车；砖柱遮挡自动拉近镜头。车侧标识改为虚构的“六七 / LIUQI”。
- **角色衣橱**：主菜单左上 / 暂停菜单进入；形象 / 发型 / 五官 / 穿搭均可选并保存到本机，重开恢复；英文装饰为 “NEW YORK 67 / AVATAR”。
- **操作指南移入设置**：触屏 HUD 不再显示「指南」，自定义键位画布不再包含指南项；设置面板顶部新增「查看操作指南」。指南浮层位于设置之上，关闭后返回设置并保持暂停。
- **元旦兼容**：载具按键在车旁/放车/骑行时优先于烟花互动；骑行或放车时隐藏烟花 Dock、提示与 Toast，下车恢复。
- **保留全部旧功能**：普通版同步全部设置（灵敏度 / FOV / 视野加载范围 / 触屏键位大小 / 尸潮上限 / 无限模式 / 60 秒倒计时与跳过 / 通关继续无限）；隐藏「冒烟」事件与 3D 浮空香烟（17 个网格）；跑跳互斥；2027 新年装饰 / 夜景 / 烟花会 / 无限尸潮。
- 应用标签、启动图标、选择页与页面标题全部使用新名称；APK 文件名改为 `newyork67-outbreak-v8.8.13.apk`；包名与签名证书不变。

## 本地构建（v8.8.13 APK）

工具：JDK 17、Android SDK Platform 34、build-tools 34.0.0、7-Zip、原 release keystore（本地私有，不在仓库）。示例：

```powershell
# 0) 资产 staging：从仓库根目录生成 android/build/staging_v8813
node android/make_apk_v8813_assets.cjs
Push-Location android/build/staging_v8813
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
& "$bt\apksigner.bat" sign --ks <keystore> --ks-key-alias <alias> --ks-pass pass:<password> --key-pass pass:<password> --out build\newyork67-outbreak-v8.8.13.apk build\aligned.apk
# 5) 验证
& "$bt\apksigner.bat" verify --verbose --print-certs build\newyork67-outbreak-v8.8.13.apk
& "$bt\aapt2.exe" dump badging build\newyork67-outbreak-v8.8.13.apk
& "$bt\zipalign.exe" -c -p 4 build\newyork67-outbreak-v8.8.13.apk
Pop-Location
```

## v8.8.13 APK 结果

- `downloads/newyork67-outbreak-v8.8.13.apk`：**7,934,987 字节**；SHA-256 `611766b3b139113abe75959932d1ac481df18bb5bb0344de4693e2a9336f4319`
- versionName 8.8.13 / versionCode 881300；package `com.xuefu.outbreak`；minSdk 24 / targetSdk 34；应用标签 `纽约六十七学校`；无任何权限（无 INTERNET）
- 签名：APK Signature Scheme **v2 + v3**；证书 SHA-256 `D6:FE:91:EB:0C:96:4D:B9:DD:A8:79:BE:7A:42:01:AC:D0:89:F2:80:A4:8D:93:9C:B8:5C:14:00:EA:DB:75:69`（与 v8.1.7 / v8.6.0 / v8.8.5 / v8.8.9 同证书，可直接覆盖安装）
- `zipalign -c -p 4` 通过；包内三个 HTML 与 staging 逐字节一致；`aapt2 dump permissions` 只有包名行；Manifest 仍含 `xuefu.origin.author=linjialiang`
- 启动图标已换新；`aapt2 dump badging` 显示应用标签与版本；无 INTERNET / 无危险权限
- 选择页桌面 + 手机往返、指南在设置（桌面/手机）、包内两版冒烟、普通版设置 18/18、自由放车/骑行/衣橱与元旦夜景均由页面回归覆盖；最终结果见仓库根目录 README
- **未做 Android 真机/模拟器安装测试**：请用 Android 7.0+ 实机复测安装、双版本选择/切换与系统 WebView 渲染。
