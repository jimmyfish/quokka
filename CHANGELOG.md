# Changelog

All notable changes to quokka are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and quokka uses [Semantic Versioning](https://semver.org/).

Each version's section becomes its GitHub release notes and the notes the in-app updater shows, so write it before tagging.

## [0.1.2] - 2026-12-02

### Added

- **UI Automator (Android).** A new page under each Android device reads whatever is on screen with `uiautomator dump`. It needs no SDK in the app. Browse the tree beside a screenshot, pick a view in either, and see its attributes as a table or as JSON. On screens with `FLAG_SECURE` the screenshot is blank, but the tree and locators still work.
- **Locators.** UI Automator and the UI Debugger list the picked view's locators, most robust first, each with the number of views it matches on the screen. Copy any of them. Search the tree by locator: `id`, `accessibility id`, UiSelector and XPath on Android; `accessibility id`, predicate string and class chain on iOS. Step through the matches.
- **Wrap toggles in Network.** The headers and the body each have their own Wrap button. With wrap off, long lines stay whole and scroll sideways. quokka remembers both settings.
- **Loading skeletons.** The UI Debugger and UI Automator show the shape of the tree, screen and attributes while the first read is on its way.

### Changed

- **Network.** Failed requests stand out: a 4xx row is in the 4xx status colour and a 5xx row in the 5xx colour, on a tint of that colour. A selected failed row shows the accent bar.
- **Layout Inspector is hidden** from the sidebar. UI Automator covers the same screen, with locators. When an app has no Network plugin, quokka now opens the first plugin that the sidebar shows.

### Fixed

- **UI Debugger.** Picking a view no longer leaves stale outlines on the screenshot when the hovered view and the picked view are the same.
- **UI Automator.** quokka runs only one `uiautomator dump` at a time per device, so two reads do not crash UiAutomation. If another tool holds it, quokka says so.

## [0.1.1] - 2026-12-01

### Added

- **Physical iPhones over USB (macOS).** quokka is the Mac end of the SDK's USB port forwarder, so a debug build of the app on a plugged-in iPhone connects with no extra tools. The certificate exchange copies the files into the app's sandbox with `xcrun devicectl`, which needs Xcode 15 or later and a development-signed app.

### Fixed

- **Windows.** The installed app closed before its window opened, because Windows does not set `HOME`. quokka now falls back to `%USERPROFILE%`.
- **Windows.** `adb` calls no longer flash a console window every few seconds.
- **Windows.** quokka finds `adb.exe`, including in the Android SDK's default folder (`%LOCALAPPDATA%\Android\Sdk`).

### Known limitations

- Device logs, screenshots, screen recording and the profiler work on iOS simulators only, not physical iPhones.
- iPhones paired over Wi-Fi are not picked up; use a cable.

## [0.1.0] - 2026-12-01

First release. quokka is a desktop debugger for mobile apps that embed `FlipperKit`: it speaks the SDK's wire protocol, so those apps connect to it unchanged.

### Added

- **App connection.** The SDK's certificate exchange on port 9089 and mutual-TLS RPC on 9088, with quokka's own CA. Android devices get `adb reverse` automatically. Apps still holding another debugger's certificate redo the exchange with quokka on their own.
- **Device logs.** `adb logcat` and iOS simulator log streams, filtered by level, PID and text.
- **Crashes.** From logcat, the app's `CrashReporter` plugin and errors the SDK reports.
- **Network.** Requests and responses, chunked and gzip bodies, JSON tree, images, copy as cURL.
- **Response history.** The last 200 responses per app, kept on disk. Compare any two from one endpoint: status, headers and a line diff of the body.
- **Mocks.** Edit a response and the app gets it in place of the server's (Android).
- **Profiler.** CPU, memory, frames and threads once a second for any running app.
- **Preferences, Databases and UI Debugger** panes, and a plugin console for every other plugin.
- **Layout Inspector.** The legacy `Inspector` plugin: browse the view tree, search it, edit attributes in place and pick a view by tapping it on the device.
- **Developer options overlays.** Turn overdraw, GPU bars and layout bounds on and off on Android devices from the UI Debugger and Layout Inspector panes.
- **Screenshots** from Android devices and iOS simulators: copy to the clipboard or save as PNG.
- **Screen recording** from Android devices (up to 3 minutes) and iOS simulators. Review the video, then save or discard it.
- **Settings.** Light and dark themes, interface, table and code fonts, Android and iOS sources, `adb` path, connection ports, the certificate authority and response history size.
- **In-app updates.** quokka checks GitHub for a new release when it opens, shows a chip in the title strip, and installs the signed update and relaunches. Settings > Updates and the app menu's "Check for Updates…" do the same on demand.

### Known limitations

- Physical iPhones are not supported yet; iOS works with simulators.
- Mocks work on Android only.
- macOS builds are ad-hoc signed: run `xattr -cr /Applications/quokka.app` after the first install.
- Linux copies installed from `.deb` or `.rpm` cannot update themselves; use the `.AppImage` for updates.

[0.1.2]: https://github.com/jimmyfish/quokka/releases/tag/v0.1.2
[0.1.1]: https://github.com/jimmyfish/quokka/releases/tag/v0.1.1
[0.1.0]: https://github.com/jimmyfish/quokka/releases/tag/v0.1.0
