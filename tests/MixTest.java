package studio.resonance.live;
import java.util.*;
public class MixTest {
    public static void main(String[] args){
        assert Mix.names.length==Mix.values.length;
        for(String preset:Mix.values){
            Map<String,Object> mix=Mix.decode(preset);
            assert Mix.decode(Mix.encode(mix)).equals(mix);
        }
        Map<String,Object> all=new HashMap<>();
        for(int i=0;i<6;i++){
            all.put("on"+i,i%2==0);
            for(String key:"size gain opacity hue y map0 map1 map2".split(" "))all.put(i+key,4);
        }
        all.put("2shape",5);
        assert Mix.decode(Mix.encode(all)).equals(all);
        for(String bad:new String[]{"on1=maybe","0map0=5","2shape=6","junk"}){
            try{Mix.decode(bad);throw new AssertionError(bad);}catch(IllegalArgumentException ok){}
        }
        System.out.println("PASS: four presets, all mix controls, malformed snapshots");
    }
}
