package com.tavryc.alhaq;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.net.Uri;
import android.webkit.*;
import java.io.*;
import java.util.Collections;

public final class MainActivity extends Activity {
  private WebView browser;
  private static final String HOST="appassets.androidplatform.net";
  private static boolean local(Uri uri) {
    return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && uri.getPort()==-1;
  }
  private static String mime(String path){
    if(path.endsWith(".html"))return "text/html";
    if(path.endsWith(".js"))return "application/javascript";
    if(path.endsWith(".css"))return "text/css";
    if(path.endsWith(".woff2"))return "font/woff2";
    if(path.endsWith(".svg"))return "image/svg+xml";
    if(path.endsWith(".webp"))return "image/webp";
    if(path.endsWith(".png"))return "image/png";
    return "application/manifest+json";
  }
  private static WebResourceResponse denied(){
    return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
  }
  @Override public void onCreate(Bundle state){
    super.onCreate(state);
    browser=new WebView(this);
    setContentView(browser);
    browser.setOnApplyWindowInsetsListener((v,insets)->{
      v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
      return insets;
    });
    WebSettings s=browser.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    s.setCacheMode(WebSettings.LOAD_NO_CACHE);
    browser.setWebChromeClient(new WebChromeClient());
    browser.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
        Uri uri=req.getUrl();
        if(local(uri))return false;
        if("https".equals(uri.getScheme())&&("quran.com".equals(uri.getHost())||"sunnah.com".equals(uri.getHost()))){
          try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(ActivityNotFoundException ignored){}
        }
        return true;
      }
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req){
        Uri u=req.getUrl();
        if(!local(u))return "https".equals(u.getScheme())&&!req.isForMainFrame()?null:denied();
        String path=u.getPath();
        if("/".equals(path))path="/index.html";
        if(path==null||path.contains("..")||!path.matches("/[A-Za-z0-9._/-]+"))return denied();
        try{return new WebResourceResponse(mime(path),null,getAssets().open(path.substring(1)));}
        catch(IOException e){return denied();}
      }
    });
    browser.loadUrl("https://"+HOST+"/");
  }
  @Override public void onBackPressed(){
    browser.evaluateJavascript("!!document.querySelector('dialog[open]')",open->{
      if("true".equals(open))browser.evaluateJavascript("document.querySelector('dialog').close()",null);
      else if(browser.canGoBack())browser.goBack();
      else finish();
    });
  }
  @Override protected void onDestroy(){browser.destroy();super.onDestroy();}
}
