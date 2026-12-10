import type { KnipConfig } from "knip";

// 2026-09-11, steps 3 and 6: audit exports as modules gain public APIs;
// remove unused Work kit and migrate retained primitives. No new files are exempt.
const config = {
  ignoreIssues: {
    // 2026-12-10: the Islamic day hub re-exports the solah defaults and
    // helpers its components and day tests consume; knip does not trace
    // the module shape, as with the other svelte.ts entries below.
    "src/features/newtab/lib/islamic-state.svelte.ts": ["exports"],
    // 2026-12-10: the solah defaults and helpers on the index are consumed
    // only by the Islamic day hub, whose imports knip cannot trace.
    "src/shared/islamic/index.ts": ["exports"],
    "src/features/essentials/components/EssentialsEmpty.svelte": ["files"],
    "src/features/settings/lib/preview.svelte.ts": ["exports"],
    "src/session/sidebar-mode.svelte.ts": ["exports"],
    "src/domain/tabs/tabs.svelte.ts": ["exports"],
    "src/domain/blocker/blocker.svelte.ts": ["exports", "types"],
    "src/domain/extensions/extensions.svelte.ts": ["exports"],
    "src/session/tools.svelte.ts": ["exports"],
    "src/domain/appearance/theme.ts": ["types"],
    "src/features/tabs/lib/sidebar-model.ts": ["types"],
    "src/features/settings/lib/catalog.ts": ["types"],
  },
} satisfies KnipConfig;
export const migrationIssues = config.ignoreIssues;
