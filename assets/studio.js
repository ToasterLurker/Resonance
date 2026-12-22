$('#about').onclick=()=>{
 const p=modal('Apply scene');
 item(p,'p',mode==='mic'?'Live wallpaper will use device playback when available.':'Wallpaper will animate without music. Select Playback in the editor first for music reaction.','hint');
 btn(p,'Set live wallpaper',()=>applyScene('wall'),'block primary');
 item(p,'p','Android shows the available home and lock screen options. Applying also updates an existing Resonance wallpaper.','hint');
 btn(p,'Add or update widget',()=>applyScene('widget'),'block');
 item(p,'p','The widget shows a still image of this scene. Tap the widget to reopen the editor.','hint');
 btn(p,'Classic editor & updates',()=>{dialog.close();Native.classic()},'block');
 btn(p,'Clear unused images',()=>ask('Remove unused local images?',cleanImages),'block')
};
async function applyScene(target){
 const box=modal('Preparing scene');
 const note=item(box,'p','Loading the layers…');
 try{
  await Promise.all([...pendingPictures.values()]);
  if(!box.isConnected||!dialog.open)return;
  for(const id of referencedImages(mix)){
   if(!pictures.get(id)||sessionPictures.has(id))throw Error('Wait for your photos to finish saving or replace any missing images.')
  }
  const preview=document.createElement('canvas');
  preview.width=target==='widget'?540:canvas.width;
  preview.height=target==='widget'?324:canvas.height;
  render(preview.getContext('2d'),preview.width,preview.height,clock,copy(mix));
  const json=JSON.stringify(mix);
  if(target==='wall')localStorage.setItem('wallMix',json);
  Native.apply(target,json,preview.toDataURL('image/jpeg',.94).split(',')[1]);
  dialog.close()
 }catch(e){note.textContent=e.message}
}
$('#updates').onclick=()=>{
 const p=modal('Updates · '+$('header small').textContent);
 const status=item(p,'p',Native.updateStatus(),'hint');
 btn(p,'Check for updates',()=>{status.textContent='Checking…';Native.checkUpdates()},'primary block');
 const label=item(p,'label','','line');
 item(label,'span','Automatic updates');
 const toggle=item(label,'input');toggle.type='checkbox';toggle.checked=Native.autoUpdates();
 toggle.onchange=()=>Native.setAutoUpdates(toggle.checked);
 btn(p,'Install access & recovery',()=>{dialog.close();Native.classic()},'block');
 const timer=setInterval(()=>{
  if(!dialog.open||!status.isConnected){clearInterval(timer);return}
  status.textContent=Native.updateStatus()
 },750)
}
