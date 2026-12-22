package studio.resonance.live;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.view.*;
import android.widget.*;

public class Main extends Activity {
    Scene scene;
    LinearLayout root,editor,layers;
    ScrollView scroll;
    TextView info,source;
    TextView updateStatus;
    View preview;
    boolean demo,full,running;
    int mint=0xff75f4d5,muted=0xffa4afcb;
    int dp(int n){return (int)(getResources().getDisplayMetrics().density*n);}
    LinearLayout box(int dir){
        LinearLayout b=new LinearLayout(this);b.setOrientation(dir);b.setGravity(Gravity.CENTER_VERTICAL);return b;
    }
    TextView label(String str,int size,int color){
        TextView v=new TextView(this);
        v.setText(str);v.setTextSize(size);v.setTextColor(color);
        v.setPadding(dp(6),dp(5),dp(6),dp(5));return v;
    }
    void card(View v,int color){
        GradientDrawable bg=new GradientDrawable();bg.setColor(color);bg.setCornerRadius(dp(17));v.setBackground(bg);
    }
    TextView action(LinearLayout row,String name,View.OnClickListener click){
        TextView b=label(name,14,mint);b.setGravity(Gravity.CENTER);
        card(b,0xff202842);b.setOnClickListener(click);b.setFocusable(true);
        LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(0,dp(48),1);
        params.setMargins(dp(3),dp(4),dp(3),dp(4));row.addView(b,params);return b;
    }
    void live(){
        demo=false;source.setText("Demo");
        if(checkSelfPermission("android.permission.RECORD_AUDIO")!=0)
            requestPermissions(new String[]{"android.permission.RECORD_AUDIO"},10);
        else scene.start(false);
    }
    public void onRequestPermissionsResult(int request,String[] names,int[] result){
        super.onRequestPermissionsResult(request,names,result);
        if(running)scene.start(false);
    }
    void immersive(boolean enable){
        full=enable;
        scroll.setVisibility(full?View.GONE:View.VISIBLE);
        getWindow().getDecorView().setSystemUiVisibility(full?5894:0);
        root.requestApplyInsets();
    }
    public void onBackPressed(){if(full)immersive(false);else super.onBackPressed();}
    protected void onCreate(Bundle state){
        super.onCreate(state);
        scene=new Scene(this);
        root=box(1);root.setBackgroundColor(0xff070a16);
        root.setOnApplyWindowInsetsListener((v,in)->{
            if(full)v.setPadding(0,0,0,0);
            else v.setPadding(in.getSystemWindowInsetLeft(),in.getSystemWindowInsetTop(),
                         in.getSystemWindowInsetRight(),in.getSystemWindowInsetBottom());
            return in;
        });
        preview=new View(this){
            long next;
            protected void onDraw(Canvas c){
                scene.draw(c);
                long now=SystemClock.elapsedRealtime();
                if(now>=next){
                    final String s=scene.status;
                    if(!s.equals(info.getText().toString()))info.post(()->info.setText(s));
                    next=now+200;
                }
                if(full&&demo){
                    Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
                    p.setTextSize(dp(12));p.setColor(mint);c.drawText("DEMO",dp(24),dp(48),p);
                }
                if(running)postInvalidateDelayed(24);
            }
        };
        preview.setOnClickListener(v->immersive(!full));
        preview.setContentDescription("Toggle full screen");
        root.addView(preview,new LinearLayout.LayoutParams(-1,0,4));
        scroll=new ScrollView(this);
        root.addView(scroll,new LinearLayout.LayoutParams(-1,0,6));
        editor=box(1);editor.setPadding(dp(15),dp(8),dp(15),dp(32));scroll.addView(editor);
        String version="";
        try{version="  ·  v"+getPackageManager().getPackageInfo(getPackageName(),0).versionName;}
        catch(android.content.pm.PackageManager.NameNotFoundException ignored){}
        editor.addView(label("Resonance"+version,22,Color.WHITE));
        info=label("Live input off",14,mint);editor.addView(info);
        LinearLayout row=box(0);editor.addView(row);
        action(row,"Live / retry",v->live());
        source=action(row,"Demo",v->{
            if(demo){live();return;}
            demo=true;source.setText("End demo");scene.start(true);
        });
        action(row,"Full screen",v->immersive(true));
        editor.addView(label("Live uses Android’s audio permission to analyze device playback. No recording is saved. Tap the visual to enter or exit full screen.",13,muted));
        row=box(0);editor.addView(row);
        action(row,"Use classic wallpaper",v->{
            SceneWidget.prefs(this).edit().remove("wall").putLong("revision",SystemClock.elapsedRealtimeNanos()).apply();
            try{
                startActivity(new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER)
                    .putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,new ComponentName(this,Wall.class)));
            }catch(ActivityNotFoundException ex){
                Toast.makeText(this,"Choose Resonance from your live wallpaper picker",Toast.LENGTH_LONG).show();
            }
        });
        CheckBox awake=new CheckBox(this);awake.setText("Keep screen awake in app");
        awake.setOnCheckedChangeListener((v,b)->root.setKeepScreenOn(b));editor.addView(awake);
        editor.addView(label("MIX   /   AUTO-SAVED",12,mint));
        new Presets(this).controls();
        layers=box(1);editor.addView(layers);
        refreshLayers();
        Updates.controls(this);
        setContentView(root);
    }
    // Spectrum appearance
    void shapes(LinearLayout body,boolean layout,int id){
        String[] names=layout?Spectrum.names:Bar.names;
        String key=layout?"layout":"shape";
        body.addView(label(layout?"Layout":"Bar shape",15,muted));
        LinearLayout[] choices=new LinearLayout[names.length];
        int current=scene.get(id,key,0);
        LinearLayout row=null;
        for(int n=0;n<choices.length;n++){
            final int shape=n;
            if(n%3==0){row=box(0);body.addView(row);}
            LinearLayout tile=box(1);
            choices[n]=tile;
            tile.setGravity(Gravity.CENTER);
            tile.setFocusable(true);
            tile.setContentDescription(names[n]+(layout?" layout":" bars"));
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);
            lp.setMargins(dp(3),dp(3),dp(3),dp(3));
            row.addView(tile,lp);
            tile.addView(new View(this){
                final Paint ink=new Paint(Paint.ANTI_ALIAS_FLAG);
                final Bar sample=new Bar();
                final Spectrum band=new Spectrum();
                final float[] heights={.27f,.63f,1,.48f,.76f};
                protected void onDraw(Canvas canvas){
                    float dx=Math.min(dp(12),getWidth()/6f);
                    ink.setColor(tile.isSelected()?mint:muted);
                    if(layout){
                        int count=shape>=6?16:7;
                        float pos=(shape==1||shape==4)?.85f:(shape==2||shape==5)?.15f:.5f;
                        for(int k=0;k<count;k++){
                            band.place(shape,k,count,getWidth(),getHeight(),pos,
                                heights[k%5]*getHeight()*(shape>=6?.8f:.61f));
                            sample.render(canvas,ink,0,band);
                        }
                        return;
                    }
                    for(int k=0;k<5;k++)
                        sample.draw(canvas,ink,shape,getWidth()/2f+(k-2)*dx,
                            getHeight()/2f,dx*.28f,heights[k]*dp(16));
                }
            },-1,dp(48));
            tile.addView(label(names[n],13,Color.WHITE));
            selectTile(tile,n==current);
            tile.setOnClickListener(v->{
                scene.prefs.edit().putInt(id+key,shape).apply();
                for(LinearLayout option:choices)selectTile(option,option==v);
            });
        }
    }
    void selectTile(LinearLayout tile,boolean selected){
        tile.setSelected(selected);
        card(tile,selected?0xff16524e:0xff202842);
        tile.getChildAt(0).invalidate();
    }
    void refreshLayers(){refreshLayers(-1);}
    Mix.Stack current(){return new Mix.Stack(scene.prefs.getAll());}
    void showStack(Mix.Stack stack,int focus){
        scene.replace(stack);
        refreshLayers(focus);
    }
    void refreshLayers(int focus){
        layers.removeAllViews();
        LinearLayout add=box(0);
        layers.addView(add);
        action(add,"+  Add layer",v->chooseLayer());
        Mix.Stack stack=current();
        java.util.List<Integer> active=stack.activeIds();
        if(active.isEmpty())layers.addView(label("No active layers. Add a layer or load a preset to start.",14,muted));
        int[] index=new int[Scene.effects.length];
        for(int id:active){
            int type=scene.get(id,"type",0);
            layer(id,type,Scene.effects[type]+" "+(++index[type]),id==focus);
        }
    }
    void chooseLayer(){
        Mix.Stack stack=current();
        java.util.List<Integer> hidden=stack.hiddenIds();
        AlertDialog.Builder menu=new AlertDialog.Builder(this).setTitle("Add effect")
            .setItems(Scene.effects,(dialog,type)->{
                stack.add(type);
                showStack(stack,stack.rows.size()-1);
            }).setNegativeButton("Cancel",null);
        if(!hidden.isEmpty())menu.setNeutralButton("Restore hidden",(dialog,which)->{
            String[] choices=new String[hidden.size()];
            for(int n=0;n<choices.length;n++){
                int id=hidden.get(n);
                choices[n]=Scene.effects[scene.get(id,"type",0)]+"  ·  X "+scene.get(id,"x",50)
                    +"%  Y "+scene.get(id,"y",50)+"%  ·  "+scene.get(id,"rotation",0)+"°";
            }
            new AlertDialog.Builder(this).setTitle("Restore hidden layer")
                .setItems(choices,(d,n)->{
                    int id=hidden.get(n);
                    stack.show(id,true);
                    showStack(stack,id);
                }).setNegativeButton("Cancel",null).show();
        });
        menu.show();
    }
    void layer(int id,int type,String name,boolean expanded){
        LinearLayout group=box(1),head=box(0),body=box(1);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.bottomMargin=dp(8);
        layers.addView(group,lp);card(group,0xff12182b);
        group.setPadding(dp(10),dp(4),dp(10),dp(4));
        group.addView(head);group.addView(body);body.setVisibility(View.GONE);
        Switch toggle=new Switch(this);toggle.setText(name);toggle.setTextSize(16);
        toggle.setChecked(scene.prefs.getBoolean("on"+id,false));
        toggle.setOnCheckedChangeListener((v,b)->{
            if(b)return;
            Mix.Stack stack=current();
            stack.show(id,false);
            showStack(stack,-1);
            Toast.makeText(this,"Hidden · Add layer → Restore hidden",Toast.LENGTH_SHORT).show();
        });
        head.addView(toggle,new LinearLayout.LayoutParams(0,dp(52),2));
        TextView button=action(head,"Edit  +",v->{
            boolean open=body.getVisibility()!=View.VISIBLE;
            if(open&&body.getChildCount()==0)editLayer(body,id,type,name);
            body.setVisibility(open?View.VISIBLE:View.GONE);
            ((TextView)v).setText(open?"Close  −":"Edit  +");
            if(open)group.post(()->scroll.scrollTo(0,layers.getTop()+group.getTop()));
        });
        if(expanded)button.performClick();
    }
    void editLayer(LinearLayout body,int i,int type,String name){
        LinearLayout tools=box(0);body.addView(tools);
        action(tools,"Duplicate",v->{
            Mix.Stack stack=current();
            stack.duplicate(i);
            showStack(stack,i+1);
        });
        action(tools,"Remove",v->new AlertDialog.Builder(this).setTitle("Remove "+name+"?")
            .setMessage("Saved presets will stay unchanged.")
            .setNegativeButton("Cancel",null).setPositiveButton("Remove",(d,n)->{
                Mix.Stack stack=current();
                stack.rows.remove(i);
                showStack(stack,-1);
            }).show());
        transform(body,i,"x","Horizontal",50,100);
        transform(body,i,"y","Vertical",50,100);
        transform(body,i,"rotation","Rotation",0,359);
        if(type==2){
            shapes(body,true,i);
            shapes(body,false,i);
        }
        for(int p=0;p<3;p++){
            final int index=p;
            String property=new String[]{"Size","Hue","Opacity"}[p];
            LinearLayout row=box(0);body.addView(row);
            row.addView(label(property,15,muted),new LinearLayout.LayoutParams(dp(90),-2));
            TextView button=action(row,Scene.sources[scene.route(i,p)]+"  ▾",null);
            button.setOnClickListener(v->new AlertDialog.Builder(this).setTitle(property+" reacts to")
                .setItems(Scene.sources,(d,n)->{
                    scene.prefs.edit().putInt(i+"map"+index,n).apply();
                    button.setText(Scene.sources[n]+"  ▾");
                }).show());
        }
        slider(body,i,"gain","Sensitivity",135,300);
        slider(body,i,"size","Scale",100,200);
        slider(body,i,"hue","Base hue",type==0?265:162+type*6,359);
        slider(body,i,"opacity","Opacity",85,100);

    }
    void transform(LinearLayout body,int id,String key,String name,int start,int max){
        String unit=key.equals("rotation")?"°":"%";
        LinearLayout row=box(0);body.addView(row);
        TextView title=label("",14,muted);
        row.addView(title,new LinearLayout.LayoutParams(0,-2,3));
        SeekBar bar=new SeekBar(this);
        bar.setMax(max);
        bar.setProgress(scene.get(id,key,start));
        title.setText(name+"   "+bar.getProgress()+unit);
        bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
            public void onProgressChanged(SeekBar v,int n,boolean user){
                title.setText(name+"   "+n+unit);
                scene.prefs.edit().putInt(id+key,n).apply();
            }
            public void onStartTrackingTouch(SeekBar v){}
            public void onStopTrackingTouch(SeekBar v){}
        });
        action(row,"−",v->bar.setProgress(bar.getProgress()-1)).setContentDescription("Decrease "+name);
        action(row,"+",v->bar.setProgress(bar.getProgress()+1)).setContentDescription("Increase "+name);
        action(row,"↺",v->bar.setProgress(start)).setContentDescription("Reset "+name);
        body.addView(bar,-1,dp(40));
    }
    void slider(LinearLayout b,int i,String key,String name,int start,int max){
        int val=scene.get(i,key,start);
        TextView text=label(name+"   "+val,14,muted);b.addView(text);
        SeekBar bar=new SeekBar(this);bar.setMax(max);bar.setProgress(val);b.addView(bar,-1,dp(42));
        bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
            public void onProgressChanged(SeekBar v,int n,boolean user){
                if(user){text.setText(name+"   "+n);scene.prefs.edit().putInt(i+key,n).apply();}
            }
            public void onStartTrackingTouch(SeekBar v){}
            public void onStopTrackingTouch(SeekBar v){}
        });
    }
    protected void onResume(){super.onResume();Updates.resume(this);running=true;scene.start(demo);preview.invalidate();}
    protected void onPause(){Updates.pause(this);running=false;scene.stop();super.onPause();}
}
