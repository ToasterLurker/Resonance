const statusLine={},canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
const layers=JSON.parse(Wallpaper.layers());
layers.forEach(ensurePicture);
let start;
function tick(w,h,now,input){
 start??=now;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 levels.splice(0,5,...input[0]);bars.splice(0,48,...input[1]);
 render(ctx,w,h,(now-start)/1000,layers);
 Wallpaper.frame(canvas.toDataURL('image/jpeg',.9).split(',')[1])
}
Wallpaper.ready()
