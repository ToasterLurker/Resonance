package studio.resonance.live;
public class SpectrumTest {
    public static void main(String[] args){
        Spectrum b=new Spectrum();
        assert !Mix.decode("2shape=4").containsKey("2layout");
        for(int m=0;m<Spectrum.names.length;m++){
            for(int shape=0;shape<6;shape++){
                String data="2layout="+m+" 2shape="+shape;
                assert Mix.encode(Mix.decode(data)).equals(data);
            }
            for(int w:new int[]{480,1080,1920})for(int h:new int[]{480,1080,1920})
                for(int k=0;k<48;k++){
                    b.place(m,k,48,w,h,.5f,0);
                    float x=b.x,y=b.y;
                    assert b.level==0;
                    b.place(m,k,48,w,h,.5f,Math.min(w,h)*.8f);
                    assert b.level>0 && b.radius>0 && b.x==x && b.y==y;
                    double angle=Math.toRadians(b.angle);
                    double len=b.level*(b.anchored?2:1);
                    double dx=len*Math.sin(angle),dy=-len*Math.cos(angle);
                    if(m==0)assert Math.abs(x-w/53f*(k+3))<.001 && !b.anchored;
                    if(m==1)assert dy<0&&b.anchored;
                    if(m==2)assert dy>0&&b.anchored;
                    if(m==3)assert dx>0&&!b.anchored;
                    if(m==4)assert dx<0&&b.anchored;
                    if(m==5)assert dx>0&&b.anchored;
                    if(m>=6){
                        double dot=(x-w*.5)*dx+(y-h*.5)*dy;
                        assert m==7?dot<0:dot>0;
                        assert b.anchored==(m!=8);
                        assert Math.hypot(x+dx-w*.5,y+dy-h*.5)<Math.min(w,h)*.5;
                    }
                }
        }
        try{Mix.decode("2layout=9");throw new AssertionError();}catch(IllegalArgumentException ok){}
        System.out.println("PASS: 9 spectrum layouts, 54 preset combinations, portrait and landscape geometry");
    }
}
