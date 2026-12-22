package studio.resonance.live;
import android.content.*;
import android.net.Uri;
import android.webkit.*;
import java.io.*;
import java.util.Arrays;
import android.os.SystemClock;

final class LocalPage {
    static final String ROOT="https://appassets.androidplatform.net/";
    static WebView create(Context c){
        WebView v=new WebView(c);
        v.setBackgroundColor(0xff050813);
        WebSettings s=v.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        // Only bundled assets are served. Reject other origins and every navigation.
        v.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
            public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
                Uri uri=r.getUrl();
                String path=uri.getLastPathSegment();
                if(path!=null && path.matches("[a-z]+[.](js|html|css|png)") && uri.toString().equals(ROOT+path)){
                    String mime=path.endsWith(".html")?"text/html":path.endsWith(".js")?"application/javascript":path.endsWith(".css")?"text/css":"image/png";
                    try{return new WebResourceResponse(mime,mime.equals("image/png")?null:"UTF-8",c.getAssets().open(path));}
                    catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
        });
        return v;
    }
    static String sample(Scene s){
        s.sample(SystemClock.elapsedRealtime());
        return "["+Arrays.toString(s.bands.levels)+","+Arrays.toString(s.bands.bars)+",\""+s.status+"\"]";
    }
}
