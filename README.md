# quokka

A desktop debugger for mobile apps built with the Flipper SDK. Meta archived Flipper; quokka speaks the same
wire protocol, so apps that embed FlipperKit (Android `com.facebook.flipper:flipper`, iOS `FlipperKit`) connect
to it without code changes.

Built with Tauri 2: Rust talks to devices and apps, React 18 + TypeScript draws the window.

## Install

Download the file for your platform from the [latest release](https://github.com/jimmyfish/quokka/releases/latest).

| Platform | File |
| --- | --- |
| macOS, Apple silicon | `quokka_<version>_aarch64.dmg` |
| macOS, Intel | `quokka_<version>_x64.dmg` |
| Windows | `quokka_<version>_x64-setup.exe` (ARM: `_arm64-setup.exe`) |
| Linux | `quokka_<version>_amd64.AppImage` (ARM: `_aarch64.AppImage`), or `.deb` / `.rpm` |

quokka is not signed with an Apple or Microsoft developer certificate yet, so each OS warns on first launch.

### macOS

Drag `quokka.app` to Applications, then run this once:

```sh
xattr -cr /Applications/quokka.app
```

Without it, macOS reports that "quokka is damaged and can't be opened". The app is not damaged: the build is
ad-hoc signed, and Gatekeeper blocks ad-hoc signed apps that carry the download quarantine flag. The command
removes that flag. In-app updates do not need it again.

### Windows

SmartScreen shows "Windows protected your PC". Click **More info**, then **Run anyway**.

### Linux

```sh
chmod +x quokka_*.AppImage
./quokka_*.AppImage
```

Only the AppImage updates itself. A copy installed from `.deb` or `.rpm` must be reinstalled for each release.

### Updates

quokka checks for a new release when it opens and shows a chip in the title bar. Click it to install the
update and relaunch. **Settings > Updates** checks on demand.

## Before you connect

- **Quit Flipper.** Both apps use ports 9088 and 9089. You can change quokka's ports in Settings.
- **Android:** install `adb` (`brew install --cask android-platform-tools`, or Android Studio) and use a
  **debuggable** build of the app.
- **iOS:** install Xcode and boot a simulator. For a physical iPhone (macOS only), install Xcode 15 or
  later, plug the phone in with a cable, unlock it and trust this Mac, and run a **debug**,
  development-signed build of the app. Logs, screenshots, recording and the profiler are simulator-only.

Then start quokka and launch the app. It appears in the sidebar within a few seconds.

## Features

| Feature | Source | What you get |
| --- | --- | --- |
| Device logs | `adb logcat`, `xcrun simctl … log stream` | Filter by level, PID and text; follows new lines |
| Crashes | logcat (`AndroidRuntime` / fatal), `CrashReporter` plugin, SDK errors | |
| Network | `Network` plugin | Requests and responses, chunked and gzip bodies, JSON tree, images, copy as cURL |
| Response history | `Network` plugin | Last 200 responses per app, kept on disk. Compare two from one endpoint: status, headers, body diff |
| Mocks | `Network` plugin | Edit a response and the app receives it instead of the server's. Android only; needs `FlipperOkhttpInterceptor(plugin, true)` added with `addInterceptor` |
| Profiler | `adb` (`/proc`, `dumpsys meminfo`, `dumpsys gfxinfo`), `ps` on simulators | CPU, memory, frames and threads every second, for any running app |
| Preferences | `Preferences` plugin | Live view; edit and delete in place |
| Databases | `Databases` plugin | Tables page by page, structure, SQL |
| UI Debugger | `ui-debugger` plugin | View tree, snapshot with hit testing, attributes |
| Layout Inspector | `Inspector` plugin | View tree, search, edit attributes, pick a view on the device |
| Overlays | `adb` (`debug.hwui.overdraw`, …) | Overdraw, GPU bars, layout bounds (Android) |
| Other plugins | Plugin console | Every message the plugin sends; call its methods |
| Screenshots | `adb exec-out screencap`, `simctl io screenshot` | Copy, or save as PNG |
| Screen recording | `adb shell screenrecord`, `simctl io recordVideo` | Review, then save or discard. Android stops at 3 minutes |

## Not supported yet

- Device logs, screenshots, screen recording and the profiler on physical iPhones
- iPhones paired over Wi-Fi
- Mocks on iOS (the iOS network plugin has no mock support)
- The WWW certificate exchange medium
- The old RSocket transport (ports 8088/8089, SDKs from before 2022)
- Method traces and heap dumps
- React DevTools and Hermes (Flipper dropped these after v0.239)
- Installing desktop plugins

## How apps connect

quokka follows Flipper's handshake (`desktop/flipper-server/src/app-connectivity` in the Flipper repo):

1. The app opens a plain WebSocket to **9089** and sends `signCertificate` with a CSR and a sandbox path.
2. quokka signs the CSR with its own CA (`~/.config/quokka/certs`, generated with rcgen; no OpenSSL needed). It
   writes `sonarCA.crt` and `device.crt` into the app's sandbox: through `adb shell … run-as <app>` on Android,
   with `xcrun devicectl device copy to` on a physical iPhone, as a plain file write for iOS simulators and
   desktop apps.
3. The app reconnects on **9088** over mutual TLS, and the JSON-RPC session starts (`getPlugins`, `init`,
   `execute`).

quokka runs `adb reverse` for `tcp:9089` and `tcp:9088` on every Android device. On a physical iPhone, the
app's FlipperKit port forwarder carries those ports over USB, and quokka is the Mac end of that tunnel.
Both servers listen on loopback only.

An app that used Flipper before still holds Flipper's certificate. Its TLS handshake fails twice, then it
redoes the exchange with quokka on its own.

## Develop

Needs [bun](https://bun.sh) and a Rust toolchain.

```sh
bun install
bun tauri dev          # debug build; data in ~/.config/quokka_dev
bun tauri build        # release .app / .dmg; data in ~/.config/quokka
cd src-tauri && cargo test
```

Releases are built by `.github/workflows/release.yml` when a `v*` tag is pushed. See
[docs/RELEASING.md](docs/RELEASING.md).

### Code layout

| Path | Contents |
| --- | --- |
| `src-tauri/src/server.rs` | The two WebSocket servers, certificate exchange, app connection |
| `src-tauri/src/certs.rs` | CA, server certificate, CSR signing |
| `src-tauri/src/core.rs` | Devices, clients, calls into apps, batched window events, discovery |
| `src-tauri/src/adb.rs`, `ios.rs` | adb and simctl |
| `src-tauri/src/iphone.rs` | Physical iPhones: usbmuxd tunnel to the app's port forwarder, certificates via devicectl |
| `src-tauri/src/appdata.rs` | Per-app response history and mocks, under `~/.config/quokka/apps/` |
| `src-tauri/src/profile.rs` | One profiler sample, read from the device |
| `src/lib/data.ts` | Log, crash and plugin buffers outside React; plugin message reducers |
| `src/components/*Pane.tsx` | One pane per plugin |
