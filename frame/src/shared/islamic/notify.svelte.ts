/** The Notification API, wrapped so the Islamic reminders can speak and
 *  honestly say when they cannot. The browser's own permission flow is
 *  followed, never bypassed; a host without notifications, or one that has
 *  been denied, degrades to the page's own notice — and the host is
 *  injectable so the tests can answer for the browser. */

export type NotificationHost = {
  /** Whether this environment offers notifications at all. */
  supported: () => boolean;
  /** The permission as the host holds it right now. */
  permission: () => NotificationPermission;
  /** Runs the browser's own permission flow. */
  request: () => Promise<NotificationPermission>;
  /** Raises one notification. */
  raise: (title: string, body: string) => void;
};

/** The browser's own host: the page's Notification, no more. */
function systemHost(): NotificationHost {
  return {
    supported: () => typeof window !== "undefined" && "Notification" in window,
    permission: () =>
      typeof window !== "undefined" && "Notification" in window
        ? Notification.permission
        : "denied",
    request: async () => {
      if (!(typeof window !== "undefined" && "Notification" in window)) return "denied";
      return Notification.requestPermission();
    },
    raise: (title, body) => {
      new Notification(title, { body });
    },
  };
}

let host = systemHost();
let permission = $state<NotificationPermission | "unsupported">(
  host.supported() ? host.permission() : "unsupported",
);

/** Answers for the browser: a test or an alternative host. Null brings the
 *  system host back. */
export function setNotificationHost(next: NotificationHost | null): void {
  host = next ?? systemHost();
  refreshNotificationPermission();
}

/** Reads the permission again from the host. The answer can change in the
 *  browser's own settings while the app stands open, so hosts re-ask when
 *  the person comes back. */
export function refreshNotificationPermission(): void {
  permission = host.supported() ? host.permission() : "unsupported";
}

/** The permission as it last read: granted, denied, default (the browser
 *  would ask first) or unsupported (this host cannot raise any). */
export function notificationPermission(): NotificationPermission | "unsupported" {
  return permission;
}

/** Whether a notification raised now would actually be seen. */
export function canNotify(): boolean {
  return permission === "granted";
}

/** Runs the browser's own permission flow and reports what it answered. A
 *  host without notifications answers "unsupported" without asking. */
export async function requestNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (!host.supported()) {
    permission = "unsupported";
    return "unsupported";
  }
  const answer = await host.request();
  permission = answer;
  return answer;
}

/** Raises one notification, and says whether it went out. A denied or
 *  unsupported host answers false — the caller shows the notice in the page
 *  instead, so a reminder is never lost to silence. */
export function raiseNotification(title: string, body: string): boolean {
  if (!canNotify()) return false;
  try {
    host.raise(title, body);
    return true;
  } catch {
    return false;
  }
}
