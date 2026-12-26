package io.github.novirussia.fuga;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/** Com internet abre a versão mais nova do jogo; sem internet, a cópia que vem dentro do aplicativo. */
public class MainActivity extends Activity {
  private static final String HOST = "novirussia.github.io";
  private static final String BASE = "/fuga-na-rodovia/";
  private static final String SITE = "https://" + HOST + BASE;
  private WebView web;
  private volatile boolean offline;

  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = getWindow().getAttributes();
      p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(p);
    }
    offline = getSystemService(ConnectivityManager.class).getActiveNetwork() == null;

    web = new WebView(this);
    web.setBackgroundColor(0xFF10141D);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.setWebViewClient(new Client());
    web.addJavascriptInterface(new Bridge(), "FugaApp");
    setContentView(web);
    web.requestFocus();
    web.loadUrl(SITE);
  }

  private class Client extends WebViewClient {
    @Override
    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if ("lightning".equals(u.getScheme()) && r.hasGesture()) {
        try {
          startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (android.content.ActivityNotFoundException e) {
          android.util.Log.w("Fuga", "Nenhuma carteira instalada", e);
        }
        return true;
      }
      return !(HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith(BASE));
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      String path = u.getPath();
      if (!offline || !HOST.equals(u.getHost()) || path == null || !path.startsWith(BASE)) return null;
      String file = path.substring(BASE.length());
      if (file.isEmpty()) file = "index.html";
      try {
        return new WebResourceResponse(mime(file), "utf-8", getAssets().open("site/" + file));
      } catch (IOException e) {
        return null;
      }
    }

    @Override
    public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
      if (r.isForMainFrame() && !offline) {
        offline = true;
        v.post(() -> v.loadUrl(SITE));
      }
    }
  }

  /** O que a página pode pedir ao aparelho: abrir a tela de compartilhar. */
  private class Bridge {
    @JavascriptInterface
    public void share(String png, String text) {
      try {
        File file = CardProvider.file(MainActivity.this);
        try (FileOutputStream out = new FileOutputStream(file)) {
          out.write(Base64.decode(png, Base64.DEFAULT));
        }
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("image/png");
        send.putExtra(Intent.EXTRA_STREAM, CardProvider.CARD);
        send.putExtra(Intent.EXTRA_TEXT, text);
        send.setClipData(ClipData.newRawUri("", CardProvider.CARD));
        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        runOnUiThread(() -> startActivity(Intent.createChooser(send, "Compartilhar")));
      } catch (IOException | IllegalArgumentException e) {
        android.util.Log.w("Fuga", "Não consegui compartilhar", e);
      }
    }
  }

  private static String mime(String file) {
    if (file.endsWith(".js")) return "text/javascript";
    if (file.endsWith(".css")) return "text/css";
    if (file.endsWith(".mp3")) return "audio/mpeg";
    return "text/html";
  }

  private void fullScreen() {
    getWindow().getDecorView().setSystemUiVisibility(
        View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }

  @Override
  public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (focus) fullScreen();
  }

  @Override
  protected void onPause() {
    super.onPause();
    web.onPause();
  }

  @Override
  protected void onResume() {
    super.onResume();
    web.onResume();
  }

  @Override
  protected void onDestroy() {
    web.destroy();
    super.onDestroy();
  }
}
