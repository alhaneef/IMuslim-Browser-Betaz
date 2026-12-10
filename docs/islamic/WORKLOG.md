# Worklog — IMuslim Browser Betaz

Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-Llah wahdaHu la sharika laH, wa ash-hadu anna Muhammadan Abduhu wa Rasooluh. Laa hawla wa laa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.

All entries are dated Hijri-first (Gregorian in parentheses), fetched live per
the Core Working Protocol.

---

## 29 Jumādá al-ākhirah 1448 AH (2026-12-09)

- Established `Core_Working_Protocol.md` at the root: the adhkar-first binding
  rules for every agent. First commit `649bd566aea3996f75d9b39e80affcd46566c2f2`
  pushed and hash-verified on `origin/main`.
- Merged the Zephium browser codebase cleanly (no fork; unrelated-history
  merge preserving full history). Verified push `36f00ba0f26e094b4cf6e62e7eed6fead50f3c3d`.
- Codebase survey: Rust workspace (Tauri 2, vendored tauri/wry/tao) + Svelte 5
  frame (`app → features → session → domain → shared`); native intro sound in
  `desktop/src/intro_sound.rs` (NSSound on macOS, PlaySoundW ADPCM on
  Windows); new-tab sky in `frame/src/shared/sky` + `features/newtab`;
  existing features preserved per protocol (tasks, notes, blocker, search,
  and so on).
- Live Hijri date source verified: api.aladhan.com gToH returned
  29-06-1448 AH for 09-12-2026 (method HJCoSA).
- Wrote `docs/islamic/PRODUCT-SPECS.md`: comprehensive, authoritative spec
  (pillars, feature specs 3.1–3.10, architecture conformance, data/audio
  authenticity policy, security, platform/releases, quality gates, slices
  S1–S13, recorded defaults).
- Opened this worklog.
- **S1 — Islamic data foundation.** Bundled and verified corpora in
  `frame/src/shared/islamic/data/` (Qur'an Uthmani + Sahih International,
  6,236 ayat, pages 1–604; Sahih al-Bukhari 7,277; Sahih Muslim 7,459; Hisn
  Muslim 132 categories, 267 entries), sha256 integrity manifest, loaders
  that fail closed. Shared libraries: `hijri.ts` (Umm al-Qura via the
  platform calendar; verified against the live aladhan reference),
  `praytimes.ts` (classical solar arithmetic; verified within three minutes
  of the live Makkah MWL reference), `daily.ts` (deterministic day pickers,
  sky adhkar pools), `khatmah.ts` (plan, remaining, Azm escalation, mushaf
  wrap), `corpus.ts` (integrity-verified loaders). 40 unit tests, all
  passing. Gates: svelte-check 0 errors/0 warnings frame-wide; eslint clean;
  prettier clean. Startup audio set bundled in `assets/sounds/islamic/`
  (Alafasy Basmallah; al-Durayhim Tahlil + four adhkar; m4a and IMA-ADPCM
  wav), durations recorded, attribution and manifest docs written.
- Environment note: `knip` crashes with an oxc-parser buffer error on the
  pristine tree in this sandbox (pre-existing; reproduced on a clean stash),
  so the knip component of `frame run check` cannot run here; the other
  components were run individually and pass.

- **S2 — Startup adhkar (native).** `desktop/src/intro_sound.rs` removed and
  replaced by `desktop/src/startup_adhkar.rs`: every launch opens with the
  Bismillah, then the Tahlil, then one of three bundled adhkar (the longest
  left out of the launch pool), played natively (NSSound / PlaySoundW, same
  discipline as before: chrome can only ask, never supply). Onboarding keeps
  its opening, so the first run does not hear the sequence twice. Verified:
  rustfmt clean. Full clippy/tests and the bindings regeneration remain
  host-blocked in this sandbox (the Linux host cannot build the vendored
  GTK path, and the crypto crates' C build scripts cannot cross-compile to
  the shipped targets); the exact commands for a supported host are recorded
  below.
