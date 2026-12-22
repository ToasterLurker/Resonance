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
            if(key.matches("on[0-5]")&&("true".equals(v)||"false".equals(v))){
                values.put(key,Boolean.valueOf(v));
            }else if(key.equals("2layout")){
                int n=Integer.parseInt(v);
                if(n<0||n>=Spectrum.names.length)throw new IllegalArgumentException();
                values.put(key,n);
            }else if(key.matches("[0-5](gain|size|hue|opacity|y|map[0-2]|shape)")){
                int n=Integer.parseInt(v);
                if(n<0||n>359||(key.contains("map")&&n>4)||(key.endsWith("shape")&&n>5))
                    throw new IllegalArgumentException();
                values.put(key,n);
            }else throw new IllegalArgumentException();
        }
        return values;
    }
}
