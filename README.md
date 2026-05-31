# 德芙在呢

基于 Electron + HTML / CSS / JS 的透明悬浮桌宠 App。德芙是一只甜美的美短起司矮脚妹妹，应用会在桌面上展示本地透明 WebM/GIF/视频素材，并通过控制面板实时调整素材、互动按钮、随机回应、闲置消息和显示大小。

## 功能

- 透明无边框悬浮桌宠窗口，始终置顶并跳过任务栏。
- 首次启动会展示简约占位形象，并引导打开控制面板上传或切换素材。
- 支持拖动位置、单击互动、悬停显示互动按钮。
- 支持右键桌宠或点击齿轮按钮打开控制面板。
- 控制面板支持素材上传、切换、删除，兼容 `webp`、`webm`、`mp4`、`mov`、`gif`。
- 已内置 `assets/cat` 里的德芙动作素材，首次安装后会自动导入到本地数据目录。
- 支持自定义互动按钮、随机回应文案、闲置自动消息和显示大小。
- 默认开机自动启动，可在控制面板中关闭或重新开启。
- 闲置动作按猫咪习性编排，会在睡觉、舔毛、观察、伸懒腰、玩耍等行为间保持连续性。
- 所有配置和素材都保存在本地，离线可用，修改后无需重启即可生效。
- Windows 托盘常驻图标，右键可打开控制面板、显示/隐藏德芙或退出。

## 开发运行

```bash
npm install
npm start
```

如果 Electron 下载失败，可以使用国内镜像后重试：

```powershell
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
$env:ELECTRON_BUILDER_BINARIES_MIRROR="https://npmmirror.com/mirrors/electron-builder-binaries/"
npm install
```

## 一键打包 EXE

生成 Windows 安装包：

```powershell
npm run build:exe
```

跳过依赖安装直接打包：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-exe.ps1 -SkipInstall
```

输出文件：

```text
dist/德芙在呢-Setup.exe
```

安装包基于 NSIS，安装后会创建桌面快捷方式和开始菜单快捷方式，并写入 Windows 卸载注册表项。应用名显示为“德芙在呢”，内部当前版本为 `v0`，不会在安装包文件名、快捷方式或卸载列表里展示版本号。

## 覆盖升级

`appId` 固定为 `com.desktop-pet.dove`，包名固定为 `dove-desktop-pet`。因此后续从 v0 升级到 v1 时，只要继续沿用这两个值，用户直接运行新版安装包即可自动识别旧安装位置并覆盖安装。

覆盖升级默认保留用户已有素材和配置；正常卸载会清理安装目录、快捷方式、卸载注册表项和本地应用数据目录。

## 数字签名

项目包含自签名代码签名证书生成脚本：

```powershell
npm run cert:generate
```

默认生成：

```text
certs/xzf-code-signing.pfx
certs/xzf-code-signing.cer
```

打包脚本会自动使用 `certs/xzf-code-signing.pfx` 给主程序、卸载器和安装包签名。该证书作者为 `xzf`，属于自签名证书；如果要让其他电脑完全信任，需要把 `.cer` 安装到受信任证书存储，或替换为正式 CA / EV / OV 代码签名证书。

## 透明视频建议

Electron/Chromium 对 `MP4 + HEVC Alpha` 的透明通道支持不稳定。建议使用 `WebM VP9 + Alpha`，当前内置素材也按这个格式准备。

如果素材本身带真实 alpha 通道，优先使用真实 alpha 转换：

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\convert-alpha-video-to-webm.ps1 -InputPath "C:\Users\xzfffff\Videos\5月29日.mov" -OutputPath "C:\Users\xzfffff\Videos\desktop-pet-webm\5月29日.alpha.webm"
```

批量转换整个目录：

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\convert-alpha-folder-to-webm.ps1 -InputDir "C:\Users\xzfffff\Downloads\成品"
```

黑底抠像会把宠物身上的纯黑区域也误处理成透明，不适合黑色毛发、黑色眼睛等素材。

## 文件结构

```text
package.json                 Electron 依赖、打包配置和脚本
main.js                      主进程：窗口、托盘、配置、素材导入和本地存储
pet.html                     透明悬浮桌宠窗口
panel.html                   后台控制面板
assets/cat/                  内置德芙动作素材
build/face.ico               Windows 应用图标
build/installer.nsh          NSIS 安装/卸载补充脚本
scripts/build-exe.ps1        一键打包脚本
scripts/generate-dove-icon.ps1
scripts/generate-code-sign-cert.ps1
tools/                       透明视频转换和素材导入脚本
README.md                    项目说明
```

## 本地数据

应用数据位于 Electron 的 `app.getPath('userData')` 目录，当前主要是：

- `config.json`：保存显示大小、位置、素材列表、互动按钮和文案。
- `media/`：保存用户上传后复制进来的素材文件。

卸载“德芙在呢”时会清理对应的本地应用数据目录。
