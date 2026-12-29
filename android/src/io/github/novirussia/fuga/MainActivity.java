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
  private static final String HOST = "fuga-na-rodovia.vercel.app";
  private static final String BASE = "/";
  /** Endereço das versões até a 1.2: na primeira vez o jogo abre lá, e a própria página traz a carteira para o novo. */
  private static final String OLD_HOST = "novirussia.github.io";
  private static final String OLD_BASE = "/fuga-na-rodovia/";
  private static final String MOVED = "mudou";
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
    if (freshInstall()) moved();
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
    web.loadUrl(site());
  }

  private class Client extends WebViewClient {
    @Override
    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (ours(u) != null) return false;
      /* créditos, atualização do aplicativo: abre no navegador, só com toque da pessoa */
      if ("https".equals(u.getScheme()) && r.hasGesture()) open(u.toString());
      return true;
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      String file = ours(u);
      if (!offline || file == null) return null;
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
        v.post(() -> v.loadUrl(site()));
      }
    }
  }

  /** O que a página pode pedir ao aparelho: abrir a tela de compartilhar. */
  private class Bridge {
    /** Avisa a página antiga que este aplicativo já sabe ir para o endereço novo. */
    @JavascriptInterface
    public boolean moves() {
      return true;
    }

    /** A página nova confirma que a carteira chegou: daqui em diante o jogo já abre direto lá. */
    @JavascriptInterface
    public void arrived() {
      moved();
    }

    @JavascriptInterface
    public String version() {
      return BuildInfo.NAME;
    }

    @JavascriptInterface
    public void browse(String url) {
      if (url != null && (url.startsWith("https://" + HOST + "/") || url.startsWith("https://github.com/Novirussia/"))) runOnUiThread(() -> MainActivity.this.open(url));
    }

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

  private String site() {
    return hasMoved() ? "https://" + HOST + BASE : "https://" + OLD_HOST + OLD_BASE;
  }

  private boolean hasMoved() {
    return getPreferences(MODE_PRIVATE).getBoolean(MOVED, false);
  }

  private void moved() {
    if (!hasMoved()) getPreferences(MODE_PRIVATE).edit().putBoolean(MOVED, true).apply();
  }

  /** Instalação do zero não tem carteira antiga para trazer. */
  private boolean freshInstall() {
    try {
      android.content.pm.PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0);
      return p.firstInstallTime == p.lastUpdateTime;
    } catch (android.content.pm.PackageManager.NameNotFoundException e) {
      return false;
    }
  }

  /** O arquivo pedido, se o endereço é do jogo; senão, nada. */
  private static String ours(Uri u) {
    String host = u.getHost(), path = u.getPath();
    if (!"https".equals(u.getScheme()) || host == null || path == null) return null;
    if (host.equals(HOST) && path.startsWith(BASE) && !path.startsWith("/app")) return path.substring(BASE.length());
    if (host.equals(OLD_HOST) && path.startsWith(OLD_BASE)) return path.substring(OLD_BASE.length());
    return null;
  }

  private void open(String url) {
    try {
      startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
    } catch (android.content.ActivityNotFoundException e) {
      android.util.Log.w("Fuga", "Nenhum navegador", e);
    }
  }

  private static String mime(String file) {
    if (file.endsWith(".js")) return "text/javascript";
    if (file.endsWith(".css")) return "text/css";
    if (file.endsWith(".mp3")) return "audio/mpeg";
    if (file.endsWith(".webp")) return "image/webp";
    if (file.endsWith(".png")) return "image/png";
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
