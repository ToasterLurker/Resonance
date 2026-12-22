const types=['Aurora','Pulse','Spectrum','Waves','Particles','Edge light'],
layouts=['Mirror','Up','Down','Side mirror','Left','Right','Ring out','Ring in','Ring both'],
shapes=['Rounded','Square','Diamond','Spikes','Blocks','Dots'],sources=['Overall','Bass','Mids','Treble','Fixed'];
function layer(type,extra={}){
 return {type,x:50,y:50,rotation:0,layout:0,shape:0,gain:135,size:100,hue:[265,168,174,180,186,192][type],opacity:85,map0:[2,1,0,2,3,0][type],map1:4,map2:4,...(type===8?{water:0,pool:3,poolWidth:100,poolHeight:100,hue:187,map0:1,map1:2,smoothing:20}:{}),...(type>=12?sceneDefaults(type):landDefaults(type)),...extra}
}
const presets=[
 ['Orbit',[layer(0,{opacity:44,hue:209}),layer(2,{layout:6,hue:155}),layer(4,{opacity:72,hue:188})]],
 ['Original',[layer(0),layer(2)]],
 ['Northern Lights',[layer(0,{size:155,hue:145,opacity:93}),layer(3,{hue:173,opacity:62}),layer(4,{hue:206,map2:3})]],
 ['Neon City',[layer(2,{shape:4,hue:268,map1:1,size:88}),layer(5,{hue:180,map2:1})]],
 ['Alpine night',[layer(0,{y:35,hue:150,size:160}),layer(4,{y:35,hue:195}),{...mountains(),y:65,size:90}]],
 ['Glacier lake',[layer(0,{y:25,hue:153,opacity:60}),{...mountains(),y:46,size:85},layer(8,{water:1,pool:0,poolWidth:125,poolHeight:60,y:81,hue:180,opacity:88})]],
 ['Shore at dusk',[
  layer(0,{y:28,hue:152,opacity:44}),{...mountains(),y:49,size:99},
  layer(10,{pool:9,poolWidth:125,poolHeight:57,y:84,fillMode:2,stops:['#194942','#071622'],points:[[-.52,-.58],[-.18,-.48],[.08,-.55],[.5,-.57],[.5,.5],[-.5,.5]]}),
  layer(9,{y:66,size:45,colors:['#062725','#246f55'],seed:247,points:[[-.55,0],[-.3,-.04],[0,.04],[.5,0]]}),
  layer(8,{y:82,pool:3,poolWidth:104,poolHeight:41,fillMode:2,stops:['#20556b','#0e2545','#080f28'],water:1,hue:30,map1:4}),
  layer(9,{placement:2,style:2,y:82,pool:3,poolWidth:104,poolHeight:41,seed:31,size:40,density:36}),
  layer(9,{y:99,style:1,size:90,seed:71,colors:['#06111d','#105345'],points:[[-.53,-.26],[-.3,-.08],[0,.14],[.35,-.1],[.53,-.21]]})
 ]],
 ['Deep Space',[layer(0,{opacity:28,hue:225}),layer(1,{hue:258,map2:1}),layer(4,{hue:175,size:175})]]
];
const woodland=structuredClone(presets.find(([name])=>name==='Shore at dusk')[1]);
woodland.splice(3,0,layer(11,{y:66,seed:719,size:85,points:[[-.55,0],[-.3,-.04],[0,.04],[.5,0]]}));
presets.splice(7,0,['Forest lake',woodland]);
const livingLake=structuredClone(woodland);
livingLake.splice(1,0,layer(12,{seed:803,y:20}),layer(13,{y:28}));
livingLake.splice(8,0,pondCopy(layer(14),livingLake.find(l=>l.type===8)));
presets.splice(8,0,['Living lake',livingLake]);
const copy=x=>JSON.parse(JSON.stringify(x)),levels=[0,0,0,0,0],bars=Array(48).fill(0),mods=new WeakMap();
function signal(t,fft,rate){
 let target=[0,0,0,0,0], bins=Array(48).fill(0);
 if(fft){
  for(let k=1;k<fft.length;k++){
   let f=rate*k/(fft.length*2);if(f>18000)break;
   let i=Math.max(0,Math.min(47,Math.floor(48*Math.log(f/40)/Math.log(450)))),j=f<250?1:f<2500?2:3,v=fft[k]/255;
   bins[i]=Math.max(bins[i],v);target[j]=Math.max(target[j],v);target[0]=Math.max(target[0],v)
  }
 }else{
  let beat=Math.pow(1-t*2%1,3);
  target=[.54+.32*beat,beat,.46+.28*Math.sin(t*2),.45+.34*Math.cos(t*7),0];
  for(let i=0;i<48;i++)bins[i]=Math.min(1,.06+.72*Math.pow(.5+.5*Math.sin(i*.35+t*2.6),2)*(.63+.37*Math.sin(i*4+t*4))+.13*(1+Math.cos(i*2.5-t*3))+beat*.25)
 }
 bins.forEach((v,i)=>bars[i]+=(v-bars[i])*.48);
 target.forEach((v,i)=>levels[i]=v)
}
function bar(c,s,r,v,anchor){
 const h=v+r;c.lineWidth=2*r;c.lineCap='round';c.beginPath();
 if(s===0){c.moveTo(0,-v);c.lineTo(0,v+.4);c.stroke();return}
 if(s===1)c.rect(-r,-h,2*r,2*h);
 if(s===2||s===3){c.moveTo(0,-h);c.lineTo(r,s===2?0:h);if(s===2)c.lineTo(0,h);c.lineTo(-r,s===2?0:h)}
 if(s>=4){
  const pitch=Math.max(1.5,v/32,r*(s===5?2.6:1.65)),n=anchor?2*v/pitch:v/pitch;
  for(let j=anchor?0:-Math.ceil(n);j<=Math.ceil(n);j++){
   const y=(anchor?v:0)-j*pitch,rad=r*Math.max(0,Math.min(1,n+1-Math.abs(j)));
   if(s===5){c.moveTo(rad,y);c.arc(0,y,rad,0,Math.PI*2)}else c.rect(-r,y-rad*.55,2*r,rad*1.1)
  }
 }
 c.fill()
}
const buffers=new WeakMap();
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function prepare(l){
 l.glow??=0;l.blur??=0;l.smoothing??=0;l.zoom??=100;
 l.colors??=['#75fcdc','#728aff','#ff77c3'];l.gradient??=false;
 return l
}
function colorAt(colors,pos,shift){
 const f=clamp(pos,0,1)*(colors.length-1),i=Math.min(colors.length-2,Math.floor(f));
 const v=colors.slice(i,i+2).map(hex=>parseInt(hex.slice(1),16));
 const [r,g,b]=[16,8,0].map(n=>((v[0]>>n)&255)*(1-f+i)+((v[1]>>n)&255)*(f-i));
 if(!shift)return 'rgb('+[r,g,b].map(Math.round).join(',')+')';
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo,L=(hi+lo)/510;
 if(!d)return 'rgb('+[r,g,b].map(Math.round).join(',')+')';
 const H=hi===r?(g-b)/d:hi===g?(b-r)/d+2:(r-g)/d+4;
 return 'hsl('+(H*60+shift)+' '+(100*d/(255*(1-Math.abs(2*L-1))))+'% '+100*L+'%)'
}
function render(out,w,h,t,mix,hit=false,frozen=false){
 const u=Math.min(w,h),tau=Math.PI*2;
 if(!hit){out.fillStyle='#050813';out.fillRect(0,0,w,h)}
 for(const l of mix.flatMap(entry=>entry.children||[entry])){
  prepare(l);
  let c=out,buffer;
  if(!hit&&(l.glow||l.blur)){
   buffer=buffers.get(out);
   if(!buffer){buffer=document.createElement('canvas');buffers.set(out,buffer)}
   const ratio=Math.min(1,1200/Math.max(w,h));
   if(buffer.width!==Math.ceil(w*ratio)||buffer.height!==Math.ceil(h*ratio)){
    buffer.width=Math.ceil(w*ratio);buffer.height=Math.ceil(h*ratio)
   }
   c=buffer.getContext('2d');c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w+1,h+1)
  }
  const m=mods.get(l)||[0,0,0];mods.set(l,m);
  const ease=1-.94*l.smoothing/100;
  if(!hit&&!frozen){
   for(let p=0;p<3;p++){let val=Math.min(1,levels[l['map'+p]]*l.gain/100);m[p]+=(val-m[p])*(val>m[p]?.6:.13)*ease}
   if(l.type===2){
    m.bins??=bars.slice();
    for(let k=0;k<48;k++)m.bins[k]+=(bars[k]-m.bins[k])*ease
   }
  }
  if(l.type===9||l.type===11){
   for(const key of ['roll','spark']){
    m[key]??=0;
    if(!hit&&!frozen)m[key]+=(Math.min(1,levels[l[key]]*l.gain/100)-m[key])*.35*ease
   }
  }
  const bins=m.bins||bars;
  const hue=l.hue+150*m[1],a=l.opacity/100*(l.map2===4?1:.14+.86*m[2]),scale=u*(.21+.6*m[0])*l.size/100;
  c.save();c.translate(w*l.x/100,h*l.y/100);c.rotate(tau*l.rotation/360);c.scale(l.zoom/100,l.zoom/100);
  let fill;
  if(l.gradient&&[0,1,3,5].includes(l.type)){
   const span=l.type===1?Math.max(1,scale*.55):w*.5;
   fill=c.createLinearGradient(-span,0,span,0);
   l.colors.forEach((s,i)=>fill.addColorStop(i/(l.colors.length-1),colorAt(l.colors,i/(l.colors.length-1),150*m[1])))
  }
  const paint=(n=0,b=1)=>{
   c.globalAlpha=a*b;
   c.strokeStyle=c.fillStyle=l.gradient?(fill||colorAt(l.colors,n/(l.type===2?75.2:59),150*m[1])):'hsl('+((hue+n)%360)+' 90% 68%)'
  };
  c.lineCap='round';paint();
  if(l.type>=12)drawScene(c,l,w,h,t,m);
  else if(l.type===11)drawForest(c,l,w,h,t,m);
  else if(l.type===9)drawGrass(c,l,w,h,t,m);
  else if(l.type===10){const dims=poolDimensions(l,w,h);fillLand(c,l,...dims,150*m[1])}
  else if(l.type===8){drawWater(c,l,w,h,t,m,hit,frozen)}else if(l.type===6){
   const image=pictures.get(l.asset);
   if(image){
    const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
    const factor=(l.fit===1?Math.max(w/iw,h/ih):l.fit===2?Math.min(w/iw,h/ih):.65*Math.min(w/iw,h/ih))*
     (l.size/100)*(l.map0===4?1:.8+.55*m[0]);
    if(l.map1!==4)c.filter='hue-rotate('+Math.round(m[1]*150)+'deg)';
    c.drawImage(imageSource(l,image),-iw*factor/2,-ih*factor/2,iw*factor,ih*factor)
   }
  }else if(l.type===0||l.type===3){
   const aurora=l.type===0,count=aurora?48:4;
   c.globalCompositeOperation='lighter';
   c.lineWidth=aurora?u*.027:Math.max(1,u*.004);
   for(let j=0;j<count;j++){
    let q=j/count;paint(q*75,(aurora?.084:.84)*(1-q*.84));c.beginPath();
    for(let k=0;k<=100;k++){
     let x=k*.01,z=Math.sin(x*6+t+q)*.21+Math.sin(x*11-t*.7+q*3)*.09;
     c.lineTo((x-.5)*w,scale*(z+(aurora?q-.55:q*.15)))
    }c.stroke()
   }
  }else if(l.type===1){
   c.lineWidth=u*.005;
   for(let k=0;k<5;k++){paint(k*8,1/(k+1));c.beginPath();c.arc(0,0,scale*(.4+.038*k),0,tau);c.stroke()}
  }else if(l.type===2){
   let mode=l.layout,side=mode>=3&&mode<=5,pitch=(side?h:w)/53,anchor=![0,3,8].includes(mode);
   for(let k=0;k<48;k++){
    c.save();paint(k*1.6);let v=scale*bins[k]*.58,r=pitch*.28;
    if(mode>=6){
     let ring=u*(mode===6?.19:mode===7?.4:.27);
     c.rotate(tau*k/48);c.translate(0,-ring);if(mode===7)c.rotate(Math.PI);
     r=tau*ring/48*(mode===6?.32:.21);
     v=Math.min(scale*bins[k]*(mode===8?.2:.34),u*(mode===6?.28:mode===7?.26:.17))*(anchor?.5:1)
    }else{
     let offset=pitch*(k-23.5);
     c.translate(side?0:offset,side?offset:0);c.rotate([0,0,Math.PI,Math.PI/2,-Math.PI/2,Math.PI/2][mode]);
     let pos=(side?l.x:l.y)/100,room=side?w:h;
     if(mode)v=Math.min(v,Math.max(0,(anchor?(mode===1||mode===4?pos:1-pos)*.5:Math.min(pos,1-pos))*room-r))
    }
    if(anchor)c.translate(0,-v);
    bar(c,l.shape,r,v,anchor);c.restore()
   }
  }else if(l.type===4){
   for(let k=0;k<110;k++){
    let q=(k*.618+t*(.04+.01*(k%5)))%1;paint(k%60,4*q*(1-q));
    c.beginPath();c.arc(w*((k*.38197)%1-.5),(1-2*q)*scale,Math.max(.55,u*.0016)*(1+k%3),0,tau);c.fill()
   }
  }else if(scale>0){
   for(let k=1;k<=14;k++){paint(k,1/k);c.lineWidth=scale*.007*k;c.beginPath();c.roundRect(-w/2+2,-h/2+2,w-4,h-4,u*.065);c.stroke()}
  }
  c.restore();
  if(buffer){
   out.save();
   const dpr=out.getTransform().a;
   if(l.glow){
    out.globalCompositeOperation='lighter';
    out.filter='blur('+((4+l.glow*.12)*dpr)+'px)';
    out.globalAlpha=l.glow/100;
    out.drawImage(buffer,0,0,w,h);out.drawImage(buffer,0,0,w,h);
    out.globalCompositeOperation='source-over';out.globalAlpha=1
   }
   out.filter=l.blur?'blur('+l.blur*dpr+'px)':'none';
   out.drawImage(buffer,0,0,w,h);out.restore()
  }
 }
}
