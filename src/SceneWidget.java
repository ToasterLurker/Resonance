package studio.resonance.live;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.graphics.*;
import android.util.Base64;
import android.widget.RemoteViews;

public class SceneWidget extends AppWidgetProvider {
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("studio",0);}
    static ComponentName name(Context c){return new ComponentName(c,SceneWidget.class);}
    static Bitmap bitmap(Context c,String key){
        String data=prefs(c).getString(key,"");
        if(data.isEmpty())return null;
        byte[] b=Base64.decode(data,Base64.DEFAULT);
        return BitmapFactory.decodeByteArray(b,0,b.length);
    }
    static void refresh(Context c){
        AppWidgetManager m=AppWidgetManager.getInstance(c);
        if(m.getAppWidgetIds(name(c)).length==0)return;
        String pkg=c.getPackageName();
        int id=c.getResources().getIdentifier("scene","id",pkg);
        RemoteViews v=new RemoteViews(pkg,c.getResources().getIdentifier("widget","layout",pkg));
        Bitmap b=bitmap(c,"widget");
        if(b!=null)v.setImageViewBitmap(id,b);
        v.setOnClickPendingIntent(id,PendingIntent.getActivity(c,0,new Intent(c,Studio.class)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE));
        m.updateAppWidget(name(c),v);
    }
    public void onUpdate(Context c,AppWidgetManager m,int[] ids){refresh(c);}
}
