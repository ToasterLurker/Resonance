// Preserve the source mix and its asset IDs. Only move the ridge, leaving the
// hand-drawn shoreline, fish, foreground and sky in their original coordinates.
function portraitLake(rows,aspect,manual=false){
 const result=copy(rows),all=result.flatMap(l=>l.children||[l]);
 const water=all.find(l=>l.type===8);
 if(!water)return null;
 const ridge=all.find(l=>l.type===6&&l.asset==='builtin:mountains')||
  all.find(l=>l.type===6&&/mountain|alpine|ridge|peaks/i.test(l.name||''));
 if(!ridge||ridge.rotation%360||ridge.fit===1)return null;
 const lines=all.filter(l=>[9,11].includes(l.type)&&l.placement===0&&l.y>38&&l.y<water.y);
 const ground=all.find(l=>l.type===10&&l.y>60&&l.pool===9&&l.points?.length>=3);
 const top=ground?ground.y+Math.min(...ground.points.map(p=>p[1]))*.65*ground.poolHeight*(ground.zoom??100)/100:null;
 const bank=lines.find(l=>l.type===11)||lines[0];
 let horizon=bank?.y??top;
 if(!Number.isFinite(horizon)||horizon<40||horizon>water.y){
  if(!manual&&!all.some(l=>l.type===2&&l.layout===6))return null;
  horizon=60
 }
 if(top>40&&top<water.y&&Math.abs(top-horizon)<6)horizon=Math.max(horizon,top+1.5);
 // The root edge of the transparent ridge is at row 752 of 887.
 const offset=(752-887/2)/1774*aspect*ridge.size*(ridge.zoom??100)/100*(ridge.fit===2?1:.65);
 const newY=horizon+1.3-offset;
 if(newY<0||newY>100||Math.abs(newY-ridge.y)<.75)return null;
 if(!manual&&(ridge.y>horizon||Math.abs(newY-ridge.y)>24))return null;
 ridge.y=Math.round(newY*100)/100;
 delete ridge.lastMove;
 return result
}
function alpineSunrise(aspect){
 const x=60,y=28,base=60;
 const sun=layer(7,{name:'Spectrum sun',x,y,zoom:100,hue:38,children:[
  layer(10,{x,y,pool:2,zoom:31,fillMode:2,angle:225,stops:['#ff9834','#ffe75b','#ffd68f'],blur:9,glow:60,opacity:65}),
  layer(2,{x,y,zoom:65,size:126,layout:6,shape:3,map0:0,gradient:true,colors:['#ff9119','#ff4623','#ffa328','#fff34e','#ff9119'],opacity:100,glow:46,smoothing:30})
 ]});
 const lake=copy(livingLake);
 const ridge=lake.find(l=>l.type===6);
 ridge.size=124;ridge.y=base+1.2-(752-887/2)/1774*aspect*ridge.size;
 const terrain=lake.find(l=>l.type===10);
 Object.assign(terrain,{y:81,poolHeight:64,stops:['#11363e','#060c22']});
 for(const l of lake){
  if(l.type===0)Object.assign(l,{y:11,hue:164,opacity:46,size:134});
  if(l.type===12)Object.assign(l,{y:13,spread:14,opacity:23,size:70});
  if(l.type===13)l.y=21;
  if(l.type===11)Object.assign(l,{y:base,size:52,density:68,bushHeight:50});
  if(l.type===9&&l.placement===0&&l.y<80)l.y=base;
  if(l.type===8||l.type===14||l.type===9&&l.placement===2)Object.assign(l,{y:80,poolHeight:46});
 }
 lake.splice(lake.indexOf(ridge),0,sun);
 return lake
}
function fitCurrentLake(auto){
 const aspect=Math.min(canvas.width,canvas.height)/Math.max(canvas.width,canvas.height);
 const adjusted=portraitLake(mix,aspect,!auto);
 if(!adjusted)return false;
 const name='Before portrait fit';
 let n=1;
 while(saved.some(p=>p.name===(n===1?name:name+' '+n)))n++;
 const before=copy({mix,hidden,name:n===1?name:name+' '+n});
 const next=[before,...saved];
 try{
  localStorage.setItem('resonance1',JSON.stringify({mix:adjusted,hidden,saved:next,portraitFit:true}))
 }catch{return false}
 saved=next;loadMix(adjusted,hidden);return true
}
const portraitAspect=Math.min(canvas.width,canvas.height)/Math.max(canvas.width,canvas.height);
presets.unshift(['Alpine sunrise',alpineSunrise(portraitAspect)]);
for(const preset of presets){
 if(['Living lake','Shore at dusk','Forest lake'].includes(preset[0])){
  preset[1]=portraitLake(preset[1],portraitAspect)||preset[1]
 }
}
if(!portraitFit){
 portraitFit=true;
 if(!fitCurrentLake(true))persist()
}
