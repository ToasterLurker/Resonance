'use strict';
const $=q=>document.querySelector(q),stage=$('#stage'),canvas=$('canvas'),ctx=canvas.getContext('2d'),audio=$('audio'),statusLine=$('#status'),panel=$('#content'),dialog=$('dialog');
const paths=['M2 9Q6 1 12 9T22 9M2 15Q6 7 12 15T22 15','M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0','M3 9v6M8 4v16M13 7v10M18 3v18M22 10v4','M2 12Q6 -2 12 12T22 12','M6 6h.5M15 4h.5M12 11h.5M4 16h.5M18 18h.5M20 9h.5M10 21h.5','M3 3h18v18H3zM7 7h10v10H7z'];
types.push('Image','Group','Ripples','Grass','Shape','Forest','Clouds','Birds','Fish');
paths.push('M9 2L3 11H6L1 18H17L12 11H15ZM9 18V22M16 8L22 18H19M18 18V21');
paths.push('M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.2','M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5');
paths.push('M9 7a3 3 0 1 0 6 0L12 2zM7 12c-7 6 17 6 10 0M4 14c-11 10 27 10 16 0');
paths.push('M3 20h18M6 20Q6 13 2 9Q10 11 11 20Q10 9 15 3Q13 13 14 20Q16 11 22 10Q18 15 18 20','M3 19L6 6L15 3L22 14L15 21Z');
paths.push('M6 19a5 5 0 0 1 0-10a6 6 0 0 1 12 1a4.5 4.5 0 0 1 0 9Z','M2 7Q9 6 12 15Q15 6 22 7','M6 12Q14 2 22 12Q14 22 6 12L2 17V7ZM17 11h.2');
function icon(path){return '<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'}
function item(parent,tag,text='',cls=''){const v=document.createElement(tag);v.textContent=text;v.className=cls;parent.append(v);return v}
function btn(p,text,click,cls=''){const b=item(p,'button',text,cls);b.onclick=click;return b}
let portraitFit=false,mix=copy(livingLake),saved=[],undo=null,hidden=[],tab=0,open=-1;
try{const state=JSON.parse(localStorage.getItem('resonance1'));if(state){portraitFit=!!state.portraitFit;mix=state.mix;saved=state.saved;hidden=state.hidden||[]}}catch{}
function persist(){try{localStorage.setItem('resonance1',JSON.stringify({mix,saved,hidden,portraitFit}))}catch{statusLine.textContent='Storage unavailable. Changes last for this session.'}}
function modal(title){$('#title').textContent=title;const area=$('#inside');area.replaceChildren();if(!dialog.open)dialog.showModal();return area}
function ask(title,go){const box=modal(title);btn(box,'Confirm',()=>{dialog.close();go()},'primary block')}
function effect(p,l,name,fn,extra){
 const b=btn(p,'',fn,'row'),i=item(b,'i');i.style.color='hsl('+l.hue+' 85% 70%)';i.innerHTML=icon(paths[l.type]);if(l.type===6){
  const preview=()=>{const image=pictures.get(l.asset);if(!image)return;
   i.replaceChildren();const thumb=item(i,'canvas');thumb.width=thumb.height=72;
   const factor=72/Math.max((image.naturalWidth||image.width),(image.naturalHeight||image.height));
   const w=(image.naturalWidth||image.width)*factor,h=(image.naturalHeight||image.height)*factor;
   thumb.getContext('2d').drawImage(image,(72-w)/2,(72-h)/2,w,h)
  };
  if(pictures.has(l.asset))preview();else pendingPictures.get(l.asset)?.then(preview)
 }
 item(b,'b',name);item(b,'span',extra);return b
}
function slider(p,l,key,name,max,unit='%',reset=50){
 const label=item(p,'label'),line=item(label,'div','','line');item(line,'span',name);
 const value=item(line,'output',l[key]+unit),range=item(label,'input');range.type='range';range.min=Math.min(0,Math.floor(l[key]));range.max=Math.max(max,Math.ceil(l[key]));range.value=l[key];range.setAttribute('aria-label',name);
 range.refresh=()=>{value.textContent=range.value+unit};range.oninput=()=>{if(l.children)changePose(l,{...position(l),[key]:+range.value});else l[key]=+range.value;range.refresh();updateHint();persist()};
 range.onchange=()=>{if(key==='hue')p.closest('.layer').querySelector('i').style.color='hsl('+l.hue+' 85% 70%)'};
 return range
}
function select(p,l,key,name,choices){
 const line=item(p,'label','','line');item(line,'span',name);const s=item(line,'select');
 choices.forEach(x=>item(s,'option',x));s.selectedIndex=l[key];s.onchange=()=>{l[key]=s.selectedIndex;persist()};return s
}
let positionSliders={},undoMove;
function palette(p,l){
 const box=item(p,'div','','palette');
 function show(){
  box.replaceChildren();
  const header=item(box,'div','','line');item(header,'span',l.gradient?'Gradient':'Hue palette');
  btn(header,l.gradient?'Use hue':'Use gradient',()=>{l.gradient=!l.gradient;show();persist()});
  if(!l.gradient){slider(box,l,'hue','Base hue',359,'°');return}
  const swatch=item(box,'div','','swatch'),row=item(box,'div','','stops');
  const refresh=()=>swatch.style.background='linear-gradient(90deg,'+l.colors.join(',')+')';
  refresh();
  l.colors.forEach((color,n)=>{
   const input=item(row,'input');input.type='color';input.value=color;input.setAttribute('aria-label','Color stop '+(n+1));
   input.oninput=()=>{l.colors[n]=input.value;refresh();persist()}
  });
  const toolbar=item(box,'div','','tools');
  btn(toolbar,'Add stop',()=>{l.colors.push('#ffffff');show();persist()}).disabled=l.colors.length>=8;
  btn(toolbar,'Remove last',()=>{l.colors.pop();show();persist()}).disabled=l.colors.length<=2;
  btn(toolbar,'Reverse',()=>{l.colors.reverse();show();persist()})
 }
 show()
}
function edit(p,l,i){
 prepare(l);
 if(member>=0)memberToolbar(p,i);
 else{
 let r=item(p,'div','','tools');
 btn(r,'Duplicate',()=>{mix.splice(i+1,0,copy(l));drawUI(i+1,true)});
 btn(r,'Hide',()=>{hidden.push({l,i});mix.splice(i,1);drawUI()});
 btn(r,'Remove',()=>ask('Remove '+types[l.type]+'?',()=>{mix.splice(i,1);drawUI()}),'danger');
 const order=item(p,'div','','tools');
 btn(order,'Send back',()=>moveLayer(i,i-1)).disabled=i===0;
 btn(order,'Bring forward',()=>moveLayer(i,i+1)).disabled=i===mix.length-1;
 }
 if(l.children)groupEditor(p,l,i);
 if(l.type===6){
  if(pictures.get(l.asset)===null)item(p,'p','Image unavailable on this device. Replace it below.','hint');
  photoInput(p,l);
  select(p,l,'fit','Image fit',['Inset','Cover','Contain']);
  item(p,'p','Image stored on this device. Map Size to Bass below to make it pulse.','hint')
 }
 item(p,'p','Drag in the preview to move. Pinch and twist with two fingers to resize and rotate.','hint');
 if(l.type===8){
  item(p,'h3','Water activity');
  const modes=item(p,'div','','tools');
  const buttons=waterModes.map((name,n)=>btn(modes,name,()=>{
   l.water=n;buttons.forEach((b,k)=>{b.classList.toggle('primary',n===k);b.setAttribute('aria-pressed',n===k)});persist()
  },n===l.water?'primary':''));
  buttons.forEach((b,k)=>b.setAttribute('aria-pressed',k===l.water));
 }
 if(l.type>=12)sceneControls(p,l,i);
 if([8,9,10,11,14].includes(l.type))landControls(p,l,i);
 if(l.type===2){select(p,l,'layout','Layout',layouts);select(p,l,'shape','Bar shape',shapes)}
 item(p,'h3','Position');
 positionSliders={x:slider(p,l,'x','Horizontal',100),y:slider(p,l,'y','Vertical',100),zoom:slider(p,l,'zoom','Zoom',300),rotation:slider(p,l,'rotation','Rotation',359,'°')};
 positionSliders.zoom.min=Math.min(10,Math.floor(l.zoom)||1);
 const row=item(p,'div','','tools');
 btn(row,'Reset position',()=>{l.lastMove=position(l);changePose(l,{x:50,y:50,zoom:100,rotation:0});drawUI(i,false,member)});
 undoMove=btn(row,'Undo gesture',()=>{if(l.lastMove){changePose(l,l.lastMove);delete l.lastMove;drawUI(i,false,member)}});
 undoMove.disabled=!l.lastMove;
 if(l.children)return;
 item(p,'h3','Appearance');
 if(l.type===6)imageTint(p,l);else if(l.type!==10){
  if(l.type===8)item(p,'h3','Ripple strokes');
  if(l.type===9)item(p,'p',l.style===3?'Silhouette uses the first color.':'Gradient runs from root to tip.','hint');
  if(l.type===11)item(p,'p','The gradient colors the forest from shadows to sunlit tips.','hint');
  palette(p,l)
 }
 if(l.type<9){const size=slider(p,l,'size',l.type===8?'Ripple size':'Effect size',200);if(l.type===8)size.min=40}slider(p,l,'opacity','Opacity',100);
 slider(p,l,'glow','Glow',100);slider(p,l,'blur','Blur',16,' px');
 item(p,'h3','Audio mapping');slider(p,l,'gain','Sensitivity',300);slider(p,l,'smoothing','Smoothing',100);
 if(l.type===9||l.type===11){
  select(p,l,'map0','Gusts',sources);select(p,l,'roll','Rolling sway',sources);select(p,l,'spark','Tip shimmer',sources)
 }else if(l.type!==10)select(p,l,'map0',l.type===8?'Motion':l.type===12?'Pulse':l.type===13?'Wing motion':l.type===14?'Jump boost':'Size',sources);
 select(p,l,'map1',l.type===8?'Stroke hue':'Hue',sources);select(p,l,'map2','Opacity',sources);
}
function add(){
 const p=modal('Add layer');
 types.slice(0,6).forEach((name,type)=>effect(p,layer(type),name,()=>{dialog.close();mix.push(layer(type));drawUI(mix.length-1,true)},'+'));
 effect(p,layer(8),'Ripples',()=>{dialog.close();mix.push(layer(8));drawUI(mix.length-1,true)},'+');
 for(const n of [9,10,11,12,13,14])effect(p,layer(n),types[n],()=>{dialog.close();const next=layer(n);if(n===14&&ponds().length)pondCopy(next,ponds().at(-1));mix.push(next);drawUI(mix.length-1,true)},'+');
 photoInput(p);
 const ridge=effect(p,mountains(),'Mountain ridge',()=>{dialog.close();mix.push(mountains());drawUI(mix.length-1,true)},'+');
 const iconBox=ridge.querySelector('i');iconBox.replaceChildren();const cover=item(iconBox,'img');cover.src='mountains.png';cover.alt='';
 item(p,'p','Images stay on this device. GIFs use one frame.','hint');
 if(hidden.length)item(p,'h3','Restore hidden');
 hidden.forEach(({l,i},n)=>effect(p,l,titleOf(l),()=>{dialog.close();hidden.splice(n,1);const at=Math.min(i,mix.length);mix.splice(at,0,l);drawUI(at,true)},l.x+'%, '+l.y+'%'))
}
function loadMix(layers,off=[]){undo=copy({mix,hidden});mix=copy(layers);hidden=copy(off);tab=0;drawUI()}
function save(){
 const p=modal('Save mix'),name=item(p,'input');name.type='text';name.placeholder='Preset name';name.maxLength=40;name.setAttribute('aria-label','Preset name');
 const saveButton=btn(p,'Save preset',()=>{
  const n=name.value.trim();if(!n){name.focus();return}
  const old=saved.findIndex(x=>x.name.toLowerCase()===n.toLowerCase());
  function write(){const data=copy({name:n,mix,hidden});if(old>=0)saved[old]=data;else saved.push(data);dialog.close();tab=1;drawUI()}
  if(old>=0)ask('Replace '+n+'?',write);else write()
 },'primary block');name.onkeydown=e=>{if(e.key==='Enter')saveButton.click()};name.focus()
}
function drawUI(index=-1,scroll=false,child=-1){
 member=child;
 const visible=referencedImages(mix);
 for(const id of pictures.keys())if(!visible.has(id))pictures.delete(id);
 mix.forEach(l=>{ensurePicture(l);if(l.children)l.children.forEach(prepare)});
 open=index;mix.forEach(prepare);selectionChanged();panel.replaceChildren();persist();$('#layers').classList.toggle('active',!tab);$('#presets').classList.toggle('active',!!tab);
 let r=item(panel,'div','','tools');
 if(!tab)btn(r,'+  Add layer',add,'primary');
 if(!tab&&mix.length>=2)btn(r,'Group',groupDialog);
 btn(r,'Save mix',save,tab?'primary':'');
 if(undo)btn(r,'Undo load',()=>{({mix,hidden}=undo);undo=null;tab=0;drawUI()});
 if(tab){
  item(panel,'h3','My presets');
  if(portraitLake(mix,portraitAspect,true))btn(panel,"Fit current lake to screen",()=>fitCurrentLake(false),"block");
  if(!saved.length)item(panel,'p','Save a mix to keep it on this device.','hint');
  saved.forEach((x,i)=>{let row=item(panel,'div','','preset');let b=btn(row,'',()=>loadMix(x.mix,x.hidden),'row');item(b,'b',x.name);btn(row,'Delete',()=>ask('Delete '+x.name+'?',()=>{saved.splice(i,1);drawUI()}),'danger')});
  item(panel,'h3','Built in');
  presets.forEach(([name,m])=>effect(panel,m[0],name,()=>loadMix(m),m.length+' layers'));
  return
 }
 if(mix.length)item(panel,'p','Tap an effect or choose Edit. Drag the grips to reorder. The last layer draws on top.','hint');
 if(!mix.length)item(panel,'p','Add a layer or choose a preset to begin.','hint');
 const counts={};let target;
 mix.forEach((l,i)=>{
  const section=item(panel,'div','','layer');let n=counts[l.type]=(counts[l.type]||0)+1;
  const b=effect(section,l,titleOf(l)+(n>1&&(l.type<6||l.type>=8)?' '+n:''),()=>drawUI(open===i?-1:i,open!==i),open===i?'Close':'Edit');
  dragHandle(section,i);b.setAttribute('aria-expanded',open===i);
  if(open===i){edit(item(section,'div'),currentLayer(),i);target=b}
 });
 photoInput(panel);
 if(hidden.length)btn(panel,'Restore hidden ('+hidden.length+')',add,'block');
 if(target&&scroll)requestAnimationFrame(()=>{const top=target.getBoundingClientRect().top,offset=matchMedia('(max-width:780px)').matches?$('.monitor').offsetHeight:16;window.scrollBy(0,top-offset-8)})
}
$('#layers').onclick=()=>{tab=0;drawUI()};$('#presets').onclick=()=>{tab=1;drawUI()};
let context,analyser,player,stream,micNode,url,fft,mode='demo',paused=false,token=0,clock=0,prev=0;
function highlight(s,msg){
 mode=s;statusLine.textContent=msg;audio.hidden=s!=='file';
 for(let id of ['demo','file','mic'])$('#'+id).classList.toggle('active',s===id)
}
function stopInput(){
 if(mode==="mic")Native.listen(false);
 token++;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;micNode?.disconnect();micNode=null;
 audio.pause();if(url){audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);url=null}
}
function demo(){stopInput();highlight('demo','Simulated audio · No microphone in use')}
async function setup(){
 if(!context){context=new AudioContext();analyser=context.createAnalyser();analyser.fftSize=4096;analyser.smoothingTimeConstant=.62;fft=new Uint8Array(analyser.frequencyBinCount);player=context.createMediaElementSource(audio);player.connect(analyser);player.connect(context.destination)}
 await context.resume()
}
$('#demo').onclick=demo;$('#file').onclick=()=>$('#pick').click();
$('#pick').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value='';stopInput();const id=token;
 highlight('file',f.name);
 try{await setup();if(id!==token)return;audio.src=url=URL.createObjectURL(f);await audio.play()}catch{if(id===token)statusLine.textContent='Press play or choose a supported audio file.'}
};
$('#mic').onclick=()=>{
 if(mode==='mic'){demo();return}
 stopInput();highlight('mic','Connecting to Android playback…');Native.listen(true)
};
function pauseIcon(){const p=$('#pause');p.innerHTML=icon(paused?'M7 4v16l13-8z':'M8 5v14M16 5v14');p.setAttribute('aria-label',paused?'Resume animation':'Pause animation')}
$('#pause').onclick=()=>{paused=!paused;pauseIcon()};
$('#expand').innerHTML=icon('M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6');
function setExpanded(on){
 stage.classList.toggle('full',on);
 document.documentElement.classList.toggle('expanded',on);
 Native.expand(on);
 fitScene()
}
function fitScene(){
 const box=$('#sceneFrame');
 const [sw,sh]=JSON.parse(Native.displaySize());
 const factor=1024/Math.max(sw,sh);
 const w=Math.max(1,Math.round(sw*factor)),h=Math.max(1,Math.round(sh*factor));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const scale=Math.min(stage.clientWidth/w,stage.clientHeight/h);
 box.style.width=(w*scale)+'px';box.style.height=(h*scale)+'px';
}
new ResizeObserver(fitScene).observe(stage);
window.addEventListener('resize',fitScene);
window.addEventListener('orientationchange',()=>setTimeout(fitScene,200));
fitScene();
$('#expand').onclick=()=>setExpanded(!stage.classList.contains('full'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')setExpanded(false)});
function frame(now){
 requestAnimationFrame(frame);if(now-prev<1000/45)return;
 const dt=Math.min(.06,(now-prev)/1000);prev=now;
 const w=canvas.width,h=canvas.height;
 if(!canvas.clientWidth||!canvas.clientHeight)return;
 if(!paused){
  clock+=dt;
  if(mode==='mic'){
   const [values,spectrum,message]=JSON.parse(Native.sample());
   levels.splice(0,5,...values);bars.splice(0,48,...spectrum);
   if(statusLine.textContent!==message)statusLine.textContent=message
  }else if(mode==='file'&&analyser){analyser.getByteFrequencyData(fft);signal(clock,fft,context.sampleRate)}
  else signal(clock)
 }
 render(ctx,w,h,clock,mix,false,paused);
 const cw=canvas.clientWidth,ch=canvas.clientHeight;
 ctx.save();ctx.scale(w/cw,h/ch);outline(ctx,cw,ch);ctx.restore()
}

