package studio.resonance.live;

// Each band has a local upward axis. Rotate it around the anchor for other directions.
final class Spectrum {
    static final String[] names={"Mirror","Up","Down","Side mirror","Left","Right","Ring out","Ring in","Ring both"};
    float x,y,angle,radius,level;
    boolean anchored;

    void place(int mode,int k,int count,float w,float h,float position,float strength){
        boolean sideways=mode>=3&&mode<=5;
        float pitch=(sideways?h:w)/(count+5);
        float u=Math.min(w,h);
        radius=pitch*.28f;
        x=sideways?w*position:pitch*(k+3);
        y=sideways?pitch*(k+3):h*position;
        angle=mode==2?180:mode==4?-90:sideways?90:0;
        anchored=mode!=0&&mode!=3&&mode!=8;
        if(mode<6){
            float length=strength*.58f;
            if(mode!=0){
                float room=sideways?w:h;
                if(anchored){
                    float usable=room*(mode==1||mode==4?position:1-position);
                    length=Math.min(length,Math.max(0,usable*.5f-radius));
                }else length=Math.min(length,Math.max(0,Math.min(x,w-x)-radius));
            }
            level=length;
            return;
        }
        float ring=u*(mode==6?.19f:mode==7?.4f:.27f);
        float degrees=360f*k/count;
        double radians=Math.toRadians(degrees);
        x=w*.5f+(float)Math.sin(radians)*ring;
        y=h*position-(float)Math.cos(radians)*ring;
        angle=degrees+(mode==7?180:0);
        radius=(float)(2*Math.PI*ring/count)*(mode==6?.32f:.21f);
        float limit=mode==6?.28f:mode==7?.26f:.17f;
        float extent=Math.min(strength*(mode==8?.20f:.34f),u*limit);
        level=extent*(anchored?.5f:1);
    }
}
