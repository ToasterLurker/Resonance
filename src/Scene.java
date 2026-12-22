package studio.resonance.live;
import android.content.*;
import android.graphics.*;
import android.media.audiofx.Visualizer;
import android.os.SystemClock;

class Scene {
    static final String[] effects={"Aurora","Pulse","Spectrum","Waves","Particles","Edge light"};
    static final int[] defaults={2,1,0,2,3,0};
    static final String[] sources={"Overall","Bass","Mids","Treble","Fixed"};
    final SharedPreferences prefs;
    final Context app;
    final Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG);
    final Path path=new Path();
    final Spectrum band=new Spectrum();
    final Bar bar=new Bar();
    final Bands bands=new Bands();
    float[] mod=new float[18];
    final float[] smooth=new float[48], hsv={0,.65f,1};
    Visualizer audio;
    byte[] fft;
    boolean demo;
    String status="Live input off";
    long lastSignal;
    Scene(Context c){
        app=c.getApplicationContext();
        prefs=app.getSharedPreferences("mix",0);
        if(!prefs.contains("count"))replace(Mix.Stack.initial(prefs.getAll()));
    }
    void replace(Mix.Stack stack){
        SharedPreferences.Editor edit=prefs.edit().clear();
        for(java.util.Map.Entry<String,Object> entry:stack.flatten().entrySet()){
            Object value=entry.getValue();
            if(value instanceof Integer)edit.putInt(entry.getKey(),(Integer)value);
            else edit.putBoolean(entry.getKey(),(Boolean)value);
        }
        edit.apply();
        mod=new float[stack.rows.size()*3];
    }
    void stop(){
        if(audio!=null){
            try{audio.release();}catch(RuntimeException ignored){}
            audio=null;
        }
        bands.read(new byte[0],0);
        lastSignal=0;
    }
    void start(boolean simulate){
        stop();
        demo=simulate;
        if(demo){status="Demo  ·  simulated signal";return;}
        if(app.checkSelfPermission("android.permission.RECORD_AUDIO")!=0){
            status="Audio permission needed";return;
        }
        try{
            audio=new Visualizer(0);
            if(!audio.getEnabled()) audio.setCaptureSize(Visualizer.getCaptureSizeRange()[1]);
            fft=new byte[audio.getCaptureSize()];
            if(fft.length<2 || audio.setEnabled(true)!=0)throw new IllegalStateException();
            status="Listening for playback";
        }catch(RuntimeException e){
            stop();status="Audio unavailable  ·  "+e.getClass().getSimpleName();
        }
    }
    void sample(long now){
        if(demo){bands.demo(now*.001);return;}
        if(audio==null)return;
        try{
            int code=audio.getFft(fft);
            if(code!=0){stop();status="FFT error "+code;return;}
            bands.read(fft,audio.getSamplingRate()/1000);
            if(bands.levels[0]>0)lastSignal=now;
            status=lastSignal>0 && now-lastSignal<600?"Live  ·  output detected":"No signal  ·  play music or retry";
        }catch(RuntimeException e){stop();status="Audio disconnected  ·  retry";}
    }
    int get(int layer,String key,int fallback){return prefs.getInt(layer+key,fallback);}
    int route(int i,int p){return get(i,"map"+p,p==0?defaults[get(i,"type",0)]:4);}
    float value(int i,int p){
        int s=route(i,p), n=i*3+p;
        float target=s==4?0:Math.min(1,bands.levels[s]*get(i,"gain",135)/100f);
        mod[n]+=(target-mod[n])*(target>mod[n]?.6f:.13f);
        return mod[n];
    }
    void draw(Canvas c){
        long now=SystemClock.elapsedRealtime();
        sample(now);
        float w=c.getWidth(),h=c.getHeight(),u=Math.min(w,h),t=(now%3600000)/1000f;
        c.drawColor(0xff070a16);
        for(int n=0;n<48;n++)smooth[n]+=(bands.bars[n]-smooth[n])*.48f;
        int total=prefs.getInt("count",0);
        if(mod.length!=total*3)mod=new float[total*3];
        for(int id=0;id<total;id++){
            if(!prefs.getBoolean("on"+id,false))continue;
            int i=get(id,"type",0);
            float a=value(id,0),color=value(id,1),light=value(id,2);
            float px=w*get(id,"x",50)/100f,py=h*get(id,"y",50)/100f;
            int layout=get(id,"layout",0);
            boolean side=i==2&&Mix.side(layout);
            // Keep the spectrum's directional baseline when computing available bar height.
            float ax=side?px:w*.5f;
            float y=(side||i==5)?h*.5f:py;
            int saved=c.save();
            c.translate(px-ax,py-y);
            c.rotate(get(id,"rotation",0),ax,y);
            float scale=u*(.21f+.6f*a)*get(id,"size",100)/100f;
            float alpha=get(id,"opacity",85)*.01f*(route(id,2)==4?1:.14f+.86f*light);
            float hue=get(id,"hue",i==0?265:162+i*6)+150*color;
            pen.setStyle(Paint.Style.STROKE);
            pen.setStrokeCap(Paint.Cap.ROUND);
            pen.setStrokeWidth(u*.005f);
            tint(hue,alpha);
            switch(i){
            case 0:
            case 3:
                int count=i==0?42:4;
                pen.setStrokeWidth(i==0?u*.022f:u*.004f);
                for(int j=0;j<count;j++){
                    float q=(float)j/count;
                    tint(hue+q*75,alpha*(i==0?.095f:.86f)*(1-q*.8f));
                    path.rewind();
                    for(int k=0;k<=100;k++){
                        float x=k*.01f;
                        float z=(float)(Math.sin(x*6+t+q)*.21+Math.sin(x*11-t*.7+q*3)*.09);
                        float yy=y+scale*(z+(i==0?q-.55f:q*.15f));
                        if(k==0)path.moveTo(0,yy);else path.lineTo(x*w,yy);
                    }
                    c.drawPath(path,pen);
                }
                break;
            case 1:
                for(int k=0;k<5;k++){
                    tint(hue+k*8,alpha/(1+k));
                    c.drawCircle(w/2,y,scale*(.4f+.038f*k),pen);
                }
                break;
            case 2:
                float position=get(id,side?"x":"y",50)/100f;
                int shape=get(id,"shape",0);
                for(int k=0;k<48;k++){
                    band.place(layout,k,48,w,h,position,scale*smooth[k]);
                    tint(hue+k*1.6f,alpha);
                    bar.render(c,pen,shape,band);
                }
                break;
            case 4:
                pen.setStyle(Paint.Style.FILL);
                for(int k=0;k<110;k++){
                    float q=(k*.618f+t*(.04f+.01f*(k%5)))%1;
                    tint(hue+k%60,alpha*4*q*(1-q));
                    c.drawCircle(w*((k*.38197f)%1),y+(1-2*q)*scale,u*.0016f*(1+k%3),pen);
                }
                break;
            case 5:
                for(int k=1;k<=14;k++){
                    tint(hue+k,alpha/k);
                    pen.setStrokeWidth(scale*.007f*k);
                    c.drawRoundRect(2,2,w-2,h-2,u*.065f,u*.065f,pen);
                }
            }
            c.restoreToCount(saved);
        }
    }
    void tint(float h,float opacity){
        hsv[0]=h%360;
        pen.setColor(Color.HSVToColor((int)(255*opacity),hsv));
    }
}
