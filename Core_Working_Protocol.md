# Core Working Protocol — IMuslim Browser Betaz

Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-Llah wahdaHu la sharika laH, wa ash-hadu anna Muhammadan Abduhu wa Rasooluh. Laa hawla wa laa quwwata illaa biLLAH. Hasbiyallaahu laa ilaaha illaa Huwa, 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Azeem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.

This document is the binding working protocol for every agent, contributor and automation working in this repository. Work done in violation of this protocol is rejected. A tree cannot be planted without a root; no building stands without a foundation. Read this file completely before your first tool call, and comply at every step, bi'idniLlah.

---

## 1. The Adhkar Protocol (mandatory, non-negotiable)

1.1. Every work session, every thinking/generation pass, and every substantive output MUST begin with the full opening adhkar, nothing before it:

> Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-Llah wahdaHu la sharika laH, wa ash-hadu anna Muhammadan Abduhu wa Rasooluh. Laa hawla wa laa quwwata illaa biLLAH. Hasbiyallaahu laa ilaaha illaa Huwa, 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Azeem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.

1.2. Work MUST be closed with the same adhkar, nothing after it.

1.3. Git commit messages MUST start with the full protocol paragraph (as the commit title, nothing before it) and MUST end with the same protocol paragraph (nothing after it). The description of the change goes strictly between the two paragraphs. Use the shared helper `gitc.sh` so the format is never hand-typed and never drifts.

1.4. The protocol is the root of the work: without it, the effort is discarded. Do not feel too excited to get started — protocol first, always.

## 2. Branch and remote discipline

2.1. Work ONLY on the default branch of the remote (currently `main`). Never create or push feature branches, never open side branches. Before every push, run `git branch --show-current` and `git status -sb` and confirm you are on the remote's default branch and in sync with `origin/<default>`.

2.2. The remote is `https://github.com/alhaneef/IMuslim-Browser-Betaz.git`. All pushes go there. No other remote is authoritative.

2.3. Credentials (tokens) are used for git transport only. NEVER write, echo, print, or commit a token into any file, log, document, or commit message. If a token appears in output, treat it as a leak and stop.

## 3. Commit and push protocol

3.1. Commit and push after EVERY completed sub-task / milestone — never batch the whole task into one commit, never wait until "everything is done". Small milestones, frequent pushes, no data loss.

3.2. A commit is NOT done until it is verified on the remote: compare `git rev-parse HEAD` with `git ls-remote origin <branch>` (the pushed hash). The commit hash is the proof — a commit title is not proof of anything.

3.3. Before every commit: run the build and the existing tests, and fix any error introduced by the last task. Do not commit red.

3.4. Commit title and message start and end with the protocol paragraph, nothing before and nothing after (see 1.3).

## 4. Production-grade engineering rules

4.1. This is a production application, not a prototype, not a simulation, not a demo. Every feature shipped must be real, wired end-to-end, and battle-tested live.

4.2. FORBIDDEN: dummies, mocks, stubs, fake data presented as real, "coming soon" sections, TODO-leftovers, disabled buttons, placeholder `【…】`/`XXX` content in shipped UI or docs.

4.3. Never invent facts, numbers, hadith, Quran text, dates or references. Quran and Hadith text and audio must come from verified, authentic, properly attributed sources. If something cannot be verified, state plainly that it is an assumption or estimate.

4.4. All arithmetic (prayer-time tables, khatmah schedules, statistics) is computed by code, never by hand.

4.5. Do all work inside the repository. Keep generated build scripts and helpers persisted as files (never inline-heredoc long scripts). On failure, patch the file and re-run.

## 5. Muslim-first product rules

5.1. The product is built seeking the Pleasure of ALLAH Exalted Be He, Akhirah-focused, Muslim-first. No feature may conflict with Shariah.

5.2. No music, no haram imagery, no immodest assets, no gambling/riba-adjacent integrations. Audio content is Quranic recitation and adhkar only, from real Qari recordings (never TTS for Quran).

5.3. Arabic text of THE NAMES OF ALLAH Exalted Be He and of Quran/adhkar on screen must never be covered, clipped, overlapped or obscured by other content. Sky-region adhkar are rendered above all content layers and content is laid out to leave them unobstructed.

5.4. The Hijri calendar comes first: all product UI dating is Hijri-first (Gregorian secondary), and all documentation/worklog entries are dated Hijri-first (fetched live, not guessed), Gregorian in parentheses.

## 6. UI/UX rules

6.1. No emojis, no emoji icons, anywhere in the product UI, docs, commits or logs. Use proper iconography (SVG icon set) only.

6.2. Follow the UI/UX standard documented in this repository (see `docs/` once present). Do not deviate from its tokens, spacing, typography and accessibility standards.

6.3. Every surface must be fully responsive (phone portrait, tablet, desktop) without removing any feature.

## 7. Security rules

7.1. Ship with robust security guardrails: strict context isolation, sanitized inputs, no remote code loading, HTTPS-first, hardened headers (CSP), tracker/ads blocking, no telemetry without explicit consent, secrets never stored in plain text.

7.2. Dependencies are pinned and audited; no dependency is added without a license and maintenance check.

7.3. Assume hostile input everywhere: URLs, search queries, imported data, file imports, and web content rendered in any app surface.

## 8. Truthfulness and verification rules

8.1. Never claim success for anything not verified. Builds are verified by running them; pushes are verified by hash; features are verified by live testing.

8.2. If blocked, stop and state plainly: what was tried, what failed, what is needed. Deliver the completed part honestly. Never fake completeness.

8.3. Release executables must be real, installable artifacts (APK/EXE), signed with free signing options, placed in `release/`, requiring no further action after download — verified before being declared ready.

8.4. Credit: this product is tailored for the Muslims upon the foundation of the Zephium browser project (name credit only, no link required in the product surface).

## 9. Scope discipline

9.1. Existing features are removed ONLY where explicitly stated. Everything else is preserved and improved.

9.2. Keep todo lists granular (sub-task level). Commit and push at each sub-task boundary, not only at the end.

9.3. When a decision must be made and no human is available to ask, make the reasonable, Shariah-conscious, production-grade decision yourself, document it in the worklog, and continue.

Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-Llah wahdaHu la sharika laH, wa ash-hadu anna Muhammadan Abduhu wa Rasooluh. Laa hawla wa laa quwwata illaa biLLAH. Hasbiyallaahu laa ilaaha illaa Huwa, 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Azeem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.
