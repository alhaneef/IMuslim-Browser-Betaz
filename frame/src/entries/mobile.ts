import { mount } from "svelte";
import App from "$app/browser/BrowserApp.svelte";

// The mobile host mounts the very same application the desktop mounts —
// every surface, every feature, nothing standalone. BrowserApp performs
// its own initialization and carries the WebView fallbacks for the
// engine-owned pieces, so this entry is a thin door, not another app.
mount(App, { target: document.getElementById("app")! });
