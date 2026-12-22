package studio.resonance.live;
import java.util.Arrays;

class Bands {
    final float[] bars=new float[48], levels=new float[5];
    void read(byte[] data,int hz){
        Arrays.fill(bars,0);
        Arrays.fill(levels,0);
        for(int k=1;k<data.length/2;k++){
            float f=(float)hz*k/data.length;
            if(f>18000) break;
            int i=Math.max(0,Math.min(47,(int)(48*Math.log(f/40)/Math.log(450))));
            int a=data[2*k], b=data[2*k+1];
            float v=(float)(Math.log1p(Math.sqrt(a*a+b*b))/5.2);
            int j=f<250?1:f<2500?2:3;
            bars[i]=Math.max(bars[i],v);
            levels[j]=Math.max(levels[j],v);
            levels[0]=Math.max(levels[0],v);
        }
    }
    void demo(double t){
        for(int i=0;i<48;i++)
            bars[i]=(float)(.5+.3*Math.sin(t*5+i*.4)+.17*Math.cos(i*4+t*3));
        levels[0]=.7f;
        levels[1]=(float)Math.pow(1-t*2%1,3);
        levels[2]=(float)(.5+.4*Math.sin(t*3));
        levels[3]=(float)(.5+.4*Math.cos(t*11));
    }
}
