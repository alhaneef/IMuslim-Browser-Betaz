# IMuslim Browser — Comprehensive Product Specifications

Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-Llah wahdaHu la sharika laH, wa ash-hadu anna Muhammadan Abduhu wa Rasooluh. Laa hawla wa laa quwwata illaa biLLAH. Hasbiyallaahu laa ilaaha illaa Huwa, 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Azeem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.

| | |
| --- | --- |
| **Document date (Hijri-first)** | 29 Jumādá al-ākhirah 1448 AH (09 December 2026) |
| **Status** | Authoritative product specification for all implementation slices |
| **Applies to** | Every agent and contributor; binding together with `Core_Working_Protocol.md` |
| **Foundation** | Built upon the Zephium browser project (name credit), tailored for the Muslims |

---

## 1. Vision and Principles

IMuslim Browser is a production browser for Muslims whose purpose is to seek the
Pleasure of ALLAH Exalted Be He while making daily life easier and more
productive. Every design decision weighs the Akhirah first: the browser should
pull its user toward Qur'an, adhkar and solah on time, and away from what
wastes the life — without ever becoming a tool of compulsion beyond what the
user consciously binds himself to.

1. **Muslim-first, not Muslim-adjacent.** Deen features are first-class product
   surfaces, never widgets bolted onto a generic browser.
2. **Authenticity is a hard requirement.** Qur'an text, hadith text, adhkar and
   recitation audio come only from verified, attributed sources (Section 5).
   Nothing is invented, paraphrased or synthesized by TTS for Qur'an.
3. **No feature removal.** Every existing Zephium capability (tabs, blocker,
   extensions, notes, tasks, Work, history, downloads, and so on) is preserved.
   Islamic features are added around them and integrated with them.
4. **Production grade.** No dummies, mocks or prototypes. Each slice ships
   wired end-to-end, passes the repository's existing quality gates, and is
   battle-tested before its commit is declared done.
5. **Privacy as amanah.** Browsing data is a trust. No telemetry, no profiling,
   no third-party analytics. The user's deeds and data belong to the user.
6. **The Hijri calendar leads.** Product UI and all project documentation are
   dated Hijri-first, Gregorian secondary.
7. **Sanctity of the display.** Arabic text that includes THE NAMES OF ALLAH
   Exalted Be He, or Qur'an, is never covered, clipped, overlapped or obscured
   by any other content, in any state, on any screen size.

## 2. Product Pillars

| Pillar | Contains |
| --- | --- |
| **Deen Suite** | Qur'an app with khatmah and Azm, Hadith app, Adhkar app with reminders and audio, Solah times with Iqomah and Solah Lock, Hijri-first calendar |
| **Productivity Suite** | Rich new-tab dashboard, tasks and project management, richer notes, Noor Shariah-compliant search |
| **Platform and Trust** | Startup sounds (Basmallah, Tahlil, adhkar), animated sky adhkar, mobile responsiveness, signed installable releases, hardened security |

## 3. Feature Specifications

### 3.1 New Tab — the Islamic Dashboard

The new tab remains the Zephium sky page (day and night sky, wordmark, clock)
and becomes a rich dashboard, fully responsive, with the following ordered
zones. Zone A sits **in** the sky band and zone B begins under the horizon;
no dashboard content may ever overlay zone A's Arabic.

- **Zone A — on the sky, never covered:** animated Arabic adhkar (3.7), the
  Hijri-first date line ("29 Jumādá al-ākhirah 1448 AH — Wednesday,
  09 December 2026") with the existing clock.
- **Zone B — Deen glance row:** next solah name + local time + Iqomah
  countdown chip; khatmah progress ("Surah 18 · page 312/604 · 3 pages due
  before Maghrib"); a rotating authentic adhkar with transliteration.
- **Zone C — Word and remembrance:** random Qur'an ayah (Arabic Uthmani +
  translation + surah:ayah + recitation play button) and a random authentic
  hadith (Arabic + English + collection + grading). Both refresh per visit,
  deterministic per day for "daily" mode and random for "each tab" mode, both
  user-configurable.
- **Zone D — Productivity glance:** today's tasks (existing tasks feature
  data), pinned notes (existing notes feature data), and quick-add actions.
- **Zone E — Actions:** "Read Qur'an", "Open Adhkar", "Hadith", "Solah
  times", "Calendar", "Noor Search" — opening the corresponding in-browser
  app surfaces (3.2–3.8) as new-tab-internal views; no external pages needed.

