# Data Manifest — Bundled Islamic Corpora

Bismillah. Every bundled dataset records its verified source, retrieval date
(Hijri-first) and sha256 here. Nothing enters the bundle without this record
(Core Working Protocol 5.2, PRODUCT-SPECS section 5).

Retrieved: 29 Jumada al-akhirah 1448 AH (2026-12-09)

| File | Source | Records | sha256 (first 16) |
| --- | --- | --- | --- |
| quran.json | api.alquran.cloud/v1/quran (quran-uthmani + en.sahih) | 6236 | 70d93109c7d708e3… |
| hadith-bukhari.json | github.com/AhmedBaset/hadith-json (the_9_books/bukhari.json) | 7277 | 8b7f367485e4005f… |
| hadith-muslim.json | github.com/AhmedBaset/hadith-json (the_9_books/muslim.json) | 7459 | 7d444dde24afb856… |
| adhkar.json | github.com/rn0x/Adhkar-json (Hisn Muslim, Saeed ibn Ali al-Qahtani) | 267 | 4e8a9a20c1389605… |

Runtime integrity: `frame/src/shared/islamic/data/integrity.json` carries the
full sha256 map; loaders verify files before use and fail closed on mismatch
(PRODUCT-SPECS section 6).

Adhkar recitation audio is not bundled wholesale (185 MB); the app bundles the
startup set below and streams per-entry audio on demand from the pinned,
manifested source (`https://cdn.jsdelivr.net/gh/rn0x/Adhkar-json@main/audio/`)
into an offline cache.
