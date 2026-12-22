package studio.resonance.live;

import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.text.InputFilter;
import android.view.View;
import android.widget.*;
import java.util.*;

final class Presets {
    private final Main a;
    private final SharedPreferences bank,mix;
    private TextView title,undo;

    Presets(Main activity){
        a=activity;
        bank=a.getSharedPreferences("presets",0);
        mix=a.scene.prefs;
    }
    void controls(){
        title=a.label("",14,a.muted);
        a.editor.addView(title);
        LinearLayout row=a.box(0);
        a.editor.addView(row);
        a.action(row,"Presets",v->choose());
        a.action(row,"Save as",v->save());
        undo=a.action(row,"Undo load",v->apply(bank.getString("undo",""),"Previous mix",true));
        refresh();
    }
    private void refresh(){
        title.setText("Presets  ·  "+names().size()+" saved  ·  "+Mix.names.length+" built in");
        undo.setVisibility(bank.contains("undo")?View.VISIBLE:View.GONE);
    }
    private List<String> names(){
        List<String> list=new ArrayList<>();
        for(String key:bank.getAll().keySet())if(key.startsWith("user:"))list.add(key.substring(5));
        list.sort(String.CASE_INSENSITIVE_ORDER);
        return list;
    }
    private void toast(String msg){Toast.makeText(a,msg,Toast.LENGTH_SHORT).show();}
    private void save(){
        EditText field=new EditText(a);
        field.setSingleLine(true);
        field.setHint("Preset name");
        field.setFilters(new InputFilter[]{new InputFilter.LengthFilter(40)});
        AlertDialog dialog=new AlertDialog.Builder(a).setTitle("Save current mix").setView(field)
            .setNegativeButton("Cancel",null).setPositiveButton("Save",null).show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            String name=field.getText().toString().trim();
            if(name.isEmpty()){field.setError("Enter a name");return;}
            for(String built:Mix.names)if(built.equalsIgnoreCase(name)){
                field.setError("Choose a different name for your copy");return;
            }
            dialog.dismiss();
            for(String old:names())if(name.equalsIgnoreCase(old)){
                new AlertDialog.Builder(a).setTitle("Replace "+old+"?")
                    .setMessage("This replaces the saved preset with the current mix.")
                    .setNegativeButton("Cancel",null).setPositiveButton("Replace",(d,i)->store(old)).show();
                return;
            }
            store(name);
        });
    }
    private void store(String name){
        bank.edit().putString("user:"+name,Mix.encode(mix.getAll())).apply();
        refresh();toast("Saved "+name);
    }
    private void choose(){
        List<String> list=names();
        int count=list.size();
        for(String name:Mix.names)list.add(name+"  ·  Built in");
        new AlertDialog.Builder(a).setTitle("Choose a preset")
            .setItems(list.toArray(new String[0]),(d,n)->{
                if(n>=count){apply(Mix.values[n-count],Mix.names[n-count],false);return;}
                String name=list.get(n),key="user:"+name;
                new AlertDialog.Builder(a).setTitle(name)
                    .setPositiveButton("Load",(r,j)->apply(bank.getString(key,""),name,false))
                    .setNegativeButton("Cancel",null)
                    .setNeutralButton("Delete",(r,j)->new AlertDialog.Builder(a)
                        .setTitle("Delete "+name+"?").setMessage("Your active mix will stay as it is.")
                        .setNegativeButton("Cancel",null).setPositiveButton("Delete",(x,k)->{
                            bank.edit().remove(key).apply();refresh();toast("Deleted "+name);
                        }).show()).show();
            }).setNegativeButton("Cancel",null).show();
    }
    private void apply(String data,String name,boolean restoring){
        Map<String,Object> values;
        try{values=Mix.decode(data);}
        catch(IllegalArgumentException e){toast("Could not read preset");return;}
        if(restoring)bank.edit().remove("undo").apply();
        else bank.edit().putString("undo",Mix.encode(mix.getAll())).apply();
        SharedPreferences.Editor edit=mix.edit().clear();
        for(Map.Entry<String,Object> e:values.entrySet()){
            Object v=e.getValue();
            if(v instanceof Integer)edit.putInt(e.getKey(),(Integer)v);
            else edit.putBoolean(e.getKey(),(Boolean)v);
        }
        edit.apply();
        a.refreshLayers();refresh();toast("Loaded "+name);
    }
}
