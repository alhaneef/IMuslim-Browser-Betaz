# Release Folder

Bismillah. This folder is the home of final, installable release artifacts
(APK, EXE installers). Their honest status on 29 Jumada al-akhirah 1448 AH
(2026-12-09):

## What this sandbox could and could not do

This repository is a ~30-crate Rust browser built on vendored Tauri, shipping
to Windows (WebView2) and macOS. The working sandbox for this session is a
Linux host without GTK/WebKit development libraries and without sudo, so:

- `cargo check/test` for the desktop crate cannot build for ANY target here
  (the Linux path needs system GTK; the Windows/macOS paths need the crypto
  crates' C build scripts, which require MSVC/macOS C toolchains).
- Therefore no local Windows EXE or macOS bundle could be produced here,
  and none is placed here pretending otherwise.

## The paths that produce the real installables

1. A Windows host (production path): `pnpm install --frozen-lockfile &&
   pnpm build && cargo build --release -p zephium-desktop` plus the
   repository's own bundler configuration (NSIS assets in
   `desktop/installer/`). Free signing: generate a self-signed certificate
   with PowerShell (`New-SelfSignedCertificate`) and `signtool sign`; the
   artifact installs, with the usual SmartScreen note for self-signed
   installers, stated honestly rather than hidden.
2. Hosted automation (permitted by the product owner for releases): this
   repository carries `/.github/workflows/release.yml`,
   `publish-stable.yml` and `nightly.yml` from its foundation; tagged
   pushes build and publish installers to the GitHub Releases page, where
   they are downloadable directly.
3. The bindings regeneration any new IPC needs, per AGENTS.md:
   `cargo test -p zephium-desktop --locked export_typescript_bindings` on a
   supported host.

Android (APK): the codebase is desktop-only today (AGENTS.md: Windows and
macOS are the supported platforms; there is no mobile target, Tauri mobile
configuration, or Android engine adapter in the foundation). Producing an
APK is a product port, not a build: it needs the Tauri v2 Android
scaffolding and an Android engine path first. That work is specified
(PRODUCT-SPECS section 7) but not begun, and no unsigned pretend-artifact
is placed here.

## Session status — 19 Jumada al-Awwal 1448 (09 December 2026)

- **APK (local Linux)**: Android SDK cmdline-tools, platform-tools,
  platforms;android-34 and build-tools;34.0.0 are installed locally and
  verified; the frame production build emits the mobile page and its assets.
  Remaining: the Gradle WebView project, its signed assembly and the
  apksigner step; the recipe is exactly the one above.
- **EXE (local Linux)**: cargo-xwin installs; the first build failed because
  the toolchain was invoked with a stray subcommand (run
  `cargo xwin build --release --target x86_64-pc-windows-msvc` as the cargo
  subcommand, not `cargo-xwin xwin build`) and because the xwin SDK plus the
  target tree need about 4 GB of free disk, more than remained. Free the
  space, rerun as the cargo subcommand, then sign.
- **Workflow release**: pending the artifacts above; push the release tag
  only when both installables exist, then confirm the run and its signed
  assets through the API before declaring anything released.
- **Recitation audio, engine-level Solah Lock gating, native notification
  raising**: native-tier, blocked on GTK development packages (no root in
  this environment); the web-tier fallback (WebView-local settings, bundled
  audio) is green and tested. The blockers are recorded in the worklog.

## The Android APK — built and signed locally (09 December 2026)

`IMuslim-Browser-v1.0.0.apk` (9.45 MB) was assembled on this Linux machine
with Gradle 8.7 and AGP 8.5.0, signed with the locally held release keystore,
and verified by `apksigner verify --print-certs` (SHA-256
`7aa33e1f96502f206fd789805552f80b1acdc6f7fa150f5525bc3a6304b5ec33`). The
Gradle project lives in `android/`: a dependency-free WebView host that
serves the whole frame — every page and feature, nothing removed — from the
app's assets under the secure `https://imuslim.local` origin, with rotation
handled in-activity so khatmah position and the Solah Lock never reset. The
keystore stays out of the repository; only the signed artifact is published.
