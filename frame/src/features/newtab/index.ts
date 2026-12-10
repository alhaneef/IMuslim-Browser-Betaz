export const loadNewTab = () => import("./components/NewTab.svelte");
export const loadSolahLockModal = () => import("./components/islamic/SolahLockModal.svelte");
export {
  startSolahReminders,
  announcedSolah,
  clearAnnouncedSolah,
} from "./lib/solah-reminders.svelte";
