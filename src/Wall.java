package studio.resonance.live;
import android.service.wallpaper.WallpaperService;
import android.graphics.Canvas;
import android.os.Handler;
import android.os.SystemClock;
import android.view.SurfaceHolder;

public class Wall extends WallpaperService {
    public Engine onCreateEngine(){return new Player();}
    class Player extends Engine implements Runnable {
        final Handler timer=new Handler(getMainLooper());
        final Scene scene=new Scene(Wall.this);
        boolean active;
        void pause(){
            active=false;
            timer.removeCallbacks(this);
            scene.stop();
        }
        public void onVisibilityChanged(boolean visible){
            pause();
            if(visible){
                active=true;
                scene.start(false);
                timer.post(this);
            }
        }
        public void onSurfaceChanged(SurfaceHolder h,int f,int w,int height){
            if(isVisible()&&!active)onVisibilityChanged(true);
        }
        public void onSurfaceDestroyed(SurfaceHolder h){pause();super.onSurfaceDestroyed(h);}
        public void onDestroy(){pause();super.onDestroy();}
        public void run(){
            if(!active)return;
            SurfaceHolder holder=getSurfaceHolder();
            if(holder.getSurface().isValid()){
                try{
                    Canvas c=holder.lockHardwareCanvas();
                    if(c!=null)try{scene.draw(c);}finally{holder.unlockCanvasAndPost(c);}
                }catch(IllegalStateException | IllegalArgumentException ignored){}
            }
            timer.postDelayed(this,SystemClock.elapsedRealtime()-scene.lastSignal>1000?100:33);
        }
    }
}
