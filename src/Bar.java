package studio.resonance.live;

import android.graphics.*;

final class Bar {
    static final String[] names={"Rounded","Square","Diamond","Spikes","Blocks","Dots"};
    private final Path path=new Path();

    void render(Canvas c,Paint p,int shape,Spectrum b){
        int prior=c.save();
        c.translate(b.x,b.y);
        if(b.angle!=0)c.rotate(b.angle);
        float y=b.anchored?-b.level:0;
        if(b.anchored&&(shape==4||shape==5)){
            // Keep existing dots or blocks stationary as the tip grows.
            boolean dots=shape==5;
            p.setStyle(Paint.Style.FILL);
            float pitch=Math.max(1,b.radius*(dots?2.6f:1.65f));
            float units=2*b.level/pitch;
            for(int j=0;j<=Math.ceil(units);j++){
                float r=b.radius*Math.min(1,1+units-j);
                float cy=-j*pitch;
                if(dots)c.drawCircle(0,cy,r,p);
                else c.drawRect(-b.radius,cy-r*.55f,b.radius,cy+r*.55f,p);
            }
        }else draw(c,p,shape,0,y,b.radius,b.level);
        c.restoreToCount(prior);
    }

    // The editor thumbnails and both live surfaces use the same geometry.
    void draw(Canvas c,Paint p,int shape,float x,float y,float radius,float level){
        float h=level+radius;
        p.setStyle(Paint.Style.FILL);
        switch(shape){
        case 1:
            c.drawRect(x-radius,y-h,x+radius,y+h,p);
            break;
        case 2:
        case 3:
            path.rewind();
            path.moveTo(x,y-h);
            float waist=shape==2?y:y+h;
            path.lineTo(x+radius,waist);
            if(shape==2)path.lineTo(x,y+h);
            path.lineTo(x-radius,waist);
            path.close();
            c.drawPath(path,p);
            break;
        case 4:
        case 5:
            // A partial last pair grows into view as the level rises.
            boolean dots=shape==5;
            float pitch=Math.max(level/32f,radius*(dots?2.6f:1.65f));
            if(pitch<=0)return;
            int n=(int)Math.ceil(level/pitch);
            for(int j=-n;j<=n;j++){
                float cy=y+j*pitch;
                float r=radius*Math.min(1,1+level/pitch-Math.abs(j));
                if(dots)c.drawCircle(x,cy,r,p);
                else c.drawRect(x-radius,cy-r*.55f,x+radius,cy+r*.55f,p);
            }
            break;
        default:
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeWidth(radius*2);
            c.drawLine(x,y-level,x,y+level+1,p);
        }
    }
}
