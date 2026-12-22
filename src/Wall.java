package studio.resonance.live;
import android.service.wallpaper.WallpaperService;
import android.graphics.*;
import android.os.*;
import android.content.SharedPreferences;
import android.view.SurfaceHolder;
import android.webkit.*;
import android.util.Base64;

public class Wall extends WallpaperService {
    public Engine onCreateEngine(){return new Player();}
    class Player extends Engine implements Runnable, SharedPreferences.OnSharedPreferenceChangeListener {
        final Handler timer=new Handler(getMainLooper());
        final Scene scene=new Scene(Wall.this);
        final SharedPreferences prefs=SceneWidget.prefs(Wall.this);
        final Paint paint=new Paint(Paint.FILTER_BITMAP_FLAG);
        boolean active;
        WebView web;
        String json;
        Bitmap poster;
        volatile int generation;
        public void onCreate(SurfaceHolder h){
            super.onCreate(h);prefs.registerOnSharedPreferenceChangeListener(this);
        }
        public void onSharedPreferenceChanged(SharedPreferences p,String key){
            if(active&&"revision".equals(key))onVisibilityChanged(true);
        }
        void pause(){
            active=false;generation++;timer.removeCallbacksAndMessages(null);scene.stop();
            if(web!=null){web.destroy();web=null;}
            poster=null;
        }
        public void onVisibilityChanged(boolean visible){
            pause();
            if(!visible)return;
            active=true;
            json=prefs.getString("wall",null);
            if(json==null||prefs.getBoolean("react",false))scene.start(false);
            if(json!=null){
                poster=SceneWidget.bitmap(Wall.this,"poster");
                draw(poster);
                try{
                    web=LocalPage.create(Wall.this);
                    web.addJavascriptInterface(new Frames(generation,json),"Wallpaper");
                    web.loadUrl(LocalPage.ROOT+"wall.html");
                    return;
                }catch(RuntimeException ignored){web=null;}
            }
            timer.post(this);
        }
        public void onSurfaceChanged(SurfaceHolder h,int f,int w,int height){
            if(isVisible()&&!active)onVisibilityChanged(true);
        }
        public void onSurfaceDestroyed(SurfaceHolder h){pause();super.onSurfaceDestroyed(h);}
        public void onDestroy(){prefs.unregisterOnSharedPreferenceChangeListener(this);pause();super.onDestroy();}
        void draw(Bitmap image){
            SurfaceHolder h=getSurfaceHolder();
            if(!h.getSurface().isValid())return;
            try{
                Canvas c=h.lockHardwareCanvas();
                if(c!=null)try{
                    if(image==null)scene.draw(c);
                    else c.drawBitmap(image,null,new Rect(0,0,c.getWidth(),c.getHeight()),paint);
                }finally{h.unlockCanvasAndPost(c);}
            }catch(IllegalStateException | IllegalArgumentException ignored){}
        }
        class Frames {
            final int id;final String data;
            Frames(int n,String mix){id=n;data=mix;}
            @JavascriptInterface public String layers(){return data;}
            @JavascriptInterface public void ready(){
                timer.post(()->{if(id==generation)run();});
            }
            Bitmap previous;
            @JavascriptInterface public void frame(String jpeg){
                if(id!=generation)return;
                byte[] bytes=Base64.decode(jpeg,Base64.DEFAULT);
                BitmapFactory.Options options=new BitmapFactory.Options();
                options.inMutable=true;options.inBitmap=previous;
                Bitmap b;
                try{b=BitmapFactory.decodeByteArray(bytes,0,bytes.length,options);}
                catch(IllegalArgumentException ex){b=BitmapFactory.decodeByteArray(bytes,0,bytes.length);}
                previous=b;
                final Bitmap next=b;
                timer.post(()->{
                    if(id!=generation)return;
                    if(next!=null)draw(next);
                    timer.postDelayed(Player.this,SystemClock.elapsedRealtime()-scene.lastSignal<1200?42:80);
                });
            }
        }
        public void run(){
            if(!active)return;
            if(web!=null){
                Rect bounds=getSurfaceHolder().getSurfaceFrame();
                if(bounds.width()<1||bounds.height()<1){timer.postDelayed(this,100);return;}
                float ratio=Math.min(1f,1024f/Math.max(bounds.width(),bounds.height()));
                int width=Math.max(1,Math.round(bounds.width()*ratio)),height=Math.max(1,Math.round(bounds.height()*ratio));
                web.evaluateJavascript("tick("+width+","+height+","+SystemClock.elapsedRealtime()+","+LocalPage.sample(scene)+")",null);
            }else{
                draw(poster);
                timer.postDelayed(this,SystemClock.elapsedRealtime()-scene.lastSignal>1000?100:33);
            }
        }
    }
}
