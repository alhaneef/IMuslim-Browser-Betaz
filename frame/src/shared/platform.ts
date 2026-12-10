/**
 * Host traits the chrome must branch on. Kept in one place so a component
 * never re-derives the platform from the user agent.
 *
 * macOS keeps AppKit's traffic lights through an overlay title bar; Windows
 * reveals native controls over the page at the top edge. Linux uses sidebar
 * controls.
 */
const userAgent = navigator.userAgent;
export const IS_MAC = userAgent.includes("Mac");
export const IS_WINDOWS = userAgent.includes("Windows");

/**
 * Whether the native engine surface (the Tauri command layer) is present. A
 * plain WebView host, such as the Android wrapper, serves the frame without
 * it: every command would reject, so the chrome falls back to the WebView
 * engine — tab state kept locally, page content in a sandboxed frame. The
 * settings store rides on the same surface, so this one trait covers both.
 */
export const HAS_NATIVE_ENGINE = "__TAURI_INTERNALS__" in globalThis;
