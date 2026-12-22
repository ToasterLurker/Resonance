const eventsByLayer=new WeakMap();
function sceneDefaults(type){
 const base={seed:Math.random()*10000,gradient:true,smoothing:65,map0:0,opacity:100,direction:0};
 if(type===12)return {...base,y:21,hue:210,colors:['#3a517e','#8399be','#e5e9fc'],opacity:57,speed:40,pulse:20,count:5,spread:24};
 if(type===13)return {...base,y:31,hue:218,colors:['#0b1930','#9bbacc'],speed:65,count:3,interval:42,direction:2,spread:18,map0:2};
 return {...base,y:82,hue:34,colors:['#c35441','#ffad52','#fff2bc'],interval:18,pool:3,poolWidth:104,poolHeight:41,jump:65,map0:1}
}
function pondCopy(dest,src){
 for(const key of ['x','y','rotation','zoom','pool','poolWidth','poolHeight','points']){
  if(src[key]!==undefined)dest[key]=structuredClone(src[key]);else delete dest[key]
 }
 return dest
}
function ponds(){return mix.flatMap(l=>l.children||[l]).filter(l=>l.type===8)}
function sceneControls(p,l,i){
 if(l.type===12){
  slider(p,l,'count','Cloud count',12,'').min=1;
  slider(p,l,'speed','Drift speed',160);
  slider(p,l,'pulse','Pulse strength',100)
 }else{
  const bird=l.type===13;
  btn(p,bird?'Preview flyby':'Preview jump',()=>eventsByLayer.delete(l),'block');
  slider(p,l,'interval',bird?'Time between flocks':'Time between jumps',120,' s').min=bird?12:3;
  if(bird){
   slider(p,l,'count','Flock size',9,'').min=1;
   slider(p,l,'speed','Flight speed',160).min=10
  }else{
   slider(p,l,'jump','Jump height',180);
   ponds().forEach((pond,k)=>btn(p,'Copy outline from Ripples'+(k?' '+(k+1):''),()=>{
    pondCopy(l,pond);eventsByLayer.delete(l);drawUI(i,false,member)
   },'block'))
  }
 }
 if(l.type!==14){
  slider(p,l,'spread','Vertical spread',90);
  select(p,l,'direction','Direction',l.type===12?['Right','Left']:['Right','Left','Random'])
 }
 slider(p,l,'size',types[l.type]+' size',240).min=10
}
function drawScene(c,l,w,h,t,m){
 const u=Math.min(w,h),size=l.size/100,a=c.globalAlpha;
 const color=f=>l.gradient?colorAt(l.colors,f,150*m[1]):'hsl('+(l.hue+150*m[1])+' 68% '+(10+75*f)+'%)';
 let e=eventsByLayer.get(l);
 if(!e){e={start:t,index:0};eventsByLayer.set(l,e)}
 let age=t-e.start;
 if(l.type!==12&&age>=l.interval){e.start=t;age=0;e.index++;e.boost=m[0]}
 function rand(i){const n=Math.sin(l.seed+e.index*277+i*83.7)*43758.545;return n-Math.floor(n)}
 const sign=l.direction===2?(rand(92)<.5?-1:1):l.direction?-1:1;
 if(l.type===12){
  const pulse=m[0]*l.pulse*.01;
  for(let i=0;i<l.count;i++){
   const r=u*size*(.12+.14*rand(i+11)),span=w+3*r;
   const phase=(i+.4+rand(i)*.4)/l.count+age*l.speed*.00048*(.5+rand(i+32));
   const x=sign*(phase%1-.5)*span,y=(rand(i+20)-.5)*h*l.spread*.01;
   const lift=Math.sin(t*.37+i)*.04;
   c.save();c.translate(x,y);c.scale(r*(1+.06*pulse),r*(.62+rand(i+50)*.55)*(1+.37*pulse));
   c.globalAlpha=Math.min(1,a*(.67+.24*rand(i+42)+.49*pulse));
   const g=c.createLinearGradient(0,-.48,0,.12);
   l.colors.forEach((s,k)=>{const f=k/(l.colors.length-1);g.addColorStop(f,color(1-f))});
   c.fillStyle=g;c.beginPath();c.moveTo(-1.22,.07);
   c.bezierCurveTo(-.93,.03,-.9,-.21,-.6,-.14);
   c.bezierCurveTo(-.52,-.33+lift,-.43,-.35,-.27,-.31);
   c.bezierCurveTo(-.09,-.63-lift,.24,-.51,.31,-.24+lift);
   c.bezierCurveTo(.52,-.32,.64,-.17,.68,-.09);
   c.bezierCurveTo(.89,-.14,.92,.04,1.19,.06);
   c.quadraticCurveTo(.04,.17,-1.22,.07);c.fill();
   c.globalAlpha*=.42;c.fillStyle=color(.18);c.beginPath();c.moveTo(-.94,.08);
   c.quadraticCurveTo(-.56,-.1,-.3,-.02);c.quadraticCurveTo(.02,-.23+lift,.27,-.04);
   c.quadraticCurveTo(.48,-.12,.98,.08);c.quadraticCurveTo(0,.18,-.94,.08);c.fill();c.restore()
  }
  return
 }
 if(l.type===13){
  const duration=Math.min(l.interval-3,4.9*65/l.speed),base=(rand(12)-.5)*h*l.spread*.01;
  if(age>duration+2)return;
  for(let i=0;i<l.count;i++){
   const row=Math.ceil(i/2),p=(age-row*.32-rand(i)*.12)/duration;
   if(p<0||p>1)continue;
   const r=u*.023*size*(.76+.48*rand(i+20)),x=(p-.5)*(w+4*r);
   const y=base+(i%2?-1:1)*row*u*.034+u*.035*Math.sin(4*p+rand(57)*6)+u*.004*Math.sin(age*4+i);
   const flap=Math.sin(age*9+i*1.8)*(.65+.18*m[0]);
   c.save();c.translate(sign*x,y);c.scale(sign*r,r);
   c.fillStyle=color(.12+rand(i+5)*.22);c.strokeStyle=color(.84);c.lineWidth=.055;c.beginPath();
   c.moveTo(-1,-flap);c.quadraticCurveTo(-.34,-.42-flap*.2,0,-.04);
   c.quadraticCurveTo(.38,-.52-flap*.18,1,-flap-.14);c.stroke();
   c.quadraticCurveTo(.41,-.27-flap*.18,.08,.16);
   c.lineTo(-.08,.16);c.quadraticCurveTo(-.45,-.2-flap*.2,-1,-flap);c.fill();c.restore()
  }
  return
 }
 if(age>1.75)return;
 // Find a continuous stretch of water, even in a concave pond.
 const dims=poolDimensions(l,w,h),pts=boundaryNodes(l,...dims),ys=pts.map(p=>p[1]);
 const top=Math.min(...ys),bottom=Math.max(...ys);
 let left,right,y;
 for(let k=0;k<12;k++){
  y=top+(bottom-top)*(.22+.56*rand(40+k));
  const xs=[];
  pts.forEach(([x1,y1],i)=>{
   const [x2,y2]=pts[(i+1)%pts.length];
   if((y1>y)!==(y2>y))xs.push(x1+(x2-x1)*(y-y1)/(y2-y1))
  });
  xs.sort((a,b)=>a-b);
  for(let j=0;j+1<xs.length;j+=2)if(xs[j+1]-xs[j]>u*.04){left=xs[j];right=xs[j+1];break}
  if(left!==undefined)break
 }
 if(left===undefined)return;
 const span=right-left,travel=Math.min(span*.56,u*.137*size),dir=rand(28)<.5?-1:1;
 if(age<.06||e.boost===undefined)e.boost=m[0];
 const center=(left+right)/2+(rand(31)-.5)*(span-travel)*.79;
 const r=Math.min(u*.027*size,span*.095),rise=u*.0013*l.jump*(1+.13*e.boost);
 c.save();poolPath(c,l,...dims);c.clip('evenodd');
 for(const land of [0,1]){
  const s=age-.84*land;if(s<0||s>.9)continue;
  const x=center+(land-.5)*travel*dir;
  c.strokeStyle='#98e7ff';c.lineWidth=Math.max(.7,r*.09);
  for(const delay of [0,.16]){
   const q=(s-delay)/.74;if(q<0||q>1)continue;
   c.globalAlpha=a*(1-q)*.83;c.beginPath();c.ellipse(x,y,r*(.4+2*q),r*(.12+.48*q),0,0,Math.PI*2);c.stroke()
  }
 }
 c.restore();
 for(const land of [0,1]){
  const q=(age-.84*land)/.42;if(q<0||q>1)continue;
  c.fillStyle='#c0f4ff';c.globalAlpha=a*(1-q);
  for(let j=0;j<6;j++){
   c.beginPath();c.arc(center+(land-.5)*travel*dir+r*(rand(j)-.5)*5*q,y-r*4*q*(1-q)*(.6+rand(j+10)),r*.105,0,Math.PI*2);c.fill()
  }
 }
 const p=age/.84;if(p>1)return;
 c.globalAlpha=a*Math.min(1,p*12,(1-p)*12);
 c.translate(center+(p-.5)*travel*dir,y);c.scale(dir,1);
 c.beginPath();c.rect(-3*r,-rise-4*r,6*r,r*.12);c.clip();
 c.translate(0,-4*rise*p*(1-p));c.rotate(Math.atan2(4*rise*(2*p-1),travel));c.scale(r,r);
 const paint=c.createLinearGradient(0,-.48,0,.48);
 l.colors.forEach((_,i)=>{const f=i/(l.colors.length-1);paint.addColorStop(f,color(f))});
 c.fillStyle=color(.2);c.beginPath();c.moveTo(-.64,0);c.lineTo(-1.42,-.46);c.lineTo(-1.22,0);c.lineTo(-1.42,.46);c.fill();
 c.fillStyle=paint;c.beginPath();c.moveTo(-.96,0);c.quadraticCurveTo(.18,-.92,1,0);c.quadraticCurveTo(.26,.91,-.96,0);c.fill();
 c.fillStyle='#101728';c.beginPath();c.arc(.56,-.08,.077,0,Math.PI*2);c.fill()
}
