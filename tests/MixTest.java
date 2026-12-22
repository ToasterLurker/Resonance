package studio.resonance.live;
import java.util.*;
public class MixTest {
    public static void main(String[] args){
        assert Mix.Stack.initial(Collections.emptyMap()).activeIds().isEmpty();
        Mix.Stack original=new Mix.Stack(Mix.decode(Mix.values[0]));
        assert original.activeIds().equals(Arrays.asList(0,2));
        assert original.hiddenIds().isEmpty();
        Mix.Stack active=new Mix.Stack(Mix.decode("on2=false on4=true"));
        assert active.activeIds().equals(Arrays.asList(0,4));
        active.add(4);
        active.rows.get(6).put("x",17);
        active.show(4,false);
        assert active.activeIds().equals(Arrays.asList(0,6));
        assert active.hiddenIds().equals(Collections.singletonList(4));
        active.show(6,false);
        active.show(0,false);
        assert active.activeIds().isEmpty();
        active=new Mix.Stack(Mix.decode(Mix.encode(active.flatten())));
        active.show(6,true);
        assert active.activeIds().equals(Collections.singletonList(6));
        assert active.rows.get(6).get("x").equals(17);
        System.out.println("PASS: empty start, active-only list, disabled slots, hidden duplicates and restore");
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
        for(int layout=0;layout<9;layout++){
            Mix.Stack legacy=new Mix.Stack(Mix.decode("2layout="+layout+" 2y=73 2shape=4 on2=false"));
            Map<String,Object> migrated=legacy.flatten();
            assert migrated.get(Mix.side(layout)?"2x":"2y").equals(73);
            assert migrated.get("on0").equals(true)&&migrated.get("on2").equals(false);
            assert new Mix.Stack(migrated).flatten().equals(migrated);
        }
        Mix.Stack stack=new Mix.Stack(all);
        for(int i=5;i>=0;i--){
            stack.duplicate(i);
            assert stack.rows.get(i).equals(stack.rows.get(i+1));
            stack.rows.get(i+1).put("rotation",359);
            stack.rows.get(i+1).put("x",87);
            assert !stack.rows.get(i).containsKey("rotation");
        }
        for(int i=0;i<6;i++)stack.add(i);
        assert stack.rows.size()==18;
        Map<String,Object> snapshot=stack.flatten();
        assert new Mix.Stack(Mix.decode(Mix.encode(snapshot))).flatten().equals(snapshot);
        stack.rows.remove(0);
        assert stack.flatten().get("0rotation").equals(359);
        stack.rows.clear();
        assert new Mix.Stack(Mix.decode(Mix.encode(stack.flatten()))).rows.isEmpty();
        System.out.println("PASS: legacy position migration, duplicates, removal, 18-layer preset and empty stack");
        assert Mix.decode(Mix.encode(all)).equals(all);
        for(String bad:new String[]{"on1=maybe","0map0=5","2shape=6","junk"}){
            try{Mix.decode(bad);throw new AssertionError(bad);}catch(IllegalArgumentException ok){}
        }
        System.out.println("PASS: four presets, all mix controls, malformed snapshots");
    }
}
