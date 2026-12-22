// Cache each tint independently. Source-atop keeps transparent and partially transparent edges intact.
const tinted=new WeakMap();
function imageSource(l,image){
 if(!l.tintAmount)return image;
 const key=l.tint+':'+l.tintAmount;
 let entry=tinted.get(l);
 if(entry?.key===key&&entry.image===image)return entry.canvas;
 const c=entry?.canvas||document.createElement('canvas');
 c.width=image.naturalWidth||image.width;c.height=image.naturalHeight||image.height;
 const g=c.getContext('2d');
 g.drawImage(image,0,0);
 g.globalCompositeOperation='source-atop';g.globalAlpha=l.tintAmount/100;
 g.fillStyle=l.tint;g.fillRect(0,0,c.width,c.height);
 tinted.set(l,{canvas:c,key,image});return c
}
function hueOf(hex){
 const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16));
 const hi=Math.max(r,g,b),d=hi-Math.min(r,g,b);
 if(!d)return 0;
 const h=hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d;
 return Math.round(60*h+360)%360
}
function hexHue(n){
 const channel=k=>Math.round(255*(1-Math.max(0,Math.min((k+n/60)%6,4-(k+n/60)%6,1)))).toString(16).padStart(2,'0');
 return '#'+[5,3,1].map(channel).join('')
}
function imageTint(parent,l){
 l.tint??='#00ffcc';l.tintAmount??=0;
 const box=item(parent,'div','','palette');
 const line=item(box,'label','','line');item(line,'span','Color overlay');
 const hex=item(line,'output',l.tint.toUpperCase());
 const color=item(line,'input');color.type='color';color.value=l.tint;color.setAttribute('aria-label','Choose overlay color');
 const label=item(box,'label'),head=item(label,'div','','line');item(head,'span','Hue');
 const value=item(head,'output'),hue=item(label,'input','', 'hueTrack');
 hue.type='range';hue.min=0;hue.max=359;hue.setAttribute('aria-label','Overlay hue');
 const amount=slider(box,l,'tintAmount','Tint strength',100);
 function sync(){
  color.value=l.tint;hex.textContent=l.tint.toUpperCase();
  hue.value=hueOf(l.tint);value.textContent=hue.value+'°';
  amount.value=l.tintAmount;amount.refresh()
 }
 function setColor(hex){
  l.tint=hex;if(!l.tintAmount)l.tintAmount=45;sync();persist()
 }
 color.oninput=()=>setColor(color.value);
 hue.oninput=()=>setColor(hexHue(+hue.value));
 btn(box,'Remove tint',()=>{l.tintAmount=0;sync();persist()},'block');
 sync()
}
function mountains(){
 return layer(6,{asset:'builtin:mountains',name:'Mountain ridge',hue:172,map0:4,opacity:100,fit:2})
}