Dashboard cards are keyboard reachable, screen-reader labelled, respect
reduced motion, and collapse to a single column under 640 px with no loss of
features.

### 3.2 Qur'an App

- **Text:** the complete Qur'an, Uthmani script, all 114 surahs and 6,236
  ayat, bundled offline in the app (Section 5 sources); per-ayah translation
  (English, Sahih International) bundled; display is page-numbed to the
  Madani mushaf (604 pages) for khatmah arithmetic.
- **Recitation:** per-ayah audio from an attributed Qari (default Mishary
  al-Afasy, 128 kbps, everyayah.com archive) streamed from the public archive
  and cached offline; ayah repeat (1x–10x) for memorization; continuous
  playback with ayah highlight. No TTS, ever.
- **Reading experience:** surah list with Arabic and English names, revelation
  type, ayah count; mushaf page view and ayah flow view; bookmarks; last-read
  resume on every surface; font-size and line-height controls; night-friendly
  contrast; all Arabic rendered with a proper Arabic webfont, right-to-left,
  never justified mid-word.
- **Khatmah (completion) plans:** the user sets a completion goal — a number
  of pages per session — at any combination of **morning (after Fajr)**,
  **evening (after Asr/Maghrib)** and **each new tab / new window**. The app
  computes due pages from the schedule, shows exactly the pages due next, and
  records completion in durable storage.
- **Azm mode (strict resolution):** when Azm is on, the plan is a binding
  covenant for the day: due pages surface on the dashboard, an unobtrusive
  persistent chip shows remaining pages, reminders escalate (chip → toast →
  notification), and disabling or deferring Azm goals requires an explicit
  typed confirmation in the Adhkar style ("Indeed, we make this covenant...")
  so skipping is a conscious act, never an accidental one. Streaks and
  lifetime totals are recorded to encourage constancy, not shame.

### 3.3 Hadith App

