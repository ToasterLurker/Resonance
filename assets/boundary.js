// Vertices live in the layer's own coordinate system. The controls stay finger-sized at any zoom.
let editingPool=null,vertex=-1,pointDrag=null;
function localPoint(l,x,y,w,h){
 const [a,b]=poolDimensions(l,w,h),r=l.rotation*Math.PI/180;
 const dx=(x-w*l.x/100)*100/l.zoom,dy=(y-h*l.y/100)*100/l.zoom;
 return [(dx*Math.cos(r)+dy*Math.sin(r))/a,(-dx*Math.sin(r)+dy*Math.cos(r))/b]
}
function screenPoints(l,w,h){
 const [a,b]=poolDimensions(l,w,h),r=l.rotation*Math.PI/180,z=l.zoom/100;
 return polygon(l).map(([x,y])=>[w*l.x/100+z*(x*a*Math.cos(r)-y*b*Math.sin(r)),h*l.y/100+z*(x*a*Math.sin(r)+y*b*Math.cos(r))])
}
function nearestEdge(points,x,y,line=false){
 let best=Infinity,at=0;
 points.forEach(([a,b],i)=>{
  if(line&&i===points.length-1)return;
  const [c,d]=points[(i+1)%points.length],dx=c-a,dy=d-b;
  const t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);
  const dist=Math.hypot(x-a-t*dx,y-b-t*dy);
  if(dist<best){best=dist;at=i+1}
 });
 return at
}
function outline(c,w,h){
 const l=currentLayer();
 if(![8,9,10,11,14].includes(l?.type))return;
 const [a,b]=poolDimensions(l,w,h);
 c.save();c.translate(w*l.x/100,h*l.y/100);c.rotate(l.rotation*Math.PI/180);
 c.scale(l.zoom/100,l.zoom/100);poolPath(c,l,a,b);
 c.strokeStyle='#bcfff1ad';c.lineWidth=125/l.zoom;c.setLineDash([5,5].map(n=>100*n/l.zoom));c.stroke();c.restore();
 if(l!==editingPool||l.pool!==9)return;
 c.save();c.lineWidth=2;c.strokeStyle='#09242b';
 screenPoints(l,w,h).forEach(([x,y],i)=>{
  c.fillStyle=i===vertex?'#ffcd76':'#78f1d7';c.beginPath();c.arc(x,y,i===vertex?9:7,0,2*Math.PI);c.fill();c.stroke()
 });c.restore()
}
function stopPoints(){
 if(editingPool)persist();
 editingPool=null;pointDrag=null;vertex=-1;stage.classList.toggle('pointMode',false)
}
function boundaryControls(parent,l){
 const wrap=item(parent,'div','','pointTools'),tools=item(wrap,'div','','tools');
 const toggle=btn(tools,'Edit points',()=>activate(editingPool!==l));
 const remove=btn(tools,'Delete point',()=>{
  if(vertex<0||l.points.length<=(isLine(l)?2:3))return;
  l.points.splice(vertex,1);vertex=-1;sync();persist()
 });
 const reset=btn(tools,'Reset shape',()=>{l.points=isLine(l)?pathDefault():defaultPoints();vertex=-1;sync();persist()});
 const help=item(wrap,'p','','hint');
 function sync(){
  const on=editingPool===l;
  toggle.textContent=on?'Finish points':'Edit points';toggle.classList.toggle('primary',on);
  remove.hidden=reset.hidden=!on;remove.disabled=vertex<0||l.points.length<=(isLine(l)?2:3);
  help.textContent=on?'Tap the preview to add a point. Drag a dot to move it. Select a dot to delete it. Keep at least '+(isLine(l)?'two':'three')+' points.':'Edit points to reshape the boundary, or drag and pinch to move the whole layer.'
 }
 function activate(on){
  stopPoints();wrap.hidden=l.pool!==9;
  if(on&&!wrap.hidden){l.points??=isLine(l)?pathDefault():defaultPoints();editingPool=l;stage.classList.toggle('pointMode',true)}
  sync()
 }
 wrap.hidden=l.pool!==9;sync();
 wrap.update=activate;wrap.syncPoint=sync;
 return wrap
}
function handlePoint(e){
 const l=editingPool;if(!l||l!==currentLayer())return;
 e.preventDefault();e.stopImmediatePropagation();
 const w=canvas.clientWidth,h=canvas.clientHeight;
 const {x,y}=point(e);
 if(e.type==='pointerdown'){
  if(pointDrag!==null||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);pointDrag=e.pointerId;
  const points=screenPoints(l,w,h);
  let distance=21;vertex=-1;
  points.forEach(([a,b],i)=>{const d=Math.hypot(a-x,b-y);if(d<distance){distance=d;vertex=i}});
  if(vertex<0){vertex=nearestEdge(points,x,y,isLine(l));l.points.splice(vertex,0,localPoint(l,x,y,w,h))}
  document.querySelector('.pointTools')?.syncPoint();persist()
 }else if(e.pointerId===pointDrag){
  if(e.type==='pointermove')l.points[vertex]=localPoint(l,clamp(x,8,w-8),clamp(y,8,h-8),w,h);
  else{pointDrag=null;persist()}
 }
}
for(const event of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,handlePoint,true);
