const fleetLevels=[
 {name:'First service',count:1,bays:1},
 {name:'Shared stand',count:5,bays:2},
 {name:'Three-bay rotation',count:12,bays:3},
 {name:'Peak dispatch',count:20,bays:4},
 {name:'Campus rush',count:30,bays:5},
 {name:'Drop-area sweep',count:30,bays:6,drop:true},
 {name:'Bus-stop handoff',count:30,bays:6,drop:true},
 {name:'Capacity conflict',count:30,bays:7,drop:true},
 {name:'Tie-break corridor',count:30,bays:7,drop:true},
 {name:'Master dispatch',count:30,bays:8,drop:true}
];
let levelNo=0,navMode='follow',viewMode='2d',elapsedTrip=0,runEnd=0,runStart=0;
const chartRows=atlas.rows.map(([y,file])=>{const img=new Image();img.onload=()=>{if(typeof screenPoint!=='undefined')draw()};img.src='assets/'+file;return {y,img}});
function busId(index){return 'JIET-'+String(101+index)}
function selectedBus(){return +get('line').value}
function level(){return fleetLevels[levelNo]}
function geo(p){const n=2**atlas.z,lon=73+p[0]/1e5,lat=(26+p[1]/1e5)*Math.PI/180;return [((lon+180)/360*n-atlas.x0)*384,((1-Math.asinh(Math.tan(lat))/Math.PI)/2*n-atlas.y0)*384]}
const routeShapes=new WeakMap();
function shape(legs){if(routeShapes.has(legs))return routeShapes.get(legs);const paths=legs.map(l=>l.path.map(geo)),pts=paths.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const s={paths,minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)};routeShapes.set(legs,s);return s}
function mapView(){
 const canvas=get('map'),c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,r=lines[selectedBus()],evening=get('dir').selectedIndex,legs=r.directions[evening],s=shape(legs),bus=geo(screenPoint),tracking=navMode==='follow'&&scene;
 const scale=tracking?1.15:Math.min((w-130)/(s.maxX-s.minX||1),(h-88)/(s.maxY-s.minY||1));
 const center=tracking?bus:[(s.minX+s.maxX)/2,(s.minY+s.maxY)/2];
 const clamp=(p,min,max)=>Math.max(min,Math.min(max,p));
 const ox=clamp(w/2-center[0]*scale,Math.min(0,w-atlas.columns*384*scale),Math.max(0,w-atlas.columns*384*scale));
 const oy=clamp(h/2-center[1]*scale,Math.min(0,h-atlas.rows.length*384*scale),Math.max(0,h-atlas.rows.length*384*scale));
 const xy=([x,y])=>[ox+x*scale,oy+y*scale];c.fillStyle='#e5e8dd';c.fillRect(0,0,w,h);
 for(const {y,img} of chartRows){const top=oy+(y-atlas.y0)*384*scale;if(img.complete&&img.naturalWidth&&top<h&&top+384*scale>0)c.drawImage(img,ox,top,img.width*scale,384*scale)}
 c.lineJoin=c.lineCap='round';c.beginPath();for(const path of s.paths)path.forEach((p,i)=>{let [x,y]=xy(p);if(i)c.lineTo(x,y);else c.moveTo(x,y)});for(const [color,width] of [['#fff',8],['#176961',4]]){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 const names=evening?[campus,...r.stops.slice().reverse()]:[...r.stops,campus];const pins=[s.paths[0][0],...s.paths.map(l=>l.at(-1))];pins.forEach((p,i)=>{let [x,y]=xy(p);if(x<0||x>w||y<0||y>h)return;c.fillStyle='#fff';c.strokeStyle='#244b42';c.lineWidth=2;c.beginPath();c.arc(x,y,6,0,7);c.fill();c.stroke();if(tracking||names[i]===campus){c.font='bold 14px Segoe UI';let tw=c.measureText(names[i]).width,tx=clamp(x+10,3,w-tw-7),ty=clamp(y+18,21,h-6);c.fillStyle='#fffdf5';c.fillRect(tx-2,ty-15,tw+6,19);c.fillStyle='#20443c';c.fillText(names[i],tx,ty)}});const [x,y]=xy(bus);c.fillStyle='#efbc50';c.strokeStyle='#263c39';c.lineWidth=2;c.fillRect(x-10,y-7,21,13);c.strokeRect(x-10,y-7,21,13);c.fillStyle='#234d51';c.fillRect(x-7,y-5,13,4);c.fillStyle='#193e38';c.fillRect(x-39,y-30,78,19);c.font='bold 13px Consolas';c.fillStyle='white';c.fillText(busId(selectedBus()),x-33,y-16);
 c.fillStyle='#193e38';c.fillRect(10,10,104,24);c.fillStyle='white';c.font='bold 13px Consolas';c.fillText(tracking?'FOLLOW BUS':'ROUTE VIEW',18,27);c.fillStyle='#24443d';c.fillText('N ↑',w-36,29)
 if(viewMode==='3d'){
  c.save();c.globalAlpha=.92;c.fillStyle='rgba(9,43,50,.88)';c.fillRect(0,h-72,w,72);c.fillStyle='#d8f47c';c.font='700 14px Segoe UI';c.fillText('3D ROAD VIEW · perspective mode',18,h-45);c.fillStyle='#fff';c.font='13px Segoe UI';c.fillText('Depth bands show approach, stop zone and campus bay',18,h-24);
  c.strokeStyle='rgba(216,244,124,.45)';c.lineWidth=2;for(let i=0;i<5;i++){const y=h-80-i*46;c.beginPath();c.moveTo(0,y);c.lineTo(w,y-18);c.stroke()}c.restore();
 }
}
function terminalSlot(rank,count,bays){const waves=Math.ceil(count/bays),bay=rank%bays;return {waves,start:(Math.floor(rank/bays)+.03+.025*bay)/waves}}
function fleetState(t,playerAtCampus){
 const {count,bays}=level(),player=selectedBus(),fleet=[{id:busId(player),bay:0,state:playerAtCampus?'At bay':'On route',p:1,player:true}];
 const waves=Math.ceil((count-1)/bays);
 for(let i=0;i<count-1;i++){const bay=i%bays,start=terminalSlot(i,count-1,bays).start,u=(t-start)*waves;let state='Inbound',p=0;if(u>=.80){state='Departed';p=1}else if(u>=.56){state='Leaving';p=(u-.56)/.24}else if(u>=.26){state='At bay';p=1}else if(u>=0){state='Arriving';p=u/.26}fleet.push({id:busId((player+i+1)%30),bay:bay+1,state,p,player:false})}
 return fleet
}
function drawBus(c,x,y,id,selected=false){c.fillStyle=selected?'#e9ad39':'#ebcf7a';c.fillRect(x,y,89,30);c.strokeStyle='#3b4c44';c.lineWidth=1;c.strokeRect(x,y,89,30);c.fillStyle='#30545a';for(let k=0;k<6;k++)c.fillRect(x+4+k*13,y+3,10,7);c.fillStyle='#293c34';c.font='bold 11px Consolas';c.fillText(id,x+4,y+20);c.font='bold 5.8px Arial';c.fillText('JIET GROUP OF INSTITUTIONS',x+3,y+27);for(const dx of [16,71]){c.beginPath();c.arc(x+dx,y+30,4,0,7);c.fill()}}
function campusView(){
 const cv=get('terminal'),c=cv.getContext('2d'),w=cv.width,h=cv.height;
 const currentAtCampus=!scene||scene.place===campus&&scene.type!=='Driving';
 const fleet=fleetState(elapsedTrip,currentAtCampus),moving=fleet.filter(b=>['Arriving','Leaving'].includes(b.state)).length,parked=fleet.filter(b=>b.state==='At bay').length,departed=fleet.filter(b=>b.state==='Departed').length;
 c.fillStyle='#d4e0ca';c.fillRect(0,0,w,h);c.fillStyle='#49655a';c.fillRect(20,12,w-40,34);c.fillStyle='#fffbe7';c.font='bold 17px Segoe UI';c.fillText('JIET GROUP OF INSTITUTIONS   /   MOGRA BUS STAND',36,35);
 c.fillStyle='#828d83';c.fillRect(0,81,w,135);c.fillStyle='#e9dfa9';c.fillRect(0,127,w,3);c.fillStyle='#c9c3a6';c.fillRect(0,202,w,18);c.fillStyle='#365448';c.font='bold 12px Consolas';c.fillText('ENTRY',8,75);c.fillText('EXIT',w-43,75);
 const pos=bay=>50+bay*125;for(let bay=0;bay<=level().bays;bay++){let x=pos(bay);c.fillStyle='#adb5a4';c.fillRect(x,152,101,44);c.strokeStyle='#f7efd6';c.lineWidth=2;c.strokeRect(x,152,101,44);c.fillStyle='#203e39';c.fillText(bay===0?'SERVICE BAY':'BAY '+bay,x+7,218);c.fillStyle='#658a75';c.fillRect(x,56,99,8);c.fillRect(x+5,64,3,16);c.fillRect(x+89,64,3,16)}
 for(const b of fleet){const target=pos(b.bay)+6;if(b.state==='At bay'){drawBus(c,target,158,b.id,b.player)}else if(b.state==='Arriving'||b.state==='Leaving'){const entering=b.state==='Arriving',p=b.p;let x=entering?-94+(target+94)*Math.min(1,p/.73):target+(w-target)*Math.max(0,(p-.27)/.73);let y=entering?88+70*Math.max(0,(p-.73)/.27):158-70*Math.min(1,p/.27);drawBus(c,x,y,b.id)}}
 const counter=level().count+' assigned · '+parked+' at stand · '+moving+' manoeuvring · '+departed+' completed peer departures';if(get('fleetCount').textContent!==counter)get('fleetCount').textContent=counter;
 const items=fleet.map(b=>b.id+' '+b.state).join(' | ');if(get('fleetText').textContent!==items)get('fleetText').textContent=items
}
const distanceCache=new WeakMap();
function updateNavigation(){let message=campus+" · Ready at the campus stand";if(scene){message=scene.type+" · "+scene.place;if(scene.path){if(!distanceCache.has(scene.path)){let metres=0;for(let i=1;i<scene.path.length;i++){const a=scene.path[i-1],b=scene.path[i];metres+=Math.hypot((a[0]-b[0])*.998,(a[1]-b[1])*1.112)}distanceCache.set(scene.path,metres)}const metres=distanceCache.get(scene.path)*Math.max(0,1-progress/span(scene));message=scene.place+" · "+(metres<1000?Math.round(metres/10)*10+" m":(metres/1000).toFixed(1)+" km")+" remaining · ETA "+fmt(scene.end)}}if(get("navInstruction").textContent!==message)get("navInstruction").textContent=message}
function driveContext(){updateNavigation();if(!sim||!scene)return;elapsedTrip=Math.max(0,Math.min(1,(scene.start+(scene.end-scene.start)*Math.min(1,progress/span(scene))-runStart)/(runEnd-runStart||1)))}
function levelSelect(n){inspectedBus=null;levelNo=n;get('fleetLevel').selectedIndex=n;get('levelLabel').textContent='Level '+(n+1)+' / 10 · '+level().name+(level().drop?' · DROP LOGIC':'');get('levelNext').hidden=true;get('selectedId').textContent=busId(selectedBus());draw()}
function prepareFleet(){runStart=sim[0].start;runEnd=sim.at(-1).end;elapsedTrip=0;get('fleetLevel').disabled=true;get('levelNext').hidden=true}
function finishFleet(){elapsedTrip=1;draw();get('fleetLevel').disabled=false;get('levelNext').hidden=levelNo===9}
function initFleet(){fleetLevels.forEach((l,i)=>get('fleetLevel').add(new Option((i+1)+' · '+l.name+' · '+l.count+' '+(l.count===1?'bus':'buses'),i)));get('fleetLevel').onchange=()=>levelSelect(+get('fleetLevel').value);get('levelNext').onclick=()=>{planner();levelSelect(Math.min(9,levelNo+1))};get('viewSwitch').onclick=()=>{navMode=navMode==='follow'?'route':'follow';get('viewSwitch').textContent=navMode==='follow'?'View entire route':'Follow numbered bus';draw()};const vm=get('viewMode');if(vm)vm.onclick=()=>{viewMode=viewMode==='2d'?'3d':'2d';vm.textContent=viewMode==='2d'?'3D view':'2D view';draw()};levelSelect(0)}

