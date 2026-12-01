# quokka

A desktop debugger for mobile apps built with the Flipper SDK. Meta archived Flipper; quokka speaks the same
wire protocol, so apps that embed FlipperKit (Android `com.facebook.flipper:flipper`, iOS `FlipperKit`) connect
to it unchanged.

Built with Tauri 2, React 18 + TypeScript + zustand (Vite, bun) for the
window, Rust for everything that talks to devices and apps.

## What it does

| Area | Source | Notes |
| --- | --- | --- |
| Device logs | `adb logcat`, `xcrun simctl … log stream` | level, PID and text filters; follows new lines |
| Crashes | logcat (`AndroidRuntime` / fatal), the app's `CrashReporter` plugin, errors the SDK reports | |
| Network | `Network` plugin | requests, responses, chunked responses, gzip, JSON tree, images, copy as cURL |
| Response history | `Network` plugin | the last 200 responses per app, kept on disk; compare any two from one endpoint (status, headers, a line diff of the body) |
| Mocks | `Network` plugin | edit a response and the app gets it in place of the server's (Android, `FlipperOkhttpInterceptor(plugin, true)` added with `addInterceptor`) |
| Profiler | `adb` (`/proc`, `dumpsys meminfo`, `dumpsys gfxinfo`), `ps` for simulators | CPU, memory, frames and threads once a second, for any running app |
| Preferences | `Preferences` plugin | edit and delete in place, live changes |
| Databases | `Databases` plugin | tables page by page, structure, SQL |
| UI Debugger | `ui-debugger` plugin | view tree, snapshot with hit testing, attributes |
| Layout Inspector | `Inspector` plugin | view tree, search, edit attributes, pick a view on the device |
| Developer options overlays | `adb` (`debug.hwui.overdraw`, …) | overdraw, GPU bars, layout bounds (Android) |
| Any other plugin | plugin console | every message it sends, and calls to its methods |
| Screenshots | `adb exec-out screencap`, `simctl io screenshot` | copy, save as PNG |
| Screen recording | `adb shell screenrecord`, `simctl io recordVideo` | Android stops at 3 minutes; review, then save or discard |

## How apps connect

Same as Flipper (`desktop/flipper-server/src/app-connectivity`):

1. The app opens a plain WebSocket to **9089** and sends `signCertificate` with a CSR and a sandbox path.
2. quokka signs the CSR with its own CA (`~/.config/quokka/certs`, made with rcgen; no OpenSSL needed) and
   writes `sonarCA.crt` and `device.crt` into the app's sandbox: `adb shell … run-as <app>` on Android, a file
   write for iOS simulators and desktop apps.
3. The app reconnects on **9088** over mutual TLS, and the JSON RPC begins (`getPlugins`, `init`, `execute`).

Android devices get `adb reverse tcp:9089 tcp:9089` and `tcp:9088` automatically. Both servers listen on
loopback only.

An app that used Flipper before still holds Flipper's certificate. It fails the TLS handshake twice, then
redoes the exchange with quokka automatically.

## Requirements

- Android: `adb` (`brew install --cask android-platform-tools`, or Android Studio), and a **debuggable** build
  of the app (run-as needs it).
- iOS: Xcode with a booted simulator. Physical iPhones are not supported yet (they need idb and usbmux
  forwarding).
- Quit Flipper first: both use ports 9088 and 9089. The ports can be changed in Settings.

## Develop

```sh
bun install
bun tauri dev          # debug build, data in ~/.config/quokka_dev
bun tauri build        # release .app / .dmg
cd src-tauri && cargo test
```

## Layout

- `src-tauri/src/server.rs`: the two WebSocket servers, the certificate exchange, the app connection
- `src-tauri/src/certs.rs`: CA, server certificate, CSR signing
- `src-tauri/src/core.rs`: devices, clients, calls into apps, batched window events, discovery
- `src-tauri/src/adb.rs`, `ios.rs`: adb and simctl
- `src-tauri/src/appdata.rs`: per-app response history and mocks, under `~/.config/quokka/apps/`
- `src-tauri/src/profile.rs`: one profiler sample, read from the device
- `src/lib/data.ts`: log, crash and plugin buffers outside React, plus the plugin message reducers
- `src/components/*Pane.tsx`: one pane per plugin

## Not yet

Physical iPhones, the WWW certificate exchange medium, the old RSocket transport (ports 8088/8089, SDKs from
before 2022), mocks on iOS (its network plugin has none), method traces and heap dumps, React DevTools and Hermes (Flipper itself dropped these after v0.239), and
desktop plugin installation.
