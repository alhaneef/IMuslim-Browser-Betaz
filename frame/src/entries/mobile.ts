import { mount } from "svelte";
import { preferences } from "$domain/preferences";
import MobileApp from "$features/mobile/components/MobileApp.svelte";

// The mobile host: settings read from their local store, then the suite.
void preferences.init().finally(() => {
  mount(MobileApp, { target: document.getElementById("app")! });
});
