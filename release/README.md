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
