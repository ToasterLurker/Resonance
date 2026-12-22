package studio.resonance.live;

final class UpdatePolicy {
    static boolean current(int pending,int reply){
        return pending>=0 && pending==reply;
    }
    static boolean automaticRetryAllowed(long held,long candidate,boolean manual){
        return manual || held!=candidate;
    }
    static boolean busy(long now,long started){
        return started>0 && now>=started && now-started<120000;
    }
    static String failure(int code,String detail){
        String[] reasons={"Success","Installation failed","Installation blocked","Installation cancelled",
            "Invalid APK","Package conflict","Insufficient storage","Incompatible update","Installation timed out"};
        String reason=code>0&&code<reasons.length?reasons[code]:"Installation failed";
        String message=detail==null?"":detail.trim();
        if(message.length()>240)message=message.substring(0,240)+"…";
        return reason+" (Android "+code+")"+(message.isEmpty()?"":" · "+message);
    }
}
