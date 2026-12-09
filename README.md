Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-Llah wahdaHu la sharika laH, wa ash-hadu anna Muhammadan Abduhu wa Rasooluh. Laa hawla wa laa quwwata illaa biLLAH. Hasbiyallaahu laa ilaaha illaa Huwa, 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Azeem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.

# IMuslim Browser Betaz

A production browser for the Muslims, Muslim-first and Akhirah-focused:
the Qur'an, hadith, adhkar, solah times with Iqomah and a Solah Lock, a
khatmah with Azm, a Hijri-first calendar, Noor search over the bundled
authentic corpora, and the opening adhkar at every launch, upon the full
capabilities of a modern browser.

Built upon the Zephium browser project (name credit): a Rust browser on
the operating system's own web engine, with native ad and tracker blocking,
tasks, notes, and a Work environment. MPL-2.0 applies to that foundation,
and its license notices are retained.

## The Islamic suite

- **New tab**: the sky carries drifting Arabic adhkar (day and night), and
  the dashboard shows the Hijri-first date, the ayah of the day, the hadith
  of the day, an adhkar, the next solah with the user's Iqomah, the
  khatmah's remaining pages, and actions into every app surface.
- **Qur'an**: the whole mushaf offline, reading by page, khatmah plans at
  morning, evening and every new tab, and Azm — the strict resolution,
  released only by typing Bismillah.
- **Hadith**: Sahih al-Bukhari and Sahih Muslim bundled, browsable and
  searchable in Arabic and English.
- **Adhkar**: Hisn Muslim's occasions with counters, and periodic reminders
  (toast or modal, with quiet hours).
- **Solah**: times computed on the device (no network), eleven published
  conventions, per-prayer Iqomah offsets, and a lock window at Iqomah.
- **Noor search**: an on-device engine over the bundled corpora, with
  Arabic-aware normalization and BM25 ranking. Nothing leaves the browser.

## Development

Toolchains are pinned (`rust-toolchain.toml`, `.node-version`,
`package.json`). From the root:

```sh
pnpm install --frozen-lockfile
pnpm --dir frame run i18n
pnpm --dir frame run check
pnpm --dir frame run build
cargo fmt --all -- --check
```

See `AGENTS.md`, `CONTRIBUTING.md`, `docs/architecture.md` and
`docs/frontend.md` before changing code, and `Core_Working_Protocol.md`
before anything: it binds every agent and contributor working here.

## Documentation

- `docs/islamic/PRODUCT-SPECS.md` — the authoritative product specification
- `docs/islamic/WORKLOG.md` — the worklog, dated Hijri-first
- `docs/islamic/DATA-MANIFEST.md` — provenance and integrity of every
  bundled corpus
- `docs/islamic/AUDIO-ATTRIBUTION.md` — the reciters and sources
- `release/README.md` — the release paths and their honest status

## Releases

Release installables belong in `release/`. The repository carries hosted
release workflows; the local build and signing recipes are recorded in
`release/README.md` and are to be run as the protocol requires, verified
before anything is declared released.
