package studio.resonance.live;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.widget.*;
import java.io.*;
import java.net.*;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;

public class Updates extends BroadcastReceiver {
    private static final String BASE="https://github.com/ToasterLurker/Resonance/releases/";
    private static final int JOB=812;
    private static final ExecutorService worker=Executors.newSingleThreadExecutor();
    private static final Handler ui=new Handler(Looper.getMainLooper());
    private static Main active;
    private static TextView label;
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("updates",0);}
    private static boolean enabled(Context c){return prefs(c).getBoolean("auto",true);}
    private static void status(Context c,String message){
        prefs(c).edit().putString("status",message).apply();
        ui.post(()->{if(label!=null)label.setText(message);});
    }
    private static void schedule(Context c){
        JobScheduler jobs=c.getSystemService(JobScheduler.class);
        if(!enabled(c)){jobs.cancel(JOB);return;}
        if(jobs.getPendingJob(JOB)==null){
            jobs.schedule(new JobInfo.Builder(JOB,new ComponentName(c,CheckJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true)
                .setPeriodic(6*3600000L).build());
        }
    }
    public static class CheckJob extends JobService {
        public boolean onStartJob(JobParameters p){
            worker.execute(()->{
                try{check(getApplicationContext(),false);}
                finally{ui.post(()->jobFinished(p,false));}
            });
            return true;
        }
        public boolean onStopJob(JobParameters p){return false;}
    }
    static void controls(Main a){
        LinearLayout group=a.box(1);
        a.editor.addView(group,2);
        CheckBox auto=new CheckBox(a);
        auto.setText("Automatically check and install updates");
        auto.setChecked(enabled(a));
        auto.setOnCheckedChangeListener((v,b)->{
            prefs(a).edit().putBoolean("auto",b).apply();
            schedule(a);
            if(b)queue(a,false);
        });
        group.addView(auto);
        LinearLayout row=a.box(0);group.addView(row);
        a.action(row,"Check for updates",v->queue(a,true));
        a.action(row,"Install access",v->{
            try{a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:"+a.getPackageName())));}
            catch(ActivityNotFoundException e){status(a,"Open Install unknown apps in Settings.");}
        });
        a.updateStatus=a.label("",13,a.muted); group.addView(a.updateStatus);
        schedule(a);
    }
    static void resume(Main a){
        active=a;label=a.updateStatus;
        label.setText(prefs(a).getString("status","Updates from GitHub Releases"));
        if(enabled(a))queue(a,false);
    }
    static void pause(Main a){if(active==a){active=null;label=null;}}
    private static void queue(Context c,boolean manual){
        Context app=c.getApplicationContext();
        worker.execute(()->check(app,manual));
    }
    private static void download(String path,OutputStream out,int limit)throws IOException{
        URL url=new URL(BASE+path);
        for(int i=0;i<6;i++){
            String host=url.getHost();
            if(!"https".equals(url.getProtocol())||!(host.equals("github.com")||
                host.endsWith(".githubusercontent.com")))throw new IOException("Invalid source");
            HttpsURLConnection conn=(HttpsURLConnection)url.openConnection();
            try{
                conn.setInstanceFollowRedirects(false);
                conn.setConnectTimeout(10000);conn.setReadTimeout(15000);
                conn.setRequestProperty("User-Agent","Resonance-Android");
                int code=conn.getResponseCode();
                if(code>=300&&code<400){
                    url=new URL(url,conn.getHeaderField("Location"));continue;
                }
                if(code==404)throw new FileNotFoundException();
                if(code!=200)throw new IOException("HTTP "+code);
                try(InputStream in=conn.getInputStream()){
                    byte[] buffer=new byte[8192];
                    int n;
                    while((n=in.read(buffer))!=-1){
                        if((limit-=n)<0)throw new IOException("Size limit");
                        out.write(buffer,0,n);
                    }
                }
                return;
            }finally{conn.disconnect();}
        }
        throw new IOException("Redirect limit");
    }
    private static boolean verified(Context c,File file,PackageInfo installed,long next){
        if(!file.isFile())return false;
        PackageInfo apk=c.getPackageManager().getPackageArchiveInfo(file.getPath(),PackageManager.GET_SIGNING_CERTIFICATES);
        return apk!=null&&c.getPackageName().equals(apk.packageName)&&apk.getLongVersionCode()==next
            &&next>installed.getLongVersionCode()&&apk.signingInfo!=null
            &&java.util.Arrays.equals(installed.signingInfo.getApkContentsSigners(),apk.signingInfo.getApkContentsSigners());
    }
    private static void check(Context c,boolean manual){
        SharedPreferences p=prefs(c);
        if(!manual&&!enabled(c))return;
        long now=System.currentTimeMillis();
        if(now-p.getLong("pending",0)<120000)return;
        File file=new File(c.getCacheDir(),"release.apk");
        try{
            PackageManager pm=c.getPackageManager();
            PackageInfo mine=pm.getPackageInfo(c.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
            long next=p.getLong("next",0);
            if(next<=mine.getLongVersionCode()||!verified(c,file,mine,next)){
                if(!manual&&now-p.getLong("checked",0)<1800000&&p.getLong("installed",0)==mine.getLongVersionCode())return;
                status(c,"Checking GitHub…");
                ByteArrayOutputStream buf=new ByteArrayOutputStream();
                download("latest/download/version.txt",buf,32);
                next=Long.parseLong(buf.toString("US-ASCII").trim());
                if(next<=mine.getLongVersionCode()){
                    p.edit().putLong("checked",now).putLong("installed",mine.getLongVersionCode()).apply();
                    status(c,"Up to date · "+mine.versionName);
                    file.delete();return;
                }
                status(c,"Downloading build "+next+"…");
                try(OutputStream out=new FileOutputStream(file)){
                    download("download/build-"+next+"/Resonance.apk",out,32*1024*1024);
                }
                if(!verified(c,file,mine,next)){
                    file.delete();status(c,"Update rejected · version or signature mismatch");return;
                }
                p.edit().putLong("next",next).apply();
            }
            if(!manual&&!enabled(c))return;
            if(!pm.canRequestPackageInstalls()){
                status(c,"Update ready · enable Install access, then check again");return;
            }
            install(c,file);
        }catch(FileNotFoundException e){status(c,"No published update available yet");}
        catch(Exception e){status(c,"Update check failed · "+e.getClass().getSimpleName()+". Tap Check for updates to retry.");}
    }
    private static void install(Context c,File file)throws Exception{
        PackageInstaller manager=c.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(c.getPackageName());
        params.setSize(file.length());
        if(Build.VERSION.SDK_INT>=31)params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id=manager.createSession(params);
        try(PackageInstaller.Session s=manager.openSession(id)){
            try(InputStream in=new FileInputStream(file);OutputStream out=s.openWrite("base.apk",0,file.length())){
                byte[] bytes=new byte[8192];int n;
                while((n=in.read(bytes))!=-1)out.write(bytes,0,n);
                s.fsync(out);
            }
            Intent result=new Intent(c,Updates.class);
            int flags=PendingIntent.FLAG_UPDATE_CURRENT;
            if(Build.VERSION.SDK_INT>=31)flags|=PendingIntent.FLAG_MUTABLE;
            PendingIntent reply=PendingIntent.getBroadcast(c,id,result,flags);
            prefs(c).edit().putLong("pending",System.currentTimeMillis()).apply();
            status(c,"Installing update…");
            s.commit(reply.getIntentSender());
        }catch(Exception e){
            prefs(c).edit().remove("pending").apply();
            manager.abandonSession(id);throw e;
        }
    }
    public void onReceive(Context c,Intent result){
        int code=result.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
        if(code==PackageInstaller.STATUS_PENDING_USER_ACTION){
            Intent confirm=result.getParcelableExtra(Intent.EXTRA_INTENT);
            if(active!=null&&confirm!=null){
                try{active.startActivity(confirm);return;}catch(RuntimeException ignored){}
            }
            int id=result.getIntExtra(PackageInstaller.EXTRA_SESSION_ID,-1);
            if(id>=0)try{c.getPackageManager().getPackageInstaller().abandonSession(id);}catch(RuntimeException ignored){}
            status(c,"Update needs approval · open Resonance Live and check again");
        }else status(c,code==PackageInstaller.STATUS_SUCCESS?"Update installed":"Update stopped · tap Check for updates to retry");
        prefs(c).edit().remove("pending").apply();
    }
}
