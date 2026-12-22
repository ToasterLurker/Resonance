// Images stay on-device. Mix snapshots reference opaque IDs instead of embedding image bytes.
const pictures=new Map(),pendingPictures=new Map();
let dbReady;
function database(){
 if(!dbReady)dbReady=new Promise((resolve,reject)=>{
  const req=indexedDB.open('resonance-images',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('assets');
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Storage busy'))
 });
 return dbReady
}
async function asset(id,blob){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('assets',blob?'readwrite':'readonly'),store=tx.objectStore('assets');
  const request=blob?store.put(blob,id):store.get(id);
  tx.oncomplete=()=>resolve(request.result);
  tx.onabort=()=>reject(tx.error)
 })
}
async function decodeImage(blob){
 const url=URL.createObjectURL(blob);
 try{const img=new Image();img.src=url;await img.decode();return img}
 finally{URL.revokeObjectURL(url)}
}
function ensurePicture(l){
 if(l.children){l.children.forEach(ensurePicture);return}
 if(!l.asset||pictures.has(l.asset)||pendingPictures.has(l.asset))return;
 const id=l.asset;
 if(sessionPictures.has(id)){pictures.set(id,sessionPictures.get(id));return}
 const read=id==='builtin:mountains'?loadRidge():asset(id).then(decodeImage);
 pendingPictures.set(id,read.then(img=>pictures.set(id,img)).catch(()=>{
  pictures.set(id,null);statusLine.textContent='Image unavailable on this device. Choose Edit and Replace image.'
 }).finally(()=>pendingPictures.delete(id)))
}
// Use an actual on-page file control. Some mobile browsers ignore synthetic clicks on detached inputs.
const sessionPictures=new Map();
function photoInput(parent,existing=null){
 const box=item(parent,'div','','photoField');
 const id='photo-'+(++photoInput.id);
 const label=item(box,'label',existing?'Replace image':'Image layer');
 label.htmlFor=id;
 const input=item(box,'input');input.id=id;input.type='file';input.accept='image/*';
 input.onchange=()=>{
  const file=input.files?.[0];
  if(!file)return;
  input.value='';
  return importPhoto(file,existing)
 };
 const tools=item(box,'div','','tools');
 const notice=item(box,'p','Choose a photo from your device. Images stay in Resonance.','hint');
 notice.setAttribute('role','status');
 const pasteBox=item(box,'textarea','','pasteTarget');
 pasteBox.rows=2;pasteBox.hidden=true;
 pasteBox.placeholder='Touch and hold here, then choose Paste';
 pasteBox.setAttribute('aria-label','Paste a copied image here');
 const addPhoto=blob=>importPhoto(new File([blob],'Pasted image.'+(blob.type.split('/')[1]||'png'),{type:blob.type}),existing);
 function manualPaste(){
  pasteBox.hidden=false;pasteBox.focus();
  notice.textContent='Copy an image, then long-press the field and choose Paste. If Paste is unavailable, choose a file.'
 }
 pasteBox.onpaste=e=>{
  e.preventDefault();
  const file=clipboardPhoto(e.clipboardData);
  if(file)return addPhoto(file);
  notice.textContent='No image received. Copy the photo itself instead of a link, or choose a file.'
 };
 pasteBox.oninput=()=>{pasteBox.value=''};
 btn(tools,'Paste image',async()=>{
  try{
   const list=await navigator.clipboard.read();
   for(const entry of list){
    const type=entry.types.find(t=>/^image\/(png|webp|jpeg|gif|avif)$/i.test(t));
    if(type)return addPhoto(await entry.getType(type))
   }
   manualPaste()
  }catch{manualPaste()}
 });
 return input
}
photoInput.id=0;
function clipboardPhoto(data){
 const file=Array.from(data?.files||[]).find(f=>f.type.startsWith('image/'));
 if(file)return file;
 return Array.from(data?.items||[]).find(i=>i.kind==='file'&&i.type.startsWith('image/'))?.getAsFile()
}
async function raster(file){
 if(!file.size)throw Error('The file is empty. Choose another photo.');
 if(file.type==='image/svg+xml'||/\.svgz?$/i.test(file.name))throw Error('Export the image as PNG or JPG first.');
 let source;
 if(typeof createImageBitmap==='function'){
  try{source=await createImageBitmap(file)}catch{}
 }
 if(!source)source=await decodeImage(file);
 const width=source.naturalWidth||source.width,height=source.naturalHeight||source.height;
 if(!width||!height)throw Error('Could not read the image size. Try a PNG or JPG.');
 const c=document.createElement('canvas'),ratio=Math.min(1,2048/Math.max(width,height));
 c.width=Math.max(1,Math.round(width*ratio));c.height=Math.max(1,Math.round(height*ratio));
 try{c.getContext('2d').drawImage(source,0,0,c.width,c.height)}finally{source.close?.()}
 return c
}
async function savePicture(id,c){
 const blob=await new Promise(resolve=>c.toBlob(resolve,'image/webp',.94));
 if(!blob)throw Error('Image conversion failed');
 await asset(id,blob)
}
async function importPhoto(file,existing){
 const box=modal('Preparing image'),progress=item(box,'p',file.name);
 let image;
 try{
  image=await raster(file)
 }catch(error){
  if(dialog.open&&box.contains(progress)){
   $('#title').textContent='Could not read photo';box.replaceChildren();
   item(box,'p',error.name==='EncodingError'?'Try a PNG or JPG copy of this photo.':error.message);
   photoInput(box,existing)
  }
  return
 }
 if(!dialog.open||!box.contains(progress))return;
 const id=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
 const l=existing||layer(6,{hue:172,map0:4,opacity:100,fit:0});
 l.asset=id;l.name=file.name||'Image';
 pictures.set(id,image);sessionPictures.set(id,image);
 if(!existing)mix.push(l);
 dialog.close();tab=0;drawUI(existing?open:mix.length-1,true,existing?member:-1);
 const note=item($('.monitor'),'div','Image added · Saving on this device…','photoNote');
 note.setAttribute('role','status');
 try{
  await savePicture(id,image);
  sessionPictures.delete(id);note.textContent='Image saved on this device';
  setTimeout(()=>note.remove(),2500)
 }catch{
  note.textContent='Image added for this session. Device storage is unavailable, so it won’t survive a restart.';
  btn(note,'Dismiss',()=>note.remove())
 }
}
function referencedImages(state){
 const refs=new Set();
 function collect(value){
  if(!value||typeof value!=='object')return;
  if(value.asset)refs.add(value.asset);
  Object.values(value).forEach(collect)
 }
 collect(state);return refs
}
async function cleanImages(){
 const box=modal('Local images');const info=item(box,'p','Checking saved mixes…');
 try{
  const db=await database();
  const tx=db.transaction('assets','readwrite'),store=tx.objectStore('assets');
  let removed=0;
  const refs=referencedImages({wall:JSON.parse(localStorage.getItem('wallMix')),mix,hidden,saved,undo,stored:JSON.parse(localStorage.getItem('resonance1'))});
  const keys=store.getAllKeys();
  keys.onsuccess=()=>{
   for(const id of keys.result)if(!refs.has(id)){
    store.delete(id);pictures.delete(id);removed++
   }
  };
  tx.oncomplete=()=>info.textContent=removed?'Unused images removed: '+removed:'No unused images found.';
  tx.onabort=()=>info.textContent='Could not clean up local images.'
 }catch{info.textContent='Device storage unavailable.'}
}

async function loadRidge(){
 const img=new Image();img.src='mountains.png';await img.decode();return img
}
