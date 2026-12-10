<script lang="ts">
  import type { SolahPrayer } from "$shared/islamic";
  import { onMount } from "svelte";
  import * as m from "$shared/i18n/messages";
  import Button from "$shared/ui/Button";
  import Chip from "$shared/ui/Chip";
  import {
    CONVENTIONS,
    PRAYER_ORDER,
    notificationPermission,
    refreshNotificationPermission,
    requestNotificationPermission,
    type PrayerConvention,
  } from "$shared/islamic";
  import {
    solahConfig,
    setSolahConfig,
    nextSolah,
    todayTimes,
    type SolahConfig,
    } from "../../lib/islamic-state.svelte";

  let config = $state(solahConfig());
  let savedNote = $state("");
  let now = $state(new Date());

  const times = $derived(todayTimes(now, config));
  const coming = $derived(times === null ? null : nextSolah(times, nowMinute(), config));
  // The place starts empty and is filled from the saved config, so the
  // inputs are always the user's own editable state.
  let latText = $state("");
  let lonText = $state("");
  /** Whether this host offers notifications at all; decided once a page. */
  let notificationsExist = $state(typeof window !== "undefined" && "Notification" in window);

  function nowMinute(): number {
    return now.getHours() * 60 + now.getMinutes();
  }

  function clock(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const mm = Math.round(minutes % 60);
    return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  }

  $effect(() => {
    const timer = window.setInterval(() => (now = new Date()), 20000);
    return () => window.clearInterval(timer);
  });

  // The permission can change in the browser's own settings while the app
  // stands open; the answer is read again when the person comes back.
  $effect(() => {
    const reread = () => refreshNotificationPermission();
    window.addEventListener("focus", reread);
    return () => window.removeEventListener("focus", reread);
  });

  onMount(() => {
    config = solahConfig();
    latText = config.latitude === null ? "" : String(config.latitude);
    lonText = config.longitude === null ? "" : String(config.longitude);
  });

  async function save() {
    const lat = Number(latText);
    const lon = Number(lonText);
    const place =
      latText.trim() !== "" && lonText.trim() !== "" && Number.isFinite(lat) && Number.isFinite(lon)
        ? {
            latitude: Math.max(-90, Math.min(90, lat)),
            longitude: Math.max(-180, Math.min(180, lon)),
          }
        : { latitude: null, longitude: null };
    await setSolahConfig({ ...config, ...place });
    config = solahConfig();
    savedNote = m.islamic_saved();
  }

  async function allowNotifications() {
    await requestNotificationPermission();
  }

  const NAME_KEYS = {
    fajr: m.islamic_fajr,
    sunrise: m.islamic_sunrise,
    dhuhr: m.islamic_dhuhr,
    asr: m.islamic_asr,
    maghrib: m.islamic_maghrib,
    isha: m.islamic_isha,
  } as const;

  const PRAYERS: readonly SolahPrayer[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
</script>

<div class="solah">
  <header class="bar">
    <h3>{m.islamic_solah_times()}</h3>
    {#if coming}
      <Chip
        label={`${NAME_KEYS[coming.name]()} ${clock(coming.adhan)} · Iqomah ${coming.iqomah === null ? "—" : clock(coming.iqomah)}`}
      />
    {/if}
  </header>

  {#if times === null}
    <p class="empty">{m.islamic_solah_needs_place()}</p>
  {:else}
    <table class="times">
      <tbody>
        {#each PRAYER_ORDER as name (name)}
          <tr>
            <th scope="row">{NAME_KEYS[name]()}</th>
            <td>{clock(times[name])}</td>
            <td class="iqomah">
              {#if name !== "sunrise" && config.iqomah[name] !== undefined}
                <span>+{config.iqomah[name]} {m.islamic_iqomah_short()}</span>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}

  <section class="place">
    <h3>{m.islamic_place_and_iqomah()}</h3>
    <div class="row">
      <label>
        {m.islamic_latitude()}
        <input type="text" inputmode="decimal" bind:value={latText} size="10" />
      </label>
      <label>
        {m.islamic_longitude()}
        <input type="text" inputmode="decimal" bind:value={lonText} size="10" />
      </label>
      <label>
        {m.islamic_method()}
        <select
          value={config.convention}
          onchange={(event) =>
            (config = { ...config, convention: event.currentTarget.value as PrayerConvention })}
        >
          {#each Object.keys(CONVENTIONS) as option (option)}
            <option value={option}>{option}</option>
          {/each}
        </select>
      </label>
      <label>
        {m.islamic_asr()}
        <select
          value={config.asr}
          onchange={(event) =>
            (config = { ...config, asr: event.currentTarget.value as SolahConfig["asr"] })}
        >
          <option value="standard">{m.islamic_asr_standard()}</option>
          <option value="hanafi">{m.islamic_asr_hanafi()}</option>
        </select>
      </label>
      <label class="strict">
        <input
          type="checkbox"
          checked={config.strict}
          onchange={(event) => (config = { ...config, strict: event.currentTarget.checked })}
        />
        {m.islamic_strict()}
      </label>
      <label class="strict">
        <input
          type="checkbox"
          checked={config.exempt}
          onchange={(event) => (config = { ...config, exempt: event.currentTarget.checked })}
        />
        {m.islamic_exempt()}
      </label>
      <label>
        {m.islamic_lock_at()}
        <select
          value={config.lock.at}
          onchange={(event) =>
            (config = {
              ...config,
              lock: { at: event.currentTarget.value as SolahConfig["lock"]["at"] },
            })}
        >
          <option value="adhan">{m.islamic_remind_adhan()}</option>
          <option value="iqomah">{m.islamic_remind_iqomah()}</option>
        </select>
      </label>
      <Button size="compact" onclick={() => void save()}>{m.islamic_save()}</Button>
      <span class="note">{savedNote}</span>
    </div>
    <div class="row iqomah-row">
      {#each ["fajr", "dhuhr", "asr", "maghrib", "isha"] as prayer (prayer)}
        <label>
          {NAME_KEYS[prayer as keyof typeof NAME_KEYS]()}
          {m.islamic_iqomah_short()}
          <input
            type="number"
            min="0"
            max="90"
            value={config.iqomah[prayer as keyof SolahConfig["iqomah"]] ?? 0}
            oninput={(event) => {
              const next = Number(event.currentTarget.value);
              if (Number.isFinite(next) && next >= 0 && next <= 90) {
                config = {
                  ...config,
                  iqomah: { ...config.iqomah, [prayer]: Math.round(next) },
                };
              }
            }}
          />
        </label>
      {/each}
    </div>
    <p class="note">{m.islamic_iqomah_note()}</p>
  </section>

  <section class="reminders">
    <h3>{m.islamic_solah_reminders()}</h3>
    <div class="row">
      <label class="switch-line">
        <input
          type="checkbox"
          checked={config.reminders.enabled}
          onchange={(event) =>
            (config = {
              ...config,
              reminders: { ...config.reminders, enabled: event.currentTarget.checked },
            })}
        />
        {m.islamic_reminders_on()}
      </label>
      <label>
        {m.islamic_remind_at()}
        <select
          value={config.reminders.at}
          onchange={(event) =>
            (config = {
              ...config,
              reminders: {
                ...config.reminders,
                at: event.currentTarget.value as SolahConfig["reminders"]["at"],
              },
            })}
        >
          <option value="adhan">{m.islamic_remind_adhan()}</option>
          <option value="iqomah">{m.islamic_remind_iqomah()}</option>
        </select>
      </label>
      {#each PRAYERS as prayer (prayer)}
        <label class="switch-line">
          <input
            type="checkbox"
            checked={config.reminders.per[prayer] !== false}
            onchange={(event) =>
              (config = {
                ...config,
                reminders: {
                  ...config.reminders,
                  per: { ...config.reminders.per, [prayer]: event.currentTarget.checked },
                },
              })}
            aria-label={m.islamic_reminder_for({ name: NAME_KEYS[prayer]() })}
          />
          {NAME_KEYS[prayer]()}
        </label>
      {/each}
      <Button size="compact" onclick={() => void save()}>{m.islamic_save()}</Button>
      <span class="note">{savedNote}</span>
    </div>
    <div class="row">
      {#if !notificationsExist}
        <span class="note">{m.islamic_notification_unsupported()}</span>
      {:else if notificationPermission() === "granted"}
        <span class="note">{m.islamic_notification_granted()}</span>
      {:else if notificationPermission() === "denied"}
        <span class="note">{m.islamic_notification_denied()}</span>
      {:else}
        <Button size="compact" onclick={() => void allowNotifications()}>
          {m.islamic_notification_allow()}
        </Button>
        <span class="note">{m.islamic_notification_default()}</span>
      {/if}
    </div>
  </section>
</div>

<style>
  .solah {
    display: grid;
    gap: 12px;
    min-width: 0;
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  .bar h3,
  .place h3,
  .reminders h3 {
    margin: 0;
    font-size: var(--font-size-body);
    color: var(--color-ink-subtle);
  }

  .reminders {
    display: grid;
    gap: 10px;
  }

  .switch-line {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .times {
    border-collapse: collapse;
    max-inline-size: 420px;
  }

  .times th,
  .times td {
    text-align: start;
    padding: 6px 12px;
    font-weight: 400;
    border-block-end: 1px solid var(--color-border);
  }

  .iqomah {
    color: var(--color-ink-subtle);
    font-size: var(--font-size-body);
  }

  .place {
    display: grid;
    gap: 10px;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  .row label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--color-ink-subtle);
  }

  .row input,
  .row select {
    box-sizing: border-box;
  }

  .note {
    color: var(--color-ink-subtle);
    font-size: var(--font-size-body);
  }

  .empty {
    padding: 16px;
    border-radius: var(--radius-card);
    background: var(--color-card);
    box-shadow: 0 0 0 1px var(--color-border);
    color: var(--color-ink-subtle);
  }
</style>
