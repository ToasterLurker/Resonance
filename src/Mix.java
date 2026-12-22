package studio.resonance.live;

import java.util.*;

final class Mix {
    static final String[] names={"Original","Northern Lights","Neon City","Deep Space"};
    static final String[] values={
        "",
        "on0=true on2=false on3=true on4=true 0hue=145 0size=155 0opacity=93 3hue=173 3map0=2 3opacity=62 4hue=206 4map2=3",
        "on0=false on2=true on5=true 2shape=4 2hue=268 2map1=1 2size=88 5hue=180 5map0=1 5map2=1",
        "on0=true on1=true on2=false on4=true 0opacity=28 0hue=225 1hue=258 1map0=1 1map2=1 4hue=175 4size=175"
    };
    static final String[] fields={"type","gain","size","hue","opacity","x","y","rotation","map0","map1","map2","shape","layout"};
    static final class Stack {
        final List<Map<String,Object>> rows=new ArrayList<>();
        Stack(Map<String,?> data){
            boolean legacy=!data.containsKey("count");
            int count=legacy?6:(Integer)data.get("count");
            for(int i=0;i<count;i++){
                Map<String,Object> row=new HashMap<>();
                for(String key:fields)if(data.containsKey(i+key))row.put(key,data.get(i+key));
                if(legacy)row.put("type",i);
                int type=(Integer)row.get("type");
                row.put("on",data.containsKey("on"+i)?data.get("on"+i):type==0||type==2);
                // A sideways spectrum used the old Y setting as its X coordinate.
                if(legacy&&type==2&&side((Integer)row.getOrDefault("layout",0))&&row.containsKey("y"))
                    row.put("x",row.remove("y"));
                rows.add(row);
            }
        }
        static Stack initial(Map<String,?> data){
            // Only a fresh install starts blank. Empty legacy preset data means Original.
            return new Stack(data.isEmpty()?Collections.singletonMap("count",0):data);
        }
        List<Integer> activeIds(){
            List<Integer> ids=new ArrayList<>();
            for(int i=0;i<rows.size();i++)if(Boolean.TRUE.equals(rows.get(i).get("on")))ids.add(i);
            return ids;
        }
        List<Integer> hiddenIds(){
            List<Integer> ids=new ArrayList<>();
            for(int i=0;i<rows.size();i++){
                Map<String,Object> row=rows.get(i);
                // Untouched disabled slots in legacy presets have no settings to recover.
                if(Boolean.FALSE.equals(row.get("on"))&&row.size()>2)ids.add(i);
            }
            return ids;
        }
        void show(int id,boolean enabled){
            Map<String,Object> row=rows.get(id);
            row.put("on",enabled);
            if(!enabled)row.putIfAbsent("rotation",0);
        }
        void add(int type){
            Map<String,Object> row=new HashMap<>();
            row.put("type",type);
            row.put("on",true);
            rows.add(row);
        }
        void duplicate(int index){
            rows.add(index+1,new HashMap<>(rows.get(index)));
        }
        Map<String,Object> flatten(){
            Map<String,Object> result=new HashMap<>();
            result.put("count",rows.size());
            for(int i=0;i<rows.size();i++){
                Map<String,Object> row=rows.get(i);
                for(String key:fields)if(row.containsKey(key))result.put(i+key,row.get(key));
                result.put("on"+i,row.get("on"));
            }
            return result;
        }
    }
    static boolean side(int layout){return layout>=3&&layout<=5;}
    // Keys are internal layer IDs. Names live separately and may contain spaces.
    static String encode(Map<String,?> mix){
        List<String> entries=new ArrayList<>();
        for(Map.Entry<String,?> e:mix.entrySet()){
            Object v=e.getValue();
            if(v instanceof Boolean||v instanceof Integer)entries.add(e.getKey()+"="+v);
        }
        Collections.sort(entries);
        return String.join(" ",entries);
    }
    static Map<String,Object> decode(String data){
        Map<String,Object> values=new HashMap<>();
        if(data.isEmpty())return values;
        for(String entry:data.split(" ")){
            int pos=entry.indexOf('=');
            if(pos<=0)throw new IllegalArgumentException();
            String key=entry.substring(0,pos), v=entry.substring(pos+1);
            if(key.matches("on[0-9]+")&&("true".equals(v)||"false".equals(v))){
                values.put(key,Boolean.valueOf(v));
            }else if(key.matches("[0-9]+layout")){
                int n=Integer.parseInt(v);
                if(n<0||n>=Spectrum.names.length)throw new IllegalArgumentException();
                values.put(key,n);
            }else if(key.equals("count")||key.matches("[0-9]+(type|gain|size|hue|opacity|x|y|rotation|map[0-2]|shape)")){
                int n=Integer.parseInt(v);
                if(n<0||(!key.equals("count")&&n>359)||(key.endsWith("type")&&n>5)||(key.contains("map")&&n>4)||(key.endsWith("shape")&&n>5))
                    throw new IllegalArgumentException();
                values.put(key,n);
            }else throw new IllegalArgumentException();
        }
        if(values.containsKey("count")){
            int count=(Integer)values.get("count");
            if(count>values.size())throw new IllegalArgumentException();
            for(int i=0;i<count;i++)if(!values.containsKey(i+"type"))throw new IllegalArgumentException();
        }
        return values;
    }
}
