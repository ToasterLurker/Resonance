package studio.resonance.live;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.webkit.*;
import android.widget.Toast;
import android.view.*;

public class Studio extends Activity {
    WebView page;
    Scene scene;
    ValueCallback<Uri[]> chooser;
    boolean active; volatile boolean live;
    void toast(String text){Toast.makeText(this,text,Toast.LENGTH_LONG).show();}
    void playback(boolean want){
        live=want;
        synchronized(scene){
            scene.stop();
            if(!want||!active)return;
            if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==0)scene.start(false);
            else requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},17);
        }
    }
    public void onRequestPermissionsResult(int n,String[] names,int[] grants){
        super.onRequestPermissionsResult(n,names,grants);
        if(n==17 && (grants.length==0||grants[0]!=0)){
            live=false;page.evaluateJavascript("demo()",null);
            toast("Playback needs audio permission. Demo still works.");
        }else if(n==17 && live && active)playback(true);
    }
    void wallpaper(){
        try{startActivity(new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
            .putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,new ComponentName(this,Wall.class)));}
        catch(RuntimeException ex){toast("Select Resonance Live in your live wallpaper picker.");}
    }
    boolean expanded;
    void expand(boolean on){
        expanded=on;
        getWindow().getDecorView().setSystemUiVisibility(on?5894:0);
        page.requestApplyInsets();
    }
    public void onBackPressed(){
        if(expanded){expand(false);page.evaluateJavascript("setExpanded(false)",null);}
        else super.onBackPressed();
    }
    class Bridge {
        @JavascriptInterface public String displaySize(){
            android.graphics.Point p=new android.graphics.Point();
            getWindowManager().getDefaultDisplay().getRealSize(p);
            return "["+Math.max(1,p.x)+","+Math.max(1,p.y)+"]";
        }
        @JavascriptInterface public void expand(boolean on){runOnUiThread(()->Studio.this.expand(on));}
        @JavascriptInterface public String sample(){synchronized(scene){return LocalPage.sample(scene);}}
        @JavascriptInterface public void listen(boolean want){runOnUiThread(()->playback(want));}
        @JavascriptInterface public String updateStatus(){return Updates.prefs(Studio.this).getString("status","Updates from GitHub Releases");}
        @JavascriptInterface public boolean autoUpdates(){return Updates.enabled(Studio.this);}
        @JavascriptInterface public void checkUpdates(){Updates.queue(Studio.this,true);}
        @JavascriptInterface public void setAutoUpdates(boolean on){runOnUiThread(()->Updates.setAuto(Studio.this,on));}
        @JavascriptInterface public void classic(){runOnUiThread(()->startActivity(new Intent(Studio.this,Main.class)));}
        @JavascriptInterface public void apply(String target,String json,String image){
            if(image.length()>1600000||json.length()>2000000){runOnUiThread(()->toast("Scene too large. Try a smaller mix."));return;}
            boolean widget="widget".equals(target);
            SharedPreferences.Editor edit=SceneWidget.prefs(Studio.this).edit();
            if(widget)edit.putString("widget",image);
            else edit.putString("wall",json).putString("poster",image).putBoolean("react",live).putLong("revision",SystemClock.elapsedRealtimeNanos());
            boolean saved=edit.commit();
            runOnUiThread(()->{
                if(!saved){toast("Unable to save scene");return;}
                if(!widget){wallpaper();return;}
                AppWidgetManager manager=AppWidgetManager.getInstance(Studio.this);
                try{
                    if(manager.getAppWidgetIds(SceneWidget.name(Studio.this)).length>0){
                        SceneWidget.refresh(Studio.this);toast("Widget updated");return;
                    }
                    if(manager.isRequestPinAppWidgetSupported()&&manager.requestPinAppWidget(SceneWidget.name(Studio.this),null,null))return;
                }catch(RuntimeException ignored){}
                toast("Long-press your home screen and add Resonance from Widgets.");
            });
        }
    }
    protected void onCreate(Bundle state){
        super.onCreate(state);
        scene=new Scene(this);
        page=LocalPage.create(this);
        page.setOnApplyWindowInsetsListener((v,in)->{
            if(expanded)v.setPadding(0,0,0,0);
            else v.setPadding(in.getSystemWindowInsetLeft(),in.getSystemWindowInsetTop(),in.getSystemWindowInsetRight(),in.getSystemWindowInsetBottom());
            return in;
        });
        page.addJavascriptInterface(new Bridge(),"Native");
        page.setWebChromeClient(new WebChromeClient(){
            public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> result,FileChooserParams p){
                if(chooser!=null)chooser.onReceiveValue(null);
                chooser=result;
                String mime=java.util.Arrays.toString(p.getAcceptTypes()).contains("audio")?"audio/*":"image/*";
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime),42);}
                catch(RuntimeException ex){chooser=null;result.onReceiveValue(null);toast("No file picker available");}
                return true;
            }
        });
        setContentView(page);page.loadUrl(LocalPage.ROOT+"index.html");

    }
    protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code==42&&chooser!=null){
            Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
            chooser.onReceiveValue(uri!=null&&"content".equals(uri.getScheme())?new Uri[]{uri}:null);chooser=null;
        }
    }
    protected void onResume(){
        super.onResume();active=true;page.onResume();Updates.studio(this);
        if(live&&checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==0)playback(true);
    }
    protected void onPause(){
        Updates.pause(this);active=false;synchronized(scene){scene.stop();}
        page.evaluateJavascript("document.querySelector('audio').pause()",null);page.onPause();super.onPause();
    }
    protected void onDestroy(){
        if(chooser!=null)chooser.onReceiveValue(null);
        ((ViewGroup)page.getParent()).removeView(page);page.destroy();super.onDestroy();
    }
}