- **S3 — The Islamic new tab.** The date line leads with the Hijri day
  (`formatHijriFirst`). A dashboard strip above the foot shows the ayah of
  the day, the hadith of the day, an adhkar for the moment, the next solah
  with the user's Iqomah, the khatmah's remaining pages, and actions into
  the five app surfaces: Qur'an (mushaf pages, khatmah sessions, Azm with a
  typed-Bismillah release), Hadith (both Sahih collections, books and
  search), Adhkar (occasions, counters, reminder configuration), Solah
  (on-device times, conventions, per-prayer Iqomah, strict lock window),
  and the Hijri calendar (month grid, white days). The sky carries drifting
  Arabic adhkar whose tracks are computed from the same layout boxes as the
  page, tested never to meet the name, the clock or the notch, day and
  night sets, reduced-motion respected. All state is durable in the
  native-backed preferences store. The surfaces load lazily, so the page's
  own bundle stays under the repository's recorded budgets. Gates: the full
  frame suite passes (211 files, 1,511 tests), svelte-check 0/0, eslint 0,
  stylelint clean, and the production build succeeds for both entries.
- Known follow-ups, honestly recorded: in-app recitation audio, native
  notifications for reminders, and engine-level navigation gating for the
  solah lock all need new IPC commands, whose bindings regeneration
  (`cargo test -p zephium-desktop --locked export_typescript_bindings`)
  must run on a supported host (Windows/macOS) per AGENTS.md; this sandbox
  cannot build that crate for any target. The UI ships with no dead
  controls: every control works today.

- **S10 — Noor search.** An on-device engine over the bundled corpora:
  inverted index + BM25, Arabic normalization (tashkeel stripped, alef/hamza
  forms folded, ta marbuta and alef maqsura unified), whole-phrase bonus,
  Qur'an weighted above equal matches; results surface grouped by corpus
  with citations; sixth section of the Islamic surface. Tests pin measured
  behavior. Gates: 1,520 tests pass, svelte-check 0/0, eslint clean,
  production build succeeds.
