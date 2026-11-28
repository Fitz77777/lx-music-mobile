# AGENTS.md

LX Music mobile app (洛雪音乐移动版): React Native 0.73 + TypeScript + Redux, Android only (Android 5+; iOS is not supported despite the `ios/` dir existing — don't touch it or expect `npm run ios` to work).

## Layout

* Entry: `index.js` → `shim.js` (Node polyfills) → `src/app.ts`.
* Screens are registered via `react-native-navigation` (native screens), not react-navigation.
* `src/` top level: `screens/`, `components/`, `store/` (Redux per-domain slices), `core/` (music/player/sync logic), `plugins/` (player, lyric, sync), `theme/`, `lang/`, `types/`.
* Path alias `@/` → `./src/*` is configured in **both** `babel.config.js` (module-resolver) and `tsconfig.json` — update both if it changes.

## Workflow

* All development happens on the `dev` branch; open PRs against `dev`, not `master`. README says new-feature PRs should start with an Issue first.
* CI on PRs to `dev`: `npm run lint` then `npm run build-test`. Match that locally before finishing work.
* No test suite exists — `npm run build-test` (Metro bundles the JS for Android) is the "does it compile" check. `test.js` at repo root is a scratch crypto playground, not a test.

## Commands

    npm ci            # install (node >= 18, pinned to v18 in .nvmrc)
    npm run lint      # eslint; use lint:fix for autofix
    npm run build-test
    npm run start     # metro; npm run sc = start with cache reset
    npm run dev       # react-native run-android --active-arch-only

There is no `typecheck` script; if needed run `npx tsc --noEmit` manually.

Gotchas:

* `"pack:android"`, `"clear"` etc. call `gradlew.bat` — **Windows-only**. On Linux/macOS run `./gradlew <task>` inside `android/` instead.
* `npm run clear:full` permanently deletes build dirs and node_modules via `git clean -fdx` (preserving only `android/keystore.properties` and `android/app/*.keystore`).
* Version and versionCode live in `package.json` (`version`, `versionCode`); `android/app/build.gradle` derives `versionName`/`versionCode` and the app id from it — change it there, not in Gradle.

## Codegen

* `npm run build:theme` regenerates the theme index after editing theme configs in `src/theme/themes/createThemes.js` (see the header comment in that file).

## Dependencies

* Several runtime deps are pinned to commits in the author's GitHub forks (`react-native-track-player`, `react-native-background-timer`, `react-native-file-system`, `react-native-local-media-metadata`). `npm ci`/the lockfile is required — don't re-resolve or "upgrade" these to upstream.
* `.ncurc.js` `reject` lists many intentionally frozen deps (react, react-native, react-native-navigation, …) — respect it when using `npx ncu`.
* `dependencies-patch.js` is a stand-alone node script for string-patching node_modules before builds (the author runs it manually). Its patch list is currently empty, so it's a no-op — but if a native-module build breaks mysteriously, check whether it's supposed to be patched here.

## Localization

* `src/lang/` has exactly three locale JSONs: `zh-cn.json` (fallback), `zh-tw.json`, `en-us.json`. TypeScript enforces the same key set across all three; adding a key means adding it to all of them in one commit.

## Android build

* `android/app/build.gradle` release signing reads `android/keystore.properties` (+ keystore files), which only exist locally/CI — release builds fail without them. Debug builds use the bundled `debug.keystore`.
* Release APKs are produced by `.github/workflows/release.yml` (`DISABLE_SVG: 1` env, `./gradlew assembleRelease` in `android/`); `publish/` is a release tooling script (`npm run publish` = changelog update), not related to npm.

## 本地调试设备地址

ADB 路径：

    /home/debian/Android/Sdk/platform-tools/adb

| 用途  | 地址  | 说明  |
| --- | --- | --- |
| 车机  | `10.241.218.2:5555` | 比亚迪 DiLink 实车， 一般不链接， 特殊需求由人工请求再联 |
| 模拟器全屏 | `192.168.3.21:5555` | 车机模拟器，全屏 |
| 模拟器 5:5 分屏 | `192.168.3.22:5555` | 车机模拟器，5:5 分屏 |
| 模拟器 Android Pad | `192.168.3.23:5555` | Android Pad 模拟器 |
| 模拟器 Android 手机 | `192.168.3.24:5555` | Android 手机模拟器 |

连接：

    ADB=/home/debian/Android/Sdk/platform-tools/adb
    $ADB connect 10.241.218.2:5555   # 车机
    $ADB connect 192.168.3.21:5555   # 模拟器全屏
    $ADB connect 192.168.3.22:5555   # 模拟器 5:5 分屏
    $ADB connect 192.168.3.23:5555   # Android Pad
    $ADB connect 192.168.3.24:5555   # Android 手机
    $ADB devices

安装示例：

    # 车机 / 车机模拟器
    $ADB -s 10.241.218.2:5555 install -r /home/debian/lx-music/android-build/car-*.apk
    $ADB -s 192.168.3.21:5555 install -r /home/debian/lx-music/android-build/car-*.apk
    $ADB -s 192.168.3.22:5555 install -r /home/debian/lx-music/android-build/car-*.apk
    
    # Android Pad / 手机
    $ADB -s 192.168.3.23:5555 install -r /home/debian/lx-music/android-build/mobile-*.apk
    $ADB -s 192.168.3.24:5555 install -r /home/debian/lx-music/android-build/mobile-*.apk

注意：

* 这些地址只用于本地调试，不要写进业务代码或提交到公开仓库；
* 车机 IP 可能变化，连接失败时以 `adb devices` / 车机实际 Wi-Fi 地址为准；
* 同一个 APK 安装到不同设备时注意 ABI：车机通常为 `arm64-v8a`，模拟器是 `x86_64`。

## 分支规则：普通 mobile / 车机

本项目长期维护两条独立开发线，**不要用一条分支同时承载普通 mobile 和车机发布**。

| 用途  | 分支  | 基线  | 产物  |
| --- | --- | --- | --- |
| 普通 mobile | `feat/mobile-*`（当前 `feat/mobile-account-recommend`） | 本地 `release` | `/home/debian/lx-music/android-build/mobile-*` |
| 车机  | `feat/car-*`（当前 `feat/car-account-recommend`） | `feat/car-voice` | `/home/debian/lx-music/android-build/car-*` |

### 普通 mobile 分支

* 从本地 `release` 开分支，例如 `feat/mobile-account-recommend`。
* 普通 mobile 分支**不得包含**车机专属代码：
  * `src/plugins/byd/`
  * `src/screens/Home/Car/`
  * `src/utils/nativeModules/byd.ts`
  * `android/app/src/main/java/cn/toside/music/mobile/byd/`
  * manifest 的 `${carEdition}` receiver / BYD action
* 构建普通包时**不要**传 `-PcarAppId`：
  * `cd android && ./gradlew assembleRelease`
  * 包名应为 `cn.toside.music.mobile`。
* 普通 mobile 分支可以推送远端，但**推送前必须得到用户明确许可**。

### 车机分支

**所有 `feat/car-*` 分支都是比亚迪 DiLink 车机语音的个人实验分支，永远不要推送到远端。**

* 不要执行 `git push origin feat/car-voice`、`git push origin feat/car-account-recommend`，也不要基于它们开 PR。
* 不要把它们合并进 `master` / `dev` / `release`，不要触发任何 CI 发布流程。
* 原因：车机版通过 `-PcarAppId=<白名单包名>` 把 `applicationId` 伪装成小迪语音白名单内的包（`com.kugou.android.auto` / `com.netease.cloudmusic.iot` 等），属于非官方私有协议接入，不能出现在公开仓库与正式发布物里。
* 需要交付时只导出 APK，不共享分支：
  * `/home/debian/lx-music/android-build/car-*`
* 车机构建：
  * `./gradlew assembleRelease -PcarAppId=com.netease.cloudmusic.iot`
  * 或 `/home/debian/lx-music/android-build/build-car-release.sh`
  * 包名应为 `com.netease.cloudmusic.iot`。
* 实现位置：`src/plugins/byd/`、`src/utils/nativeModules/byd.ts`、`android/app/src/main/java/cn/toside/music/mobile/byd/`、manifest 的 `${carEdition}` receiver、`build.gradle` 的 `-PcarAppId`。

### 共享功能开发规则

* 共享逻辑（账号、推荐、播放器、同步、`src/core`、`src/store`、`src/utils/musicSdk` 等）**只在普通 mobile 分支开发一次**。
* 车机分支需要共享功能时，用 `git cherry-pick` 把共享提交带过去，**不要**在两个分支各写一遍。
* 一个改动如果同时包含共享代码和车机代码，拆成两个提交：
  1. 共享提交：普通 mobile 分支可直接复用；
  2. 车机提交：只改 `src/plugins/byd/`、`src/screens/Home/Car/`、`src/utils/nativeModules/byd.ts`、Android BYD 原生代码等车机专属文件。
* 车机分支只保留“车机专属提交 + cherry-pick 的共享提交”，不要反向合并进普通 mobile 分支。
* 旧的 `feat/account-recommend` 已删除，不要重建；统一使用 `feat/mobile-*` / `feat/car-*` 命名。
* 常规 `feat/ios-ui` / `feat/android-ui` 分支的推送不受影响。
