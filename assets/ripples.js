const waterModes=['Calm','Windy','Rapids'];
// Preserve the shape numbers of existing presets.
const pools=['Rectangle','Rounded rectangle','Circle','Oval','Diamond','Hexagon','Triangle','Full canvas','Square','Custom'];
const waterProfiles=[
 {count:4,life:4.3,drift:.026,crest:.042,speed:1.1},
 {count:9,life:2.9,drift:.063,crest:.092,speed:2.6},
 {count:16,life:1.85,drift:.095,crest:.17,speed:4.8}
];
const waterStates=new WeakMap();
function defaultPoints(){return [[-.42,-.35],[.42,-.35],[.42,.35],[-.42,.35]]}
function poolDimensions(l,w,h){
 if(l.pool===7)return [w,h];
 if(l.pool===2||l.pool===8)return [Math.min(w,h)*.8,Math.min(w,h)*.8];
 return [w*.82*l.poolWidth/100,h*.65*l.poolHeight/100]
}
function polygon(l){
 if(l.pool===9)return l.points??=isLine(l)?pathDefault():defaultPoints();
 if(l.pool===4)return [[0,-.5],[.5,0],[0,.5],[-.5,0]];
 if(l.pool===5)return [[-.25,-.5],[.25,-.5],[.5,0],[.25,.5],[-.25,.5],[-.5,0]];
 if(l.pool===6)return [[0,-.5],[.5,.5],[-.5,.5]];
 return null
}
function poolPath(c,l,w,h){
 const pts=polygon(l);
 c.beginPath();
 if(pts){
  pts.forEach(([x,y],i)=>i?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h));if(!isLine(l))c.closePath()
 }else if(l.pool===1)c.roundRect(-w/2,-h/2,w,h,Math.min(w,h)*.125);
 else if(l.pool===2||l.pool===3)c.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);
 else c.rect(-w/2,-h/2,w,h)
}
function inside(pts,x,y){
 let ok=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const [a,b]=pts[i],[c,d]=pts[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)ok=!ok
 }
 return ok
}
function spawn(l){
 const pts=polygon(l);
 const xs=pts?.map(p=>p[0]),ys=pts?.map(p=>p[1]);
 const xmin=pts?Math.min(...xs):-.5,xmax=pts?Math.max(...xs):.5;
 const ymin=pts?Math.min(...ys):-.5,ymax=pts?Math.max(...ys):.5;
 let x,y;
 for(let n=0;n<96;n++){
  x=xmin+Math.random()*(xmax-xmin);y=ymin+Math.random()*(ymax-ymin);
  if(pts?inside(pts,x,y):l.pool===2||l.pool===3?x*x+y*y<.22:Math.abs(x)<.44&&Math.abs(y)<.45)break
 }
 return {x,y,len:.7+Math.random()*.65,age:0,phase:Math.random()*6.28,pace:.8+Math.random()*.4,color:Math.random()}
}
function rippleAlpha(age){
 return Math.sin(Math.PI*clamp(age,0,1))**1.3
}
function drawWater(c,l,w,h,t,m,hit,frozen){
 const [width,height]=poolDimensions(l,w,h);
 if(width<=0||height<=0)return;
 fillLand(c,l,width,height);
 const p=waterProfiles[l.water],motion=m[0];
 const key=[l.pool,l.water,l.pool===9?JSON.stringify(l.points??=defaultPoints()):''].join(':');
 let s=waterStates.get(l);
 if(!s||s.key!==key){
  s={key,time:t,clock:0,marks:Array.from({length:p.count},(_,i)=>({...spawn(l),age:(i+.5)/p.count}))};
  waterStates.set(l,s)
 }
 const dt=hit||frozen?0:clamp(t-s.time,0,.08);
 if(!hit&&!frozen){s.time=t;s.clock+=dt*(1+motion*1.25)}
 const alpha=c.globalAlpha;
 c.save();poolPath(c,l,width,height);c.clip('evenodd');
 const unit=Math.min(Math.min(w,h),width*1.55,height*2.8);
 c.lineJoin='round';c.lineCap='round';
 for(let i=0;i<s.marks.length;i++){
  let mark=s.marks[i];
  mark.age+=dt*mark.pace*(1+motion*.62)/p.life;
  if(mark.age>=1){mark=s.marks[i]=spawn(l)}
  const q=mark.age,fade=rippleAlpha(q),phase=mark.phase+s.clock*p.speed;
  const x=mark.x*width+(q-.5)*p.drift*unit,y=mark.y*height+Math.sin(phase*.65)*unit*.006;
  const length=unit*.105*mark.len*l.size/100*(.7+.3*fade);
  const amplitude=length*p.crest*(.72+motion*.7);
  c.globalAlpha=alpha*fade;
  c.strokeStyle=l.gradient?colorAt(l.colors,mark.color,130*m[1]):
   'hsl('+((l.hue+130*m[1]+18*mark.color)%360)+' 90% '+(68+14*mark.color)+'%)';
  c.lineWidth=Math.max(1.1,unit*.006)*(1+motion*.36);
  c.beginPath();
  for(let k=0;k<=32;k++){
   const f=k/32,theta=f*Math.PI*(3.2+mark.len*.65)-phase;
   const crest=Math.sin(theta)+.14*l.water*Math.sin(2*theta+.5);
   const xx=x+(f-.5)*length,yy=y+amplitude*crest*(.65+.35*Math.sin(f*Math.PI));
   if(k)c.lineTo(xx,yy);else c.moveTo(xx,yy)
  }
  c.stroke()
 }
 c.restore()
}
