let member=-1;
function currentLayer(){return member>=0?mix[open]?.children?.[member]:mix[open]}
function titleOf(l){return l.children?l.name+' ('+l.children.length+')':l.type===6?l.name:types[l.type]}
function createGroup(indices,name){
 const children=mix.filter((_,i)=>indices.includes(i)).flatMap(l=>l.children||[l]);
 if(children.length<2)return;
 const center=k=>clamp(Math.round(children.reduce((s,l)=>s+l[k],0)/children.length),0,100);
 const g=layer(7,{name:name.trim()||'Group',children,x:center('x'),y:center('y'),hue:164,zoom:100,map0:4,opacity:100});
 const at=Math.max(...indices)-indices.length+1;
 mix=mix.filter((_,i)=>!indices.includes(i));mix.splice(at,0,g);drawUI(at,true)
}
function groupDialog(){
 const p=modal('Group layers'),name=item(p,'input');name.type='text';name.maxLength=40;name.placeholder='Group name';name.setAttribute('aria-label','Group name');
 item(p,'p','Choose at least two layers. They move together at the frontmost selection. Selected groups merge into one.','hint');
 const selected=new Set();
 mix.forEach((l,i)=>{
  const label=item(p,'label','','choose');const check=item(label,'input');check.type='checkbox';
  item(label,'span',(i+1)+' · '+titleOf(l));check.onchange=()=>{
   if(check.checked)selected.add(i);else selected.delete(i);
   go.disabled=selected.size<2;go.textContent='Group selected ('+selected.size+')'
  }
 });
 const go=btn(p,'Group selected',()=>{dialog.close();createGroup([...selected],name.value)},'primary block');go.disabled=true
}
// Bake group edits into each member in screen space. Ungrouping never resets their placement.
function changePose(l,next){
 if(l.children){
  const w=canvas.clientWidth||1,h=canvas.clientHeight||1,r=(next.rotation-l.rotation)*Math.PI/180,k=next.zoom/l.zoom;
  for(const child of l.children){
   const dx=(child.x-l.x)*w/100,dy=(child.y-l.y)*h/100;
   child.x=next.x+100*k*(dx*Math.cos(r)-dy*Math.sin(r))/w;
   child.y=next.y+100*k*(dx*Math.sin(r)+dy*Math.cos(r))/h;
   child.rotation=(child.rotation+next.rotation-l.rotation+720)%360;
   child.zoom*=k;delete child.lastMove
  }
 }
 Object.assign(l,next)
}
function groupEditor(p,g,i){
 const r=item(p,'div','','tools');
 btn(r,'Rename',()=>{
  const box=modal('Rename group'),input=item(box,'input');input.type='text';input.maxLength=40;input.value=g.name;
  btn(box,'Save',()=>{g.name=input.value.trim()||g.name;dialog.close();drawUI(i)},'primary block')
 });
 btn(r,'Ungroup',()=>{mix.splice(i,1,...g.children);drawUI()});
 item(p,'h3','Members');
 g.children.forEach((child,n)=>effect(p,child,titleOf(child),()=>drawUI(i,true,n),'Edit'))
}
function memberToolbar(p,i){
 const g=mix[i],n=member;
 btn(p,'Back to '+g.name,()=>drawUI(i,true),'block');
 item(p,'h2',titleOf(g.children[n]));
 const tools=item(p,'div','','tools');
 function reorder(to){
  const child=g.children.splice(n,1)[0];g.children.splice(to,0,child);drawUI(i,false,to)
 }
 btn(tools,'Send back',()=>reorder(n-1)).disabled=n===0;
 btn(tools,'Bring forward',()=>reorder(n+1)).disabled=n===g.children.length-1;
 btn(tools,'Duplicate',()=>{g.children.splice(n+1,0,copy(g.children[n]));drawUI(i,false,n+1)});
 btn(tools,'Take out',()=>{
  const child=g.children.splice(n,1)[0];mix.splice(i+1,0,child);
  if(g.children.length===1)mix[i]=g.children[0];
  drawUI(i+1,true)
 })
}
