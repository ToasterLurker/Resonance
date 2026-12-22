package studio.resonance.live;

public class UpdatePolicyTest {
    public static void main(String[] args){
        assert !UpdatePolicy.current(-1,-1);
        assert !UpdatePolicy.current(-1,22);
        assert !UpdatePolicy.current(23,22);
        assert UpdatePolicy.current(23,23);
        assert !UpdatePolicy.automaticRetryAllowed(7,7,false);
        assert UpdatePolicy.automaticRetryAllowed(7,7,true);
        assert UpdatePolicy.automaticRetryAllowed(7,8,false);
        assert UpdatePolicy.busy(11000,10000);
        assert !UpdatePolicy.busy(130000,10000);
        assert !UpdatePolicy.busy(1,10000);
        assert UpdatePolicy.failure(2,"policy").contains("policy");
        assert UpdatePolicy.failure(6,null).contains("storage");
        assert UpdatePolicy.failure(73,"").contains("73");
        System.out.println("PASS: installer callbacks, retries, new releases, timeouts, failure details");
    }
}
