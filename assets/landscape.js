const grassStyles=['Meadow','Wild grass','Reeds','Silhouette'];
const isLine=l=>(l.type===9||l.type===11)&&l.placement===0;
const pathDefault=()=>[[-.5,0],[-.2,-.04],[.16,.04],[.5,0]];
function landDefaults(type){
 if(type===8)return {fillMode:0,solid:'#123c56',stops:['#246579','#081431'],angle:90};
 if(type===10)return {...landDefaults(8),fillMode:1,solid:'#174340',stops:['#22614a','#071827'],pool:9,poolWidth:90,poolHeight:56,map0:4,hue:158,opacity:100};
 if(type===11)return {...landDefaults(9),y:66,size:80,bushHeight:70,density:80,bushes:90,variation:65,
  colors:['#041929','#0c504b','#46b198','#b3f0ba'],hue:162};
 if(type!==9)return {};
 return {pool:9,poolWidth:120,poolHeight:42,placement:0,style:0,y:76,opacity:100,
  hue:146,gradient:true,colors:['#092b36','#198158','#a8df7c'],map0:1,map1:4,map2:4,
  density:95,variation:53,bladeWidth:100,wind:42,direction:0,speed:55,shade:35,
  roll:2,spark:3,smoothing:28,seed:Math.floor(Math.random()*2147483647)}
}
function initPaint(l){
 if(l.type===8&&l.fillMode===undefined)Object.assign(l,landDefaults(8))
}
function fillLand(c,l,w,h,shift=0){
 initPaint(l);
 if(!l.fillMode)return;
 c.save();poolPath(c,l,w,h);
 if(l.fillMode===1)c.fillStyle=shift?colorAt([l.solid,l.solid],0,shift):l.solid;
 else{
  const r=l.angle*Math.PI/180,dx=Math.cos(r),dy=Math.sin(r);
  let left=-w/2,right=w/2,top=-h/2,bottom=h/2;
  const pts=polygon(l);
  if(pts){
   const xs=pts.map(p=>p[0]*w),ys=pts.map(p=>p[1]*h);
   left=Math.min(...xs);right=Math.max(...xs);top=Math.min(...ys);bottom=Math.max(...ys)
  }
  const span=Math.max(.01,(Math.abs(dx)*(right-left)+Math.abs(dy)*(bottom-top))/2);
  const cx=(left+right)/2,cy=(top+bottom)/2;
  const grad=c.createLinearGradient(cx-span*dx,cy-span*dy,cx+span*dx,cy+span*dy);
  l.stops.forEach((color,n)=>{const f=n/(l.stops.length-1);grad.addColorStop(f,shift?colorAt(l.stops,f,shift):color)});
  c.fillStyle=grad
 }
 c.fill('evenodd');c.restore()
}
function boundaryNodes(l,w,h){
 const pts=polygon(l);
 if(pts)return pts.map(([x,y])=>[x*w,y*h]);
 if(l.pool===2||l.pool===3)return Array.from({length:96},(_,i)=>[Math.cos(i*Math.PI/48)*w/2,Math.sin(i*Math.PI/48)*h/2]);
 const r=l.pool===1?Math.min(w,h)/8:0,points=[];
 for(let corner=0;corner<4;corner++){
  const cx=(corner===0||corner===3?1:-1)*(w/2-r),cy=(corner<2?1:-1)*(h/2-r);
  for(let j=0;j<=(r?10:0);j++){
   const a=(corner+j/10)*Math.PI/2;points.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])
  }
 }
 return points
}
const stands=new WeakMap(),shrubs=new WeakMap();
function grassRoots(l,w,h,unit,bush=false){
 const cache=bush?shrubs:stands,density=bush?l.bushes:l.density,forest=l.type===11;
 const pts=boundaryNodes(l,w,h),key=JSON.stringify([pts,l.placement,density,unit,l.seed]);
 if(cache.get(l)?.key===key)return cache.get(l).roots;
 let seed=(l.seed^(bush?0xa78b2c5d:0))>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 let roots=[];
 function plant(x,y){roots.push({x,y,j:rand()*2-1,tilt:rand()-.5,color:rand(),tip:rand(),lean:rand()})}
 if(l.placement===1){
  // Distribute roots by area inside even concave custom boundaries.
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys);
  const dx=Math.max(...xs)-x0,dy=Math.max(...ys)-y0;
  const n=Math.min(forest?320:1600,Math.ceil(dx*dy/(unit*unit)*density*(forest?(bush?2.4:1.35):15)));
  for(let i=0;i<n;i++){
   const x=x0+dx*rand(),y=y0+dy*rand();
   if(inside(pts,x,y))plant(x,y)
  }
 }else{
  if(!isLine(l))pts.push(pts[0]);
  const length=[0];
  for(let i=1;i<pts.length;i++)length.push(length[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const total=length.at(-1),n=Math.min(forest?240:1100,Math.ceil(total/unit*density*(forest?(bush?.37:.19):1.7)));
  let edge=1;
  for(let k=0;k<n;k++){
   const d=(k+rand())*total/n;
   while(edge<length.length-1&&d>length[edge])edge++;
   const p=pts[edge-1],q=pts[edge],f=(d-length[edge-1])/(length[edge]-length[edge-1]||1);
   plant(p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1]))
  }
 }
 roots.sort((a,b)=>a.y-b.y);cache.set(l,{key,roots});return roots
}
function drawGrass(c,l,w,h,t,m){
 const [width,height]=poolDimensions(l,w,h),u=Math.min(w,h);
 const roots=grassRoots(l,width,height,u),a=c.globalAlpha,style=l.style;
 const drift=l.direction?-1:1,wind=l.wind/100,time=t*l.speed*.038;
 const tall=u*[.082,.122,.16,.098][style]*l.size/100,thick=u*[.007,.008,.004,.012][style]*l.bladeWidth/100;
 if(!tall||!thick)return;
 const shade=150*m[1],colors=l.gradient?l.colors.map((s,i)=>colorAt(l.colors,i/(l.colors.length-1),shade)):
  ['hsl('+(l.hue+shade)+' 56% 12%)','hsl('+(l.hue+shade)+' 66% 60%)'];
 if(l.placement===1){poolPath(c,l,width,height);c.clip('evenodd')}
 for(const b of roots){
  const {x,y}=b;
  const patch=Math.sin(x/u*42+y/u*13);
  const variation=l.variation/100;
  const height=tall*Math.max(.14,1+variation*(b.j*.72+patch*(style===1?.59:.22)));
  const width=thick*(.66+b.lean*.72);
  const wave=Math.sin(time-drift*x/u*9+y/u*2+b.j*.16);
  const gust=Math.sin(time*1.6-drift*x/u*6);
  const lean=b.tilt*(style===1?.97:.46)+wind*drift*(.32+wave*(.47+.64*m.roll)+.18*gust+m[0]*.93);
  const tx=x+height*Math.sin(lean),ty=y-height*Math.max(.25,Math.cos(lean*.73));
  const mid=x+height*lean*.14;
  c.globalAlpha=a*(1-l.shade*.008*b.color);
  if(style===3)c.fillStyle=colors[0];
  else{
   const paint=c.createLinearGradient(x,y,tx,ty);
   colors.forEach((color,i)=>paint.addColorStop(i/(colors.length-1),color));c.fillStyle=paint
  }
  c.beginPath();c.moveTo(x-width*.5,y);
  if(style===3){c.lineTo(mid-width*.39,y-height*.55);c.lineTo(tx,ty);c.lineTo(x+width*.5,y)}
  else{c.quadraticCurveTo(mid-width*.36,y-height*.55,tx,ty);c.quadraticCurveTo(mid+width*.47,y-height*.55,x+width*.5,y)}
  c.closePath();c.fill();
  if(style===2&&b.tip>.81){
   c.lineWidth=width*1.9;c.strokeStyle=colors.at(-1);c.beginPath();c.moveTo(tx,ty);c.lineTo(tx+(tx-mid)*.17,ty-height*.12);c.stroke()
  }
  if(m.spark>.01&&b.tip>.57){
   c.globalAlpha=a*m.spark*Math.max(0,Math.sin(t*5+b.lean*47))**6;
   c.fillStyle='#ebffe3';c.beginPath();c.arc(tx,ty,Math.max(.65,width*.52),0,Math.PI*2);c.fill()
  }
 }
}
function copyShore(l,i){
 const shore=layer(9,{placement:2,style:2,size:52,density:48});
 for(const key of ['x','y','rotation','zoom','pool','poolWidth','poolHeight','points'])
  if(l[key]!==undefined)shore[key]=copy(l[key]);
 if(member>=0){mix[i].children.splice(member+1,0,shore);drawUI(i,true,member+1)}
 else{mix.splice(i+1,0,shore);drawUI(i+1,true)}
}
function fillEditor(p,l){
 initPaint(l);
 const water=l.type===8,box=item(p,'div','','palette');
 function redraw(){
  box.replaceChildren();
  const s=select(box,l,'fillMode',water?'Water fill':'Fill',['None','Solid','Gradient']);
  if(!water)s.options[0].disabled=true;
  s.onchange=()=>{l.fillMode=s.selectedIndex;redraw();persist()};
  if(!l.fillMode)return;
  if(l.fillMode===1){
   const row=item(box,'label','','line');item(row,'span','Color');
   const picker=item(row,'input');picker.type='color';picker.value=l.solid;
   picker.oninput=()=>{l.solid=picker.value;persist()};return
  }
  const swatch=item(box,'div','','swatch'),stops=item(box,'div','','stops');
  const update=()=>{swatch.style.background='linear-gradient('+(90+l.angle)+'deg,'+l.stops.join(',')+')';persist()};
  l.stops.forEach((color,n)=>{
   const input=item(stops,'input');input.type='color';input.value=color;input.setAttribute('aria-label','Fill stop '+(n+1));
   input.oninput=()=>{l.stops[n]=input.value;update()}
  });
  const row=item(box,'div','','tools');
  btn(row,'Add stop',()=>{l.stops.push('#ffffff');redraw()}).disabled=l.stops.length>=8;
  btn(row,'Remove last',()=>{l.stops.pop();redraw()}).disabled=l.stops.length<=2;
  btn(row,'Reverse',()=>{l.stops.reverse();redraw()});
  const angle=slider(box,l,'angle','Gradient angle',359,'°');
  angle.addEventListener('input',update);update()
 }
 redraw()
}
function landControls(p,l,i){
 const line=isLine(l);
 if(l.type===9||l.type===11){
  const mode=select(p,l,'placement','Placement',['Line','Fill','Border']);
  mode.onchange=()=>{
   if(line)l.linePoints=copy(l.points??pathDefault());
   else{l.areaPool=l.pool;l.areaPoints=copy(l.points??defaultPoints())}
   l.placement=mode.selectedIndex;
   l.pool=isLine(l)?9:(l.areaPool??l.pool);
   l.points=copy(isLine(l)?l.linePoints||pathDefault():l.areaPoints||defaultPoints());
   drawUI(i,false,member)
  };
  if(l.type===11){
   slider(p,l,'size','Tree height',250);
   slider(p,l,'bushHeight','Bush height',200);
   slider(p,l,'density','Tree density',200);
   slider(p,l,'bushes','Bush density',200);
   item(p,'p','Set either density to zero to hide those plants.','hint')
  }else select(p,l,'style','Grass style',['Meadow','Wild grass','Reeds','Silhouette'])
 }
 if(line)l.points??=pathDefault();
 const shape=line?null:select(p,l,'pool','Boundary',pools);
 const points=boundaryControls(p,l);
 const dimensions=item(p,'div');
 const resize=()=>{dimensions.hidden=[2,7,8].includes(l.pool)};
 if(shape)shape.onchange=()=>{l.pool=shape.selectedIndex;points.update(l.pool===9);resize();persist()};
 resize();
 slider(dimensions,l,'poolWidth','Width',180).min=5;
 slider(dimensions,l,'poolHeight','Height',180).min=5;
 if(l.type===8){
  btn(p,'Add jumping fish',()=>{
   const fish=pondCopy(layer(14),l);
   if(member>=0){mix[i].children.splice(member+1,0,fish);drawUI(i,true,member+1)}
   else{mix.splice(i+1,0,fish);drawUI(i+1,true)}
  },'block');
  btn(p,'Add shoreline grass',()=>copyShore(l,i),'block');
  item(p,'p','Copies this outline into a separate layer of reeds.','hint')
 }
 if(l.type===8||l.type===10)fillEditor(p,l);
 if(l.type===9||l.type===11){
  if(l.type===9){
  item(p,'h3','Blades');
  slider(p,l,'size','Blade height',200);
  slider(p,l,'bladeWidth','Blade width',220);
  slider(p,l,'density','Density',200);
  }
  slider(p,l,'variation','Height variation',100);
  slider(p,l,'shade','Shade variation',100);
  item(p,'h3','Wind');
  select(p,l,'direction','Direction',['Right','Left']);
  slider(p,l,'wind','Wind strength',100);
  slider(p,l,'speed','Sway speed',150)
 }
}

