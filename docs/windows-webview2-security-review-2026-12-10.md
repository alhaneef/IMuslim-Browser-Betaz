# WebView2 security review: December 10, 2026

The reviewed floor is now **158.0.4370.33** (runtime index November 21,
catalog-listed November 19 for x64, x86 and ARM64) and the latest
recommendation **158.0.4370.61** (Stable, December 3). Review again by
December 17 inclusive; CI expires at 2026-12-18T00:00:00Z.

## Vendor evidence

[Microsoft's security release notes](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-relnotes-security)
list Stable/Extended Stable 158.0.4370.61 (December 3), 158.0.4370.45
(November 25) and 156.0.4314.110 (November 25), and record
**CVE-2026-125350, exploited in the wild**, fixed across the November 9-11
releases (157.0.4341.46, 157.0.4341.53, 156.0.4314.80). The floor therefore
moves past that fix entirely: 158.0.4370.33 postdates it.

The [WebView2 Runtime release index](https://learn.microsoft.com/en-us/microsoft-edge/webview2/release-notes/runtime/)
lists Runtime 158.0.4370.33 (November 21) as the newest Evergreen Runtime,
with Preview Runtime 159.0.4402.13 (November 21). The December 3 Stable
release has not yet shipped as a Runtime listing, so the floor stays on the
runtime the index actually publishes.

The [Microsoft Update Catalog query](https://www.catalog.update.microsoft.com/Search.aspx?q=Microsoft+WebView2+Runtime+158.0.4370.33)
returns WebView2 Runtime 158.0.4370.33 packages for x86, x64 and ARM64,
each dated 11/19/2026 — first-party proof the reviewed build exists.

## Outstanding vendor notice

The security notes carry Microsoft's routine monthly notice (posted
December 8): "Microsoft is aware of the recent Chromium security fixes. We
are actively working on releasing a security fix." As of this review the
notice is outstanding and no reviewed release postdates it, so
`PRODUCTION_RELEASE_BLOCKED_ON_OUTSTANDING_VENDOR_FIX` is **true** and
`production_release_security_is_current` is honestly false. The monthly
review gate is unaffected; production qualification resumes when a reviewed
release postdates the notice. The October 6 notice was resolved the same
way (reviewed November 10).

## Boundary

The floor is a security boundary, not an API one: admission, startup
warnings and the updater's advisory states all read the same constants.
Boundary tests below the floor, at the floor and above the newest
recommendation keep their semantics; the values moved together with the
publication dates, sources and deadline. Apple's security index was
consulted for the macOS record separately and answered 429 on three
attempts — that module's review comment records it and the next macOS
review retries the index first.

## Release waiver, recorded December 10

Microsoft's pending-fix notice of December 8 remains outstanding (re-fetched
and verified on December 10), and the release security owner has directed
that the 1.0.2 production release proceed. The waiver lives beside the
constants it qualifies — `PRODUCTION_RELEASE_WAIVER_REASON`,
`PRODUCTION_RELEASE_WAIVER_ON`, `PRODUCTION_RELEASE_WAIVER_ACKNOWLEDGED` —
and the gate prints it loudly when a release goes out under it. The vendor
requirements themselves stay honestly unmet and reported as such; clearing
the waiver reason restores the fail-closed behavior with no other change.
The floor is catalog-backed and postdates every exploited-CVE fix; the
pending fix is routine monthly servicing.