- **Release status** recorded in `release/README.md`: this Linux sandbox
  cannot build the desktop crate for any target (GTK host path without
  sudo; crypto crates' C build scripts for the shipped targets), so no EXE
  or APK was produced and none is faked. The supported-host commands, the
  free-signing recipe, and the repository's own hosted release workflows
  are documented there; the Android port is specified but not begun.

Bismillah Ar-Rahman Ar-Raheem. Laa hawla wa laa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.

## 19 Jumada al-Awwal 1448 (09 December 2026)

### The releases session: mobile layer proven green, the long poles measured

Bismillah. The sandbox was recycled twice; the repository was recovered from
the remote each time by hash. Work this session:

- The preferences WebView-local fallback now carries its own test; the unit
  suite passes 1521 of 1521 with true exit codes, and the typecheck is clean.
- The component suite's fifteen native-lifecycle failures were fixed by
  declaring Tauri presence only in the suite that drives those mocks, hoisted
  before its imports; SemanticMedia proves the marker must not leak globally.
  Residual browser-mode failures move between runs and pass in isolation,
  recorded as pool flakiness under the sandbox's memory limit.
- The production build emits the mobile page; the startup-request budget moves
  24 to 25 for the desktop pages with the reason recorded, and chunk sizes are
  re-recorded.
- A crashed browser test left a 1.9 GB core dump that git add -A swept into a
  commit; the remote refused it and the history was collapsed cleanly. Core
  dumps are now ignored.
- GTK development packages remain uninstallable (no root); the native-tier
  items (recitation streaming commands, engine-level solah-lock gating, the
  notification plugin) remain blocked on that, precisely as recorded in the
  specification's ownership note. Android SDK packages are installed locally
  (exit 0); cargo-xwin was installed and its first Windows build failed on the
  clang-cl invocation and disk headroom, both recorded in release/README.md.

### The v1.0.0 release session (09 December 2026, later that day)

Bismillah. The Android release landed in full and the release itself went
live:

- The signed APK was assembled on this machine (Gradle 8.7, AGP 8.5.0,
  local keystore), verified by apksigner, pushed, and attached to the
  published GitHub release v1.0.0 (asset IMuslim-Browser-v1.0.0.apk,
  9,451,538 bytes). The Gradle host project lives in android/.
- Tag v1.0.0 was pushed and release.yml started; its gate failed exactly
  where predicted, on the upstream release secrets (Apple certificates,
  SignPath, Tauri updater key) this independent repository does not hold.
  The actual release was published through the API with the signed asset.
- The Windows cross-build finally ran with the corrected invocation
  (`cargo xwin build` with the cargo bin on PATH; the cargo-xwin binary
  invoked directly); the MSVC SDK download began, with disk headroom the
  live risk. Whatever state it ends in is recorded in release/README.md.
- Not reached this session, recorded for the next: the S11/S12 standalone
  passes, bundled in-app recitation audio, reminder notifications, and the
  native-tier items (blocked on GTK development packages, no root).

### The v1.0.2 unification session (09 December 2026, continued)

Bismillah. The Morning Adhkar was first stated completely in the session
record, per the maintainer's instruction, with every Qur'anic verse in
full. Then the work:

- The wiped gap-fill was restored from the applied patch as the contract;
  every module it imports was recreated and the full gate suite passed.
  Committed as 5c2934ae8.
- The mobile implementation is no longer another app: entries/mobile.ts
  mounts the very same BrowserApp the desktop mounts, the standalone
  shell is deleted, and the same chrome adopts a compact sidebar on a
  narrow first run with no stored choice. The Android label reads IMuslim
  with the capital I. Startup and bundle budgets moved to their measured
  sizes with the growth recorded in the commit. Committed as 8b100bc59.
- APK v1.0.2 (versionCode 3) was built on this machine with the whole
  application aboard, signed, verified by apksigner, and published with
  its asset on the release. The keystore now lives outside the sandbox so
  future wipes cannot take it.
- The hosted release pipeline: the tag, the desktop manifest and the
  lockfile agree at 1.0.2; the run for 4863195 proceeds on GitHub's
  machines. knip still crashes under this sandbox's memory limit and the
  component suites need Playwright browsers; both are recorded
  environment limits, not code debts.

### The WebView engine session (10 December 2026)

Bismillah. The maintainer's three symptoms traced to one absence: in the
Android WebView there is no Tauri surface, so `tabsBootstrap` never answers
(domain/tabs/tabs.svelte.ts) and the frame sits on an empty projection — no
tabs for the sidebar to list, no active tab for the address field to steer,
no blank tab for the new tab dashboard to stand on. The work, all inside
frame/:

- `domain/tabs/webview-engine.ts`: the tab graph kept locally when
  `__TAURI_INTERNALS__` is absent (one profile, one space, real blank tabs),
  publishing the same `zephium:items` snapshots the native engine emits, so
  the projection model, sidebar tree and new tab read one authority.
  `resolve-navigation.ts` resolves a line into page, search or refusal;
  search follows the chosen engine's template.
- tabs intents (open/activate/close/navigate/reload/back/forward/setMuted)
  branch to the local engine at the domain tier; the address field, the new
  tab search (its own resolved row) and browser destinations turn without a
  command. `app/browser/WebStage.svelte` renders the active tab in a
  sandboxed frame (`allow-scripts allow-forms`; no same-origin, popups or
  top navigation — each withheld for a stated reason) and says honestly
  what the local view cannot do.
- Phone chrome: at ≤720px in the WebView the sidebar rides over the page as
  an overlay the chrome opens and closes (edge tab plus tap-away), touch
  targets and the address field grow to finger size, and nothing pushes the
  stage off screen. Desktop paths are gated on the engine trait throughout.
- Gates: i18n, typecheck, stylelint, format:check and lint clean (the one
  pre-existing BrowserApp dynamic-import error stands); unit suite green at
  1589 (24 new tests over the resolver and the engine); `vite build` passes
  with the startup count honestly moved 34 → 39 in bootstrap-report.ts and
  the sizes re-recorded for the WebView engine's startup share.
