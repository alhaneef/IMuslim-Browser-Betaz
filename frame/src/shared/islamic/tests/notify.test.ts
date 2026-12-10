import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  canNotify,
  notificationPermission,
  raiseNotification,
  refreshNotificationPermission,
  requestNotificationPermission,
  setNotificationHost,
  type NotificationHost,
} from "../notify.svelte";

/** A host that answers for the browser, and remembers what it was asked. */
function fakeHost(
  permission: NotificationPermission,
  supported = true,
  answer: NotificationPermission = permission,
): NotificationHost & { raised: { title: string; body: string }[]; asked: number } {
  const host = {
    raised: [] as { title: string; body: string }[],
    asked: 0,
    supported: () => supported,
    permission: () => permission,
    request: vi.fn(async () => {
      host.asked += 1;
      return answer;
    }),
    raise: (title: string, body: string) => {
      host.raised.push({ title, body });
    },
  };
  return host;
}

describe("notifications", () => {
  beforeEach(() => {
    setNotificationHost(null);
  });

  it("says honestly when the host cannot raise any", async () => {
    setNotificationHost(fakeHost("granted", false));
    expect(notificationPermission()).toBe("unsupported");
    expect(canNotify()).toBe(false);
    expect(raiseNotification("Time for solah", "Asr · 15:30")).toBe(false);
    await requestNotificationPermission();
    expect(notificationPermission()).toBe("unsupported");
  });

  it("shows the permission as it is, and degrades when denied", () => {
    setNotificationHost(fakeHost("denied"));
    expect(notificationPermission()).toBe("denied");
    expect(canNotify()).toBe(false);
    expect(raiseNotification("Time for solah", "Asr · 15:30")).toBe(false);
  });

  it("asks through the browser's own flow before raising", async () => {
    const host = fakeHost("default", true, "granted");
    setNotificationHost(host);
    expect(notificationPermission()).toBe("default");
    expect(canNotify()).toBe(false);
    expect(host.asked).toBe(0);
    await requestNotificationPermission();
    expect(host.asked).toBe(1);
    expect(notificationPermission()).toBe("granted");
    expect(canNotify()).toBe(true);
    expect(raiseNotification("Time for solah", "Maghrib · 18:10")).toBe(true);
    expect(host.raised).toEqual([{ title: "Time for solah", body: "Maghrib · 18:10" }]);
  });

  it("reads the permission again when the person comes back", () => {
    const host = fakeHost("default");
    setNotificationHost(host);
    expect(notificationPermission()).toBe("default");
    expect(canNotify()).toBe(false);
    // The answer changed in the browser's own settings while the page stood.
    host.permission = () => "granted";
    refreshNotificationPermission();
    expect(notificationPermission()).toBe("granted");
    expect(canNotify()).toBe(true);
  });

  it("returns to the system host when the answer is taken back", () => {
    setNotificationHost(fakeHost("granted"));
    expect(notificationPermission()).toBe("granted");
    // The unit host has no Notification at all, so the honest answer is
    // that this browser cannot raise one.
    setNotificationHost(null);
    expect(notificationPermission()).toBe("unsupported");
  });
});