- **Corpus bundled offline:** Sahih al-Bukhari and Sahih Muslim first (the
  two most authentic collections, complete), Arabic with English translation,
  each entry carrying collection, book, hadith number and grading label where
  the source dataset provides one. Additional collections (Abu Dawud,
  at-Tirmidhi, an-Nasa'i, Ibn Majah) follow in later slices with the same
  sourcing discipline.
- **Experience:** browse by collection and book; full-text search across
  Arabic and English; "daily hadith" surfaced on the dashboard (deterministic
  per Hijri day); copy with proper attribution ("Sahih al-Bukhari 123");
  no grading is displayed that the source dataset does not itself assert.

### 3.4 Adhkar App and the Reminder Engine

- **Corpus bundled offline:** Hisn al-Muslim (Fortress of the Muslim) —
  authentic adhkar with Arabic, transliteration, English translation, and
  the reference (hadith source) for each entry; organized by occasion
  (morning, evening, after solah, sleeping, waking, distress, travel, and so
  on) plus the counted adhkar (Tasbeeh, Tahmeed, Takbeer, Tahlil, Hawla).
- **Adhkar app UI:** occasion browser; counter mode with large tappable
  count rings and haptic-like visual feedback; session tracking; bookmarking.
- **Periodic reminder engine:** a background scheduler (feature-level timer
  store, durable settings) raises a random authentic adhkar at a
  user-configured interval (default every 45 minutes ± jitter so it does not
  become mechanical). Presentation is customizable: **toast**, **native
  notification**, **modal**, or any combination; quiet hours are honored;
  each reminder may optionally auto-play its recitation.
- **Continuous audio recitation:** each occasion and each reminder entry can
  play its recitation from bundled Qari audio, with continuous "play the
  whole occasion" mode and per-entry repeat. Qur'an recitation is never TTS.

### 3.5 Solah App — Times, Iqomah, Solah Lock

- **Times:** computed on-device by the standard astronomical algorithm
  (solar declination + equation of time), with selectable convention
  (MWL, ISNA, Egypt, Makkah/Umm al-Qura, Karachi, Dubai, Kuwait, Qatar,
  Singapore, Turkey, Tehran, and custom angles), asr madhab (Standard/Hanafi),
  higher-latitude rule, and manual or system-provided coordinates. Times are
  computed locally — no network dependency for the core function.
- **Location:** manual entry (lat/long, city search is a later slice) or the
  OS location permission, requested explicitly, stored locally only.
- **Iqomah customization:** per-prayer Iqomah offsets in minutes (e.g. Fajr
  +25, Dhuhr +15, Jum'ah manual), because Iqomah differs from masjid to
  masjid. The dashboard and the Solah app show both the adhan time and the
  user's Iqomah time.
- **Solah Lock:** when a prayer's adhan or the user's Iqomah time arrives
  (configurable which), the browser enters the solah state: a full-surface
  modal with the entering adhkar, the current prayer's name and a countdown,
  rendered above the chrome; new navigation is refused while the lock is
  held, and reopening or focusing the browser re-presents the modal until the
  user confirms "I have performed the solah" (single tap, no guilt mechanics).
  A hard "strict" option (Azm-style) requires the confirmation before any
  dismiss; a gentle option allows snooze-in-minutes chosen consciously.
  The lock never fires when the user has marked themselves exempt (traveller,
  ill) via settings — the Shariah grants the concession and the product
  must honor it.

### 3.6 Hijri-first Calendar

- A calendar app whose first page is the Hijri month (Umm al-Qura reckoning,
  user day-adjustment of −2..+2 for local moon sighting), with Gregorian
  shown secondarily in each cell.
- Islamic dates flagged (the 13th/14th/15th white days, Ramadan, the two
  Eids, Ashura, Arafah, Mawlid displayed as a note only), rendered from the
  same reckoning, never invented.
- Date navigation is Hijri-first: month grid, today button, jump to date; a
  compact month strip also appears in the dashboard date line.

### 3.7 Sky Adhkar Animation

- Animated authentic adhkar in Arabic script drift slowly across the sky
  region of the new tab (different sets for day and night, e.g. morning
  adhkar by day, sayyid al-istighfar and sleeping adhkar themes by night),
  as soft, low-contrast calligraphy that never competes with the wordmark or
  clock.
- The sky band is a **reserved layer**: layout assigns it explicit bounds and
  the animation layer paints strictly inside them; no dashboard content,
  pane, popover or menu may paint above it (enforced in composition and
  covered by a layout regression test). Reduced-motion settings replace the
  animation with a still, gentle rotation.
- Every phrase shown is authentic adhkar from the bundled corpus with its
  reference; THE NAMES OF ALLAH Exalted Be He appear only in forms attested
  by that corpus.

### 3.8 Noor Search — the Shariah-Compliant Search Engine

Noor Search is built from the ground up inside the browser as its own engine
layer and first-class results surface, with a differentiated covenant: the
search that guards your gaze and your time.

- **Own engine layer (`noor/`):** an inverted index over the bundled authentic
  Islamic corpus (Qur'an, hadith, adhkar, plus a curated index of sound
  Islamic reference pages), with Arabic-script aware tokenization (alef
  forms, tashkeel stripping, ta-marbuta/ha normalization) and BM25 ranking.
  Queries against the local index run fully offline.
- **Web tier:** for general web queries Noor aggregates from
  privacy-respecting, keyless web sources and renders results in its own UI;
  no query leaves the browser except to fetch results, no identifiers,
  no cookies, no profiling, POST-borne queries where the source supports it.
  The honest positioning, stated in-product and here: broad-web scale indexes
  rivaling Bing's crawl are outside any single repository; Noor's ground-up
  layer is the index, ranking, filtering and UI, with aggregation for
  long-tail web coverage — the Islamic-first vertical and the privacy model
  are what no generic engine offers.
- **Shariah filter:** default-on. Two mechanisms, both from the browser's own
  native blocker: (1) haram-category filter lists applied to every Noor
  result and, when the user enables "guarded browsing", to all browsing;
  (2) query-level safe fallback — results from filtered domains are demoted
  or hidden, and image/video-heavy result classes are text-first. The filter
  state is visible in the UI at all times; disabling it is an explicit,
  remembered choice.
- **Results surface:** Noor's own page — instant answers from the local
  corpus (a Qur'an query offers the ayah card directly; a hadith query the
  hadith card), web results with clean typography, deep-link actions into the
  Islamic apps, keyboard-first navigation, and zero sponsored content ever.

### 3.9 Productivity Suite — Tasks/PM and Richer Notes

- **Tasks → Project management:** build on the existing tasks feature:
  projects (grouping), priority, due dates with Hijri-first display,
  a board view (columns: planned / today / in progress / done) alongside the
  existing list, and a "today" plan tied to the dashboard glance. No existing
  task data is migrated or removed; new fields are additive.
- **Richer notes:** the existing tiptap notes gain tag-based organization and
  an inline "from Qur'an/Hadith" reference block that can cite an ayah or
  hadith into the note with proper attribution.
- **Dashboard tie-in:** today's tasks, due counts and pinned notes appear in
  Zone D (3.1).

### 3.10 Startup Sounds — Bismillah and Tahlil

- The single Zephium intro sound is **removed** and replaced by a native
  startup sequence, bundled and played by the same native module
  (`desktop/src/intro_sound.rs` discipline preserved: chrome can only ask for
  it to start; the asset set is fixed; the chrome's `autoplay=()` policy is
  untouched):
  1. **Bismillah** (constant) — Qari recitation.
  2. **Tahlil** (constant) — "Laa ilaaha illa-LLAH" Qari recitation.
  3. **Random authentic adhkar** (one, randomized per start) from the bundled
     corpus audio set.
- Formats follow the platform decoders (m4a/AAC on macOS, IMA-ADPCM WAV on
  Windows), converted from the source Qari MP3s with ffmpeg; attribution and
  licenses recorded in `docs/islamic/AUDIO-ATTRIBUTION.md`.
- Settings: enable/disable, volume-preserving respect for the OS mixer,
  quiet-hours opt-out. The sequence is skippable mid-play (Esc / second
  launch) and never blocks startup.

## 4. Architecture Conformance

All implementation must conform to the repository's own architecture docs
(`docs/architecture.md`, `docs/frontend.md`) and AGENTS.md:

- **Layers:** Islamic product views live in `frame/src/features/islamic/*`
  (components/lib/tests), shared pure logic (hijri conversion, prayer-time
  astronomy, corpus search) in `frame/src/shared/islamic/*`, dashboard
  composition in `features/newtab`, durable settings through the domain layer
  and generated IPC, never hand-written wire types.
- **Domain authority:** anything durable (khatmah progress, adhkar settings,
  solah/Iqomah config, Azm covenants, lock state) is owned by Rust and
  admitted through typed commands; the frame projects intent and renders
  projections. Feature-local ephemeral state stays in the feature.
- **Rust surfaces:** new native capabilities are added as small, well-bounded
  commands and events beside the existing ones: the startup sound sequence
  (extending `intro_sound.rs`), solah-lock navigation gating (engine-level
  refusal while locked), and notification raising for reminders. No parallel
  wire schemas; bindings regenerated, never hand-edited.
- **Styles:** semantic tokens only (no raw hex in components), component-owned
  styles, Hugeicons icon set only — no emojis anywhere — keyboard/focus
  behavior and reduced-motion respected on every new surface.
- **Data files:** bundled corpora are lazy-loaded JSON modules inside
  `shared/islamic/data/`, integrity-checked (sha256 recorded in the data
  manifest), and never fetched at runtime from unverified origins.

## 5. Data and Audio Sources (authenticity policy)

| Corpus | Source | License / status |
| --- | --- | --- |
| Qur'an Uthmani text + English (Sahih Int.) | quran.com API v4 / fawazahmed0 quran-json (CC0) | Open datasets, verified against the Madani mushaf |
| Per-ayah recitation | everyayah.com archive, Mishary Rashid al-Afasy 128 kbps | Freely distributed recitation archive |
| Hadith (Bukhari, Muslim) | fawazahmed0/hadith-json open datasets | Public domain collections |
| Adhkar corpus | Hisn al-Muslim open JSON editions | Freely distributed |
| Startup/adhkar audio | everyayah.com and archive.org public Qari recordings | Freely distributed; attribution recorded |

Every dataset commit records source URL, retrieval date (Hijri-first) and
sha256 in `docs/islamic/DATA-MANIFEST.md`. Nothing enters the bundle without
that record. No TTS for Qur'an, hadith or adhkar, per protocol 5.2.

## 6. Security and Privacy Requirements

- The chrome keeps its production CSP and `autoplay=()` policy; all Islamic
  surfaces render inside the existing chrome trust boundary; no new remote
  script, style or font origin is introduced (Arabic webfont is bundled).
- Reminder notifications use the existing native notification path with
  bounded payload (adhkar text + reference only), never URLs of private
  browsing.
- Solah Lock navigation gating is enforced in the Rust engine layer, not by
  frontend concealment: while locked, navigation intents are refused
  server-side of the UI.
- Search queries to web sources carry no user identifiers; the Shariah filter
  lists come from the existing native blocker pipeline with its update
  discipline.
- All corpora are static bundled data — no runtime code from data files;
  JSON parsing is schema-validated at load; malformed data fails closed.
- No analytics, no telemetry, no account requirement for any Islamic feature;
  settings live in the existing local, per-profile store.

## 7. Platform and Releases

- **Mobile responsiveness:** every new dashboard and app surface is responsive
  (phone portrait ≥360 px, tablet, desktop) without feature loss; the frame's
  existing compact layouts are extended, not forked.
- **Android APK:** a Tauri-based Android build of the mobile experience,
  signed with a self-issued release keystore (free signing), produced locally
  in this repository's tooling (never depending on hosted CI), and placed in
  `release/` with its signing notes.
- **Windows EXE:** the Windows desktop build produced locally (LLVM-Mingw/
  cargo-xwin cross toolchain if no Windows host is available), installer/
  portable artifacts placed in `release/`; signing uses the free option
  available on the platform and any limitation (e.g. SmartScreen reputation)
  is stated honestly in the release notes rather than hidden.
- Release artifacts are final installables: download and run — no further
  build steps demanded of the user. Provenance (tool versions, hashes) is
  recorded in `release/RELEASE-NOTES.md`.

## 8. Quality Gates and Battle-Testing

- Every slice passes: `pnpm --dir frame run check` (typecheck, eslint
  zero-warnings, stylelint, prettier, knip, unit tests) for frame work;
  `cargo fmt --check` and targeted `cargo clippy -D warnings` for touched
  crates; the full workspace gates before release slices.
- New pure logic (hijri conversion, prayer times, corpus search, khatmah
  scheduler) ships with unit tests including malformed-input and boundary
  cases (high-latitude days, Hijri month lengths, empty corpora).
- Live battle-testing: the frame build is exercised (component tests), the
  dashboard renders all zones under 360 px / 768 px / 1280 px, the startup
  sequence plays in order, the lock modal blocks navigation, reminders fire
  at the configured interval, and the search surface answers offline corpus
  queries — each verified by test or by a recorded run before its slice
  commit is declared done.

## 9. Rollout Slices (commit-per-slice discipline)

| Slice | Delivers |
| --- | --- |
| S1 | Islamic data foundation: hijri/prayer-time libs + bundled corpora + tests |
| S2 | Startup sound sequence (Bismillah, Tahlil, random adhkar) + attribution docs |
| S3 | New-tab dashboard zones A–E + sky adhkar animation + responsiveness |
| S4 | Qur'an app (reader, recitation, bookmarks, resume) |
| S5 | Khatmah plans + Azm mode |
| S6 | Hadith app + daily hadith |
| S7 | Adhkar app + reminder engine + audio |
| S8 | Solah app + Iqomah + Solah Lock |
| S9 | Hijri-first calendar |
| S10 | Noor Search engine + results surface + Shariah filter |
| S11 | Tasks/PM enrichment + notes reference blocks + dashboard tie-in |
| S12 | Mobile responsiveness hardening + settings consolidation |
| S13 | Security review pass, full quality gates, release builds (APK, EXE) into `release/` |

Each slice is committed and pushed (protocol-wrapped message, hash-verified)
before the next begins; the worklog records every slice Hijri-first.

## 10. Decisions Already Made (recorded defaults)

- Prayer-time default convention: MWL, asr Standard — user-changeable.
- Hijri reckoning: Umm al-Qura via the platform calendar with ±2-day manual
  adjustment; the product never claims moon-sighting authority.
- Qari default: Mishary Rashid al-Afasy (128 kbps); additional Qaris are
  settings work in a later slice.
- Noor's broad-web tier aggregates keyless privacy-respecting sources; the
  product states this honestly rather than pretending to a full crawl.
- The startup sequence ships enabled with quiet-hours awareness; users can
  disable it in settings.

Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-Llah wahdaHu la sharika laH, wa ash-hadu anna Muhammadan Abduhu wa Rasooluh. Laa hawla wa laa quwwata illaa biLLAH. Hasbiyallaahu laa ilaaha illaa Huwa, 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Azeem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.
