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
    private static Activity active;
    private static TextView label;
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("updates",0);}
    static boolean enabled(Context c){return prefs(c).getBoolean("auto",true);}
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
    static void setAuto(Context c,boolean on){
        prefs(c).edit().putBoolean("auto",on).apply();
        schedule(c);
        if(on)queue(c,false);
    }
    static void controls(Main a){
        LinearLayout group=a.box(1);
        a.editor.addView(group,2);
        CheckBox auto=new CheckBox(a);
        auto.setText("Automatically check and install updates");
        auto.setChecked(enabled(a));
        auto.setOnCheckedChangeListener((v,b)->setAuto(a,b));
        group.addView(auto);
        LinearLayout row=a.box(0);group.addView(row);
        a.action(row,"Check for updates",v->queue(a,true));
        a.action(row,"Install access",v->{
            try{a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:"+a.getPackageName())));}
            catch(ActivityNotFoundException e){status(a,"Open Install unknown apps in Settings.");}
        });
        a.updateStatus=a.label("",13,a.muted); group.addView(a.updateStatus);
        LinearLayout fallback=a.box(0);group.addView(fallback);
        a.action(fallback,"Try file installer",v->worker.execute(()->check(a.getApplicationContext(),true,true)));
        a.action(fallback,"GitHub release",v->{
            try{a.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(BASE+"latest")));}
            catch(ActivityNotFoundException e){status(a,"No browser available");}
        });
        schedule(a);
    }
    static void studio(Studio c){active=c;label=null;schedule(c);if(enabled(c))queue(c.getApplicationContext(),false);}
    static void pause(Studio c){if(active==c)active=null;}
    static void resume(Main a){
        active=a;label=a.updateStatus;
        label.setText(prefs(a).getString("status","Updates from GitHub Releases"));
        if(enabled(a))queue(a,false);
    }
    static void pause(Main a){if(active==a){active=null;label=null;}}
    static void queue(Context c,boolean manual){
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
    private static void check(Context c,boolean manual){check(c,manual,false);}
    private static void check(Context c,boolean manual,boolean fileInstaller){
        SharedPreferences p=prefs(c);
        if(!manual&&!enabled(c))return;
        long now=System.currentTimeMillis();

        File file=new File(c.getCacheDir(),"release.apk");
        try{
            PackageManager pm=c.getPackageManager();
            PackageInfo mine=pm.getPackageInfo(c.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
            long installed=mine.getLongVersionCode();
            long next=p.getLong("next",0);
            if(next<=installed){
                p.edit().remove("pending").remove("session").remove("held").apply();
            }else if(UpdatePolicy.busy(now,p.getLong("pending",0))){
                if(manual)status(c,"Install in progress · check for an Android prompt. Retry after two minutes.");
                return;
            }else if(p.contains("session")){
                int old=p.getInt("session",-1);
                hold(c,"Install timed out · tap Check for updates to try again");
                try{pm.getPackageInstaller().abandonSession(old);}catch(RuntimeException ignored){}
            }
            boolean held=p.getLong("held",-1)==next;
            if(!manual&&held&&now-p.getLong("lastPoll",0)<1800000)return;
            if(manual||held||next<=installed||!verified(c,file,mine,next)){
                if(!manual&&now-p.getLong("checked",0)<1800000&&p.getLong("installed",0)==mine.getLongVersionCode())return;
                if(!held||manual)status(c,"Checking GitHub…");
                ByteArrayOutputStream buf=new ByteArrayOutputStream();
                download("latest/download/version.txt",buf,32);
                next=Long.parseLong(buf.toString("US-ASCII").trim());
                p.edit().putLong("lastPoll",now).apply();
                if(!UpdatePolicy.automaticRetryAllowed(p.getLong("held",-1),next,manual))return;
                if(next<=installed){
                    p.edit().putLong("checked",now).putLong("installed",mine.getLongVersionCode()).apply();
                    status(c,"Up to date · "+mine.versionName);
                    file.delete();UpdateFile.apk(c).delete();return;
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
            if(fileInstaller){
                // Keep the shared file separate from downloads and suppress automatic retries while away.
                java.nio.file.Files.move(file.toPath(),UpdateFile.apk(c).toPath(),
                    java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                hold(c,"Confirm in Android · if it fails, note the installer message");
                ui.post(()->{
                    if(active==null){status(c,"Keep Resonance open and tap Try file installer again");return;}
                    try{
                        active.startActivity(new Intent(Intent.ACTION_VIEW)
                            .setDataAndType(UpdateFile.URI,UpdateFile.MIME)
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                    }catch(RuntimeException e){status(c,"File installer unavailable · use GitHub release");}
                });
                return;
            }
            try{install(c,file,manual);}
            catch(Exception problem){hold(c,"Installer error · "+problem.getClass().getSimpleName()+" · "+problem.getMessage());}
        }catch(FileNotFoundException e){status(c,"No published update available yet");}
        catch(Exception e){status(c,"Update check failed · "+e.getClass().getSimpleName()+". Tap Check for updates to retry.");}
    }
    private static void install(Context c,File file,boolean manual)throws Exception{
        PackageInstaller manager=c.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(c.getPackageName());
        params.setSize(file.length());
        if(Build.VERSION.SDK_INT>=31)params.setRequireUserAction(manual?
            PackageInstaller.SessionParams.USER_ACTION_REQUIRED:PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id=manager.createSession(params);
        try(PackageInstaller.Session s=manager.openSession(id)){
            try(InputStream in=new FileInputStream(file);OutputStream out=s.openWrite("base.apk",0,file.length())){
                byte[] bytes=new byte[8192];int n;
                while((n=in.read(bytes))!=-1)out.write(bytes,0,n);
                s.fsync(out);
            }
            Intent result=new Intent(c,Updates.class).putExtra("replySession",id);
            int flags=PendingIntent.FLAG_UPDATE_CURRENT;
            if(Build.VERSION.SDK_INT>=31)flags|=PendingIntent.FLAG_MUTABLE;
            PendingIntent reply=PendingIntent.getBroadcast(c,id,result,flags);
            prefs(c).edit().putInt("session",id).putLong("pending",System.currentTimeMillis()).commit();
            status(c,"Installing update…");
            s.commit(reply.getIntentSender());
        }catch(Exception e){
            prefs(c).edit().remove("pending").apply();
            manager.abandonSession(id);throw e;
        }
    }
    private static void hold(Context c,String reason){
        SharedPreferences p=prefs(c);
        p.edit().putLong("held",p.getLong("next",-1)).remove("pending").remove("session").apply();
        status(c,reason);
    }
    public void onReceive(Context c,Intent result){
        SharedPreferences p=prefs(c);
        int id=result.getIntExtra("replySession",-1);
        // Ignore late callbacks from an abandoned session, including STATUS_FAILURE_ABORTED.
        if(!UpdatePolicy.current(p.getInt("session",-1),id))return;
        int code=result.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
        if(code==PackageInstaller.STATUS_PENDING_USER_ACTION){
            Intent confirm=result.getParcelableExtra(Intent.EXTRA_INTENT);
            if(active!=null&&confirm!=null){
                try{
                    status(c,"Waiting for Android approval…");
                    active.startActivity(confirm);
                    return;
                }catch(RuntimeException ignored){}
            }
            hold(c,"Update needs approval · tap Check for updates with this screen open");
            try{c.getPackageManager().getPackageInstaller().abandonSession(id);}catch(RuntimeException ignored){}
        }else if(code==PackageInstaller.STATUS_SUCCESS){
            p.edit().remove("session").remove("pending").remove("held").remove("checked").apply();
            status(c,"Update installed");
        }else{
            hold(c,UpdatePolicy.failure(code,result.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)));
        }
    }
}
