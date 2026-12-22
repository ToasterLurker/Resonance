package studio.resonance.live;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

// Only the explicitly granted URI can expose a verified APK. No filesystem paths from callers.
public final class UpdateFile extends ContentProvider {
    static final String MIME="application/vnd.android.package-archive";
    static final Uri URI=Uri.parse("content://studio.resonance.live.install/Resonance.apk");
    static File apk(Context c){return new File(c.getCacheDir(),"installer.apk");}
    public boolean onCreate(){return true;}
    public String getType(Uri uri){return URI.equals(uri)?MIME:null;}
    public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{
        if(!URI.equals(uri)||!"r".equals(mode))throw new FileNotFoundException();
        return ParcelFileDescriptor.open(apk(getContext()),ParcelFileDescriptor.MODE_READ_ONLY);
    }
    public Cursor query(Uri uri,String[] columns,String where,String[] args,String order){
        if(!URI.equals(uri))return null;
        if(columns==null)columns=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor cursor=new MatrixCursor(columns);
        MatrixCursor.RowBuilder row=cursor.newRow();
        for(String col:columns){
            if(OpenableColumns.DISPLAY_NAME.equals(col))row.add("Resonance.apk");
            else if(OpenableColumns.SIZE.equals(col))row.add(apk(getContext()).length());
            else row.add(null);
        }
        return cursor;
    }
    public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
    public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
    public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
}
