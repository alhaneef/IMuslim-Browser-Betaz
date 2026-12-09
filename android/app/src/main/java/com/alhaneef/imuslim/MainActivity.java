package com.alhaneef.imuslim;

import android.app.Activity;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.view.KeyEvent;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/**
 * The Android host serves the whole Zephium frame — every page, every
 * feature, nothing removed — from the app's own assets under a secure
 * https origin, so ES modules, storage and crypto all behave as on the
 * desktop. Features whose owners are native (Tauri commands) fall back to
 * the WebView-local paths the frame already implements and tests.
 */
public class MainActivity extends Activity {

    private static final String HOST = "imuslim.local";
    private static final String START_PAGE = "/frame/mobile.html";

    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setLoadsImagesAutomatically(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return serve(req);
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                // Paint the webview's background in the page's own tone so
                // the first frame never flashes white in dark rooms.
                view.setBackgroundColor(0xFF101418);
            }
        });
        setContentView(web);
        web.setBackgroundColor(0xFF101418);
        web.loadUrl("https://" + HOST + START_PAGE);
    }

    /** Maps a request under the app origin onto the bundled frame assets. */
    private WebResourceResponse serve(WebResourceRequest req) {
        String url = req.getUrl().toString();
        if (!req.getUrl().getHost().equals(HOST)) {
            return null; // Real network traffic is not intercepted.
        }
        String path = req.getUrl().getPath();
        if (path == null || path.contains("..") || path.endsWith("/")) {
            return notFound();
        }
        String asset = path.startsWith("/") ? path.substring(1) : path;
        try {
            InputStream in = getAssets().open(asset);
            return new WebResourceResponse(mimeOf(asset), null, in);
        } catch (FileNotFoundException missing) {
            return notFound();
        } catch (IOException gone) {
            return notFound();
        }
    }

    private WebResourceResponse notFound() {
        WebResourceResponse r = new WebResourceResponse(
                "text/plain", "utf-8",
                new ByteArrayInputStream("not found".getBytes(StandardCharsets.UTF_8)));
        r.setStatusCodeAndReasonPhrase(404, "Not Found");
        return r;
    }

    private static String mimeOf(String path) {
        String p = path.toLowerCase();
        if (p.endsWith(".html") || p.endsWith(".htm")) return "text/html";
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json") || p.endsWith(".map")) return "application/json";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".gif")) return "image/gif";
        if (p.endsWith(".ico")) return "image/x-icon";
        if (p.endsWith(".woff")) return "font/woff";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".ttf")) return "font/ttf";
        if (p.endsWith(".wasm")) return "application/wasm";
        if (p.endsWith(".mp3") || p.endsWith(".m4a") || p.endsWith(".ogg")) return "audio/mpeg";
        if (p.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && web != null && web.canGoBack()) {
            web.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
        }
        super.onDestroy();
    }
}
