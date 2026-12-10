<script lang="ts">
  import { Cancel01Icon } from "@hugeicons/core-free-icons";
  import * as m from "$shared/i18n/messages";
  import { tabs, webEngine } from "$domain/tabs";
  import IconButton from "$shared/ui/IconButton";

  /**
   * The stage a plain WebView host shows instead of the native engine's own
   * page views: one sandboxed frame per tab with a page in it, the active
   * tab's frame in front. The chrome above it — the address field, the
   * sidebar, the new tab dashboard — stays exactly the chrome the desktop
   * runs; only the page surface is local.
   *
   * The sandbox withholds what the host cannot honour:
   * - no `allow-same-origin`: a page keeps an opaque origin, so its script
   *   can never reach the application's document, storage or chrome events,
   *   and cannot strip its own sandbox;
   * - no `allow-popups` / `allow-popups-to-escape-sandbox`: the Android host
   *   runs with multiple windows disabled, so a popup would replace the
   *   whole browser view; popup links simply do not open;
   * - no `allow-top-navigation`: a page must not steer the chrome itself.
   */
  let noticeDismissed = $state(false);

  // Only tabs with somewhere to go get a frame; the blank tab's surface is
  // the new tab dashboard, which the shell draws on its own.
  let framed = $derived(tabs.tabs().filter((tab) => (tab.url ?? null) !== null));
  let activeId = $derived(tabs.activeId());
  let activeTab = $derived(tabs.activeTab());
  let loading = $derived(activeTab?.loading === true && activeId !== null);
</script>

<div class="web-stage" data-loading={loading || undefined}>
  <div class="web-progress" aria-hidden="true"></div>
  {#each framed as tab (tab.id)}
    {#key `${tab.id}:${webEngine.viewToken(tab.id)}`}
      <iframe
        class="web-frame"
        title={tab.title || m.untitled_tab()}
        src={tab.url ?? undefined}
        hidden={tab.id !== activeId}
        sandbox="allow-scripts allow-forms"
        onload={() => webEngine.committed(tab.id)}
      ></iframe>
    {/key}
  {/each}
  {#if !noticeDismissed}
    <p class="web-notice" role="note">
      <span class="web-notice-text">{m.webview_local_restricted()}</span>
      <IconButton
        icon={Cancel01Icon}
        label={m.panel_close()}
        size={14}
        buttonSize={26}
        onclick={() => (noticeDismissed = true)}
      />
    </p>
  {/if}
</div>

<style>
  .web-stage {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    min-width: 0;
    overflow: hidden;
    border-radius: var(--content-radius);
    background: var(--color-canvas);
  }

  /* The frame fills the pane; the chrome owns everything above it. */
  .web-frame {
    flex: 1;
    min-height: 0;
    width: 100%;
    border: 0;
    background: var(--color-canvas);
  }

  .web-frame[hidden] {
    display: none;
  }

  /* A load in front draws its own hairline at the pane's top edge, the way
     the chrome's progress reads elsewhere, so waiting is never silent. */
  .web-progress {
    position: absolute;
    inset-block-start: 0;
    inset-inline: 0;
    height: 2px;
    background: var(--color-accent);
    opacity: 0;
    transition: opacity var(--motion-fast) var(--ease-out);
  }

  .web-stage[data-loading] .web-progress {
    opacity: 1;
  }

  /* What the local view cannot do is said once, where the person can read
     it, instead of a page that quietly misbehaves. */
  .web-notice {
    display: flex;
    align-items: center;
    gap: 4px;
    padding-inline: 10px 4px;
    padding-block: 2px;
    background: var(--color-control);
    color: var(--color-label-secondary);
    font-size: 11.5px;
    line-height: 1.35;
  }

  .web-notice-text {
    flex: 1;
    min-width: 0;
  }
</style>