// Both plant types follow one traveling gust. Shear keeps the roots anchored.
function drawForest(c,l,w,h,t,m){
 const [width,height]=poolDimensions(l,w,h),u=Math.min(w,h);
 const drift=l.direction?-1:1,time=t*l.speed*.038,wind=l.wind/100;
 const tones=Array.from({length:32},(_,i)=>l.gradient?colorAt(l.colors,i/31,150*m[1]):
  'hsl('+(l.hue+150*m[1])+' 55% '+(7+65*i/31)+'%)');
 const alpha=c.globalAlpha;
 if(l.placement===1){poolPath(c,l,width,height);c.clip('evenodd')}
 let tint=0;
 function facet(value,...xy){
  c.fillStyle=tones[clamp(Math.round((value+tint)*31),0,31)];
  c.beginPath();c.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  c.closePath();c.fill()
 }
 for(const bush of [false,true]){
  const base=u*(bush?l.bushHeight*.00046:l.size*.00135);
  if(!base)continue;
  for(const b of grassRoots(l,width,height,u,bush)){
   const {x,y}=b;
   const wave=Math.sin(time-drift*x/u*9+y/u*2),gust=Math.sin(time*1.6-drift*x/u*6);
   const breeze=wind*drift*(.32+wave*(.47+.64*m.roll)+.18*gust+m[0]*.93);
   const tall=base*(1+l.variation*.01*(b.j*.64+Math.sin(x/u*19)*.24));
   const broad=tall*(bush?1.45:.29)*(.78+.46*b.lean);
   tint=(b.color-.5)*l.shade*.006;
   const glint=m.spark*.21*Math.max(0,wave);
   c.save();c.translate(x,y);c.transform(broad,0,-tall*(breeze*(bush?.18:.105)+b.tilt*.09),tall,0,0);
   if(!bush){
    facet(.04,-.074,0,0,-.88,.074,0);
    for(let k=0;k<4;k++){
     const r=1-k*.197,top=-.62-k*.126,low=-.13-k*.18;
     facet(.12+k*.064,-r,low,0,top,r,low,.18,low+.043);
     facet(.31+k*.086,-r,low,0,top,-.15*r,low-.065);
     facet(.48+k*.108+glint,-r,low,0,top,-.43*r,low-.14);
     facet(.22+k*.09,0,top,.65*r,low-.045,.17*r,low-.085)
    }
   }else{
    for(const j of [-1,1,0]){
     const cx=j*.54,peak=j===0?-1:-.51-b.tip*.24-j*b.tilt*.29;
     const v=j===0?.08:0;
     facet(.15+v,cx-.53,-.04,cx-.42,peak*.69,cx,peak,cx+.42,peak*.73,cx+.55,0,cx,.04);
     facet(.35+v,cx-.53,-.04,cx-.42,peak*.69,cx,peak,cx+.08,peak*.38);
     facet(.53+v+glint,cx-.42,peak*.69,cx,peak,cx+.42,peak*.73,cx-.13,peak*.56);
     facet(.27+v,cx-.13,peak*.56,cx+.42,peak*.73,cx+.55,0)
    }
   }
   c.restore()
  }
 }
}
