package studio.resonance.live;
public class BandsTest {
    public static void main(String[] args){
        Bands b=new Bands();
        for(int rate:new int[]{44100,48000}){
            for(int k:new int[]{2,20,100}){
                byte[] fft=new byte[1024];
                fft[k*2+1]=-90;
                b.read(fft,rate);
                int expected=k==2?1:k==20?2:3;
                for(int i=0;i<4;i++)
                    if((i==0||i==expected)!=(b.levels[i]>.8))throw new AssertionError(i);
            }
        }
        b.demo(5);
        if(b.levels[0]==0)throw new AssertionError();
        b.read(new byte[1024],48000);
        for(float v:b.levels)if(v!=0)throw new AssertionError();
        for(float v:b.bars)if(v!=0)throw new AssertionError();
        System.out.println("PASS: bass, mids, treble at 44.1/48 kHz, demo and silence reset");
    }
}
