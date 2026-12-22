const fingers=new Map(),hitCanvas=document.createElement('canvas'),hitCtx=hitCanvas.getContext('2d',{willReadFrequently:true});
const hint=item(stage,'div','','gestureHint'),anchor=item($('#sceneFrame'),'div','','pivot');
let base,selected,previous;
function updateHint(){
 const l=currentLayer();
 hint.hidden=anchor.hidden=!l;
 if(!l)return;
 hint.textContent=types[l.type]+' · '+l.zoom+'% · '+l.rotation+'°';
 anchor.style.left=l.x+'%';anchor.style.top=l.y+'%';
}
function pickLayer(x,y,w,h){
 // Test the drawn pixels in a small neighborhood, front to back.
 hitCanvas.width=33;hitCanvas.height=33;hitCtx.translate(16-x,16-y);
 for(let i=mix.length-1;i>=0;i--){
  hitCtx.clearRect(x-16,y-16,33,33);hitCtx.save();hitCtx.scale(w/canvas.width,h/canvas.height);render(hitCtx,canvas.width,canvas.height,clock,[mix[i]],true);hitCtx.restore();
  const data=hitCtx.getImageData(0,0,33,33).data;
  for(let p=3;p<data.length;p+=4)if(data[p]>5)return i
 }
 return -1
}
function metrics(points){
 const [a,b]=points;
 if(!b)return {...a,dist:1,angle:0};
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,dist:Math.max(6,Math.hypot(b.x-a.x,b.y-a.y)),angle:Math.atan2(b.y-a.y,b.x-a.x)}
}
function transformed(start,from,to,w,h){
 const zoom=clamp(Math.round(start.zoom*to.dist/from.dist),10,300),ratio=zoom/start.zoom;
 const turn=to.angle-from.angle,dx=w*start.x/100-from.x,dy=h*start.y/100-from.y;
 const x=to.x+ratio*(dx*Math.cos(turn)-dy*Math.sin(turn)),y=to.y+ratio*(dx*Math.sin(turn)+dy*Math.cos(turn));
 return {zoom,rotation:(Math.round(start.rotation+turn*180/Math.PI)+720)%360,x:clamp(Math.round(x/w*100),0,100),y:clamp(Math.round(y/h*100),0,100)}
}
function point(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function position(l){return {x:l.x,y:l.y,rotation:l.rotation,zoom:l.zoom}}
function snapshot(){base={start:position(selected),from:metrics([...fingers.values()])}}
function syncPosition(){
 for(const [key,input] of Object.entries(positionSliders)){
  input.value=selected[key];input.refresh()
 }
 updateHint()
}
canvas.addEventListener('pointerdown',e=>{
 if(fingers.size>=2||e.button!==0)return;
 if(!fingers.size){
  if(!mix[open]){
   const p=point(e),id=pickLayer(p.x,p.y,canvas.clientWidth,canvas.clientHeight);
   if(id<0)return;
   tab=0;drawUI(id)
  }
  selected=currentLayer();previous=position(selected)
 }
 canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,point(e));snapshot()
});
canvas.addEventListener('pointermove',e=>{
 if(!fingers.has(e.pointerId)||currentLayer()!==selected)return;
 fingers.set(e.pointerId,point(e));
 changePose(selected,transformed(base.start,base.from,metrics([...fingers.values()]),canvas.clientWidth,canvas.clientHeight));
 syncPosition()
});
function end(e){
 if(!fingers.delete(e.pointerId))return;
 if(fingers.size){snapshot();return}
 if(selected===currentLayer()&&JSON.stringify(position(selected))!==JSON.stringify(previous)){
  selected.lastMove=previous;previous=null;undoMove.disabled=false;persist()
 }
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,end);
const done=btn(stage,'Done',()=>drawUI(),'finish');
function selectionChanged(){
 stopPoints();
 fingers.clear();done.hidden=!mix[open];canvas.classList.toggle('moving',!!mix[open]);updateHint()
}
function moveLayer(from,to){
 if(from===to||to<0||to>=mix.length)return;
 const current=mix[open],layer=mix.splice(from,1)[0];
 mix.splice(to,0,layer);drawUI(mix.indexOf(current))
}
function dragHandle(section,i){
 const grip=btn(section,'',()=>{},'grip');
 grip.innerHTML=icon('M7 5h1M15 5h1M7 12h1M15 12h1M7 19h1M15 19h1');
 grip.setAttribute('aria-label','Drag to reorder '+types[mix[i].type]);
 grip.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();moveLayer(i,i+(e.key==='ArrowUp'?-1:1))}};
 let target=i;
 grip.onpointerdown=e=>{
  grip.setPointerCapture(e.pointerId);target=i;section.classList.add('dragging');
 };
 const rows=()=>Array.from(panel.querySelectorAll('.layer'));
 grip.onpointermove=e=>{
  if(!grip.hasPointerCapture(e.pointerId))return;
  const list=rows();
  if(e.clientY>innerHeight-50)window.scrollBy(0,18);
  else if(e.clientY<Math.max(55,$('.monitor').getBoundingClientRect().bottom*(innerWidth<=780?1:0)))window.scrollBy(0,-18);
  target=list.findIndex(row=>e.clientY<row.getBoundingClientRect().bottom);
  if(target<0)target=list.length-1;
  list.forEach((row,n)=>{row.classList.toggle('before',n===target&&n<i);row.classList.toggle('after',n===target&&n>i)})
 };
 grip.onpointerup=()=>{section.classList.remove('dragging');moveLayer(i,target)};
 grip.onpointercancel=()=>drawUI(open)
}
drawUI();demo();pauseIcon();requestAnimationFrame(frame);
