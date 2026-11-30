# Shipping a release

Maintainers only.

1. Bump the version in `package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json`. The updater compares against `tauri.conf.json`.
2. Write that version's `## [x.y.z]` section in [CHANGELOG.md](../CHANGELOG.md). It becomes the release notes and the notes the update chip shows. Notes edited on the draft afterwards do not reach `latest.json`.
3. Push a tag (`v0.1.0`, `v0.1.1`, …). `.github/workflows/release.yml` builds macOS (Apple Silicon, Intel), Linux and Windows (x64, ARM64) in parallel and uploads them to a **draft** GitHub release. Its last job, `updater-manifest`, writes `latest.json`, the manifest the in-app updater reads. It fails, naming the missing platform, unless all six update bundles and their signatures are on the release.
4. Publish the draft by hand. Until you do, `/releases/latest/` keeps pointing at the previous release, so nobody gets a half-baked update.

Update bundles are signed with a Tauri updater key. The workflow needs two repository secrets:

- `TAURI_SIGNING_PRIVATE_KEY`: contents of `~/.tauri/quokka.key`
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: the password you picked when generating it

The matching public key is in `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`. Lose the private key and installed copies can no longer update: they only accept bundles signed with it.

What each platform updates from:

- macOS: the `.app.tar.gz`. The app is ad-hoc signed, so a first install still needs `xattr -cr /Applications/quokka.app`. Updates installed by the app itself do not.
- Windows: the NSIS `-setup.exe`. ARM64 has no `.msi`, so both architectures use NSIS.
- Linux: the `.AppImage`. Copies installed from the `.deb` or `.rpm` cannot update themselves; the update chip's error links to the release page.

Dev builds (`bun tauri dev`, `bun tauri build --debug`) never check for updates, so the release never replaces them.
