/* Level 5 city operations. All times use the learner's simulated service clock. */
const cityColours=['#226b55','#2c6195','#854e7e','#9b5527'];
let inspectedBus=null,cityLastPaint=-Infinity,cityFrame=null,cityBase=null,cityPlans=null,cityPlanKey='';
const cityTracks=new WeakMap();
function measuredTrack(path){
 if(cityTracks.has(path))return cityTracks.get(path);
 const lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+Math.hypot(path[i][0]-path[i-1][0],(path[i][1]-path[i-1][1])*1.11));
 const track={lengths,total:lengths.at(-1)};cityTracks.set(path,track);return track
}
function onRoad(path,fraction){
 const {lengths,total}=measuredTrack(path);if(!total)return path[0];const d=Math.min(1,Math.max(0,fraction))*total;
 let lo=1,hi=lengths.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(lengths[mid]<d)lo=mid+1;else hi=mid}
 const a=path[lo-1],b=path[lo],f=(d-lengths[lo-1])/(lengths[lo]-lengths[lo-1]||1);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
}
function peerSchedule(rank,id){
 const route=id%lines.length,r=lines[route],stops=r.stops,events=[];
 const timing=terminalSlot(rank,29,5),gate=timing.start,bay=gate+.26/timing.waves,leave=gate+.56/timing.waves,exit=gate+.80/timing.waves;
 const riders=stops.map((_,j)=>2+(id+j)%2),full=riders.reduce((a,b)=>a+b,0);let load=0;
 function add(start,end,at,action,change,path,position,direction){events.push({start,end,at,action,change,before:load,path,position,direction});load+=change}
 function run(out,begin,end){
  const legs=r.directions[Number(out)],weights=legs.reduce((n,l)=>n+l.min,0)+stops.length;
  const unit=(end-begin)/weights;let t=begin;
  legs.forEach((leg,j)=>{const i=out?stops.length-1-j:j;
   if(!out){add(t,t+unit,stops[i],'Boarding',riders[i],null,leg.path[0],out);t+=unit}
   const at=out?stops[i]:(stops[j+1]||campus);add(t,t+leg.min*unit,at,'Driving',0,leg.path,null,out);t+=leg.min*unit;
   if(out){add(t,t+unit,at,'Alighting',-riders[i],null,leg.path.at(-1),out);t+=unit}
  })
 }
 run(false,-.05-((rank*11)%29)/48,gate);
 add(gate,bay,campus,'Entering stand',0,null,campusPin,false);
 add(bay,(bay+leave)/2,campus,'Alighting',-full,null,campusPin,false);
 add((bay+leave)/2,leave,campus,'Boarding',full,null,campusPin,true);
 add(leave,exit,campus,'Leaving stand',0,null,campusPin,true);
 run(true,exit,1.02+((rank*7)%29)/53);
 return {id,route,events}
}
function peerSnapshot(plan,t){
 const es=plan.events,idx=es.findIndex(e=>t<e.end-1e-10),i=idx<0?es.length-1:idx,e=es[i],p=Math.min(1,Math.max(0,(t-e.start)/(e.end-e.start)));
 const next=e.path||e.action==='Entering stand'?e:es.slice(i+1).find(x=>x.path);
 const exchange=e.change?e:es.slice(i+1).find(x=>x.change);
 return {id:plan.id,route:plan.route,position:e.path?onRoad(e.path,p):e.position,direction:e.direction?'From campus':'To campus',at:e.at,status:e.action,next:next?.at||'End of service',eta:next?next.end:null,load:e.before+Math.trunc(e.change*p),change:exchange?.change||0,exchangeAt:exchange?.at||'',activeExchange:!!e.change,fraction:p,processed:Math.trunc(Math.abs(e.change)*p)}
}
function learnerSnapshot(plan,start,end){
 const e=scene||plan[0],i=scene?Math.min(segment,plan.length-1):0,p=scene?Math.min(1,progress/span(e)):0;
 const next=e.path?e:plan.slice(i+1).find(x=>x.path),transfer=e.change?e:plan.slice(i+1).find(x=>x.change);
 function dest(ev){if(!ev)return 'End of service';if(ev.place==='Returning to campus'&&ev.path){const legs=lines[selectedBus()].directions[0],j=legs.findIndex(l=>l.path===ev.path);return lines[selectedBus()].stops[j+1]||campus}return ev.place.replace('Positioning · ','')}
 return {id:selectedBus(),route:selectedBus(),position:screenPoint,direction:get('dir').selectedIndex?'Evening service':'Morning service',status:scene?e.type:'Ready',at:dest(e),next:dest(next),eta:next?(next.end-start)/(end-start):null,load:e.before+Math.trunc(e.change*p),change:transfer?.change||0,exchangeAt:transfer?.place||'',activeExchange:!!e.change,processed:Math.trunc(Math.abs(e.change)*p)}
}
let cityLearnerPlan=null;
function cityData(){
 const key=[selectedBus(),get('dir').selectedIndex,get('home').value,get('scenario').selectedIndex].join('/');
 if(key!==cityPlanKey||!cityPlans){cityPlanKey=key;cityPlans=Array.from({length:29},(_,i)=>peerSchedule(i,(selectedBus()+i+1)%30));cityLearnerPlan=makePlan(selectedBus(),!!get('dir').selectedIndex,+get('home').value,get('scenario').selectedIndex)}
 if(sim)cityLearnerPlan=sim;
 const start=cityLearnerPlan[0].start,end=cityLearnerPlan.at(-1).end;
 return {start,end,buses:[learnerSnapshot(cityLearnerPlan,start,end),...cityPlans.map(p=>peerSnapshot(p,elapsedTrip))]}
}
function cityBackground(w,h,selectedRoute){
 const loaded=chartRows.filter(r=>r.img.complete&&r.img.naturalWidth).length,key=[w,h,selectedRoute,loaded].join('/');
 if(cityBase?.key===key)return cityBase;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d'),ss=lines.map(r=>shape(r.directions[0]));
 const minX=Math.min(...ss.map(s=>s.minX)),maxX=Math.max(...ss.map(s=>s.maxX)),minY=Math.min(...ss.map(s=>s.minY)),maxY=Math.max(...ss.map(s=>s.maxY));
 const k=Math.min((w-78)/(maxX-minX),(h-75)/(maxY-minY)),x0=(w-k*(minX+maxX))/2,y0=(h-k*(minY+maxY))/2;
 const xy=p=>[x0+p[0]*k,y0+p[1]*k];c.fillStyle='#e5e8dd';c.fillRect(0,0,w,h);
 for(const row of chartRows)if(row.img.complete&&row.img.naturalWidth)c.drawImage(row.img,x0,y0+(row.y-atlas.y0)*384*k,row.img.width*k,384*k);
 for(const j of [...lines.keys()].sort((a,b)=>Number(a===selectedRoute)-Number(b===selectedRoute))){c.strokeStyle=cityColours[j];c.lineWidth=j===selectedRoute?3:1.5;c.globalAlpha=j===selectedRoute?.95:.63;c.lineJoin='round';for(const dir of lines[j].directions){for(const path of shape(dir).paths){c.beginPath();path.forEach((p,i)=>{const [x,y]=xy(p);if(i)c.lineTo(x,y);else c.moveTo(x,y)});c.stroke()}}}
 c.globalAlpha=1;cityBase={key,cv,xy};return cityBase
}
function cityPick(id){inspectedBus=id;cityLastPaint=-Infinity;paintCity(true)}
function cityText(id,text){const el=get(id);if(el.textContent!==text)el.textContent=text}
function paintCity(force=false){
 const box=get('cityFleet');if(!box)return;box.hidden=levelNo!==4;if(box.hidden)return;
 const cv=get('cityMap'),w=Math.round(cv.getBoundingClientRect().width);if(!w)return;
 const now=performance.now();if(!force&&now-cityLastPaint<75&&sim&&!paused)return;cityLastPaint=now;
 const h=w<530?420:395,dpr=Math.min(2,window.devicePixelRatio||1);if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cv.style.height=h+'px'}
 const data=cityData();const selected=inspectedBus??selectedBus(),bus=data.buses.find(b=>b.id===selected);const base=cityBackground(w,h,bus.route),c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.drawImage(base.cv,0,0);
 const cols=Math.max(5,Math.floor(w/39)),rows=Math.floor(h/25),cw=w/cols,ch=h/rows;const slots=Array.from({length:cols*rows},(_,i)=>({x:(i%cols+.5)*cw,y:(Math.floor(i/cols)+.5)*ch}));
 const marks=[];for(const b of data.buses){const [x,y]=base.xy(geo(b.position));let best=0,d=Infinity;slots.forEach((s,j)=>{const v=(x-s.x)**2+(y-s.y)**2;if(v<d){best=j;d=v}});const label=slots.splice(best,1)[0];marks.push({id:b.id,x,y,lx:label.x,ly:label.y,route:b.route})}
 for(const m of marks){c.strokeStyle=cityColours[m.route];c.lineWidth=1;c.beginPath();c.moveTo(m.x,m.y);c.lineTo(m.lx,m.ly);c.stroke();c.fillStyle=cityColours[m.route];c.beginPath();c.arc(m.x,m.y,3.3,0,7);c.fill()}
 for(const m of marks){const active=m.id===selected;c.fillStyle=active?'#f6bc4d':cityColours[m.route];c.strokeStyle=active?'#273c33':'#fff';c.lineWidth=active?2:1;c.beginPath();c.roundRect(m.lx-16,m.ly-10,32,20,5);c.fill();c.stroke();c.fillStyle=active?'#162b24':'white';c.font='bold 13px Consolas';c.textAlign='center';c.fillText(String(101+m.id),m.lx,m.ly+4)}
 cityFrame=marks;
 cityText('inspectId',busId(bus.id)+(bus.id===selectedBus()?' · Your bus':''));cityText('inspectRoute',lines[bus.route].title+' · '+bus.direction);
 cityText('inspectStatus',bus.status+' · '+bus.at);cityText('inspectNext',bus.next);cityText('inspectEta',bus.eta===null?'—':fmt(data.start+(data.end-data.start)*bus.eta));cityText('inspectLoad',bus.load+' / 16');
 const activity=bus.change?(bus.activeExchange?(bus.change>0?'Boarding':'Alighting')+' · '+bus.processed+' of '+Math.abs(bus.change):Math.abs(bus.change)+' will '+(bus.change>0?'board':'get off'))+' at '+bus.exchangeAt:'No further passenger exchange';
 cityText('inspectActivity',activity);drawPassengerView(bus);get('cityBusChoice').value=String(bus.id)
}
function initCity(){
 const choice=get('cityBusChoice');for(let i=0;i<30;i++)choice.add(new Option(busId(i),i));choice.onchange=()=>cityPick(Number(choice.value));
 const map=get('cityMap');let touch=null;
 function target(e){const rect=map.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;let best=null,dist=23;for(const m of cityFrame||[]){const d=Math.hypot(x-m.lx,y-m.ly);if(d<dist){best=m.id;dist=d}}return best}
 map.onpointerdown=e=>{touch={id:target(e),x:e.clientX,y:e.clientY,pointer:e.pointerId}};
 map.onpointercancel=()=>{touch=null};
 map.onpointerup=e=>{if(touch&&touch.pointer===e.pointerId&&touch.id!==null&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<12)cityPick(touch.id);touch=null};
 new ResizeObserver(()=>paintCity(true)).observe(get('cityMap'))
}

function drawPassengerView(bus){
 const cv=get('inspectScene'),c=cv.getContext('2d');c.fillStyle='#e6ecdf';c.fillRect(0,0,480,70);c.fillStyle='#929b8d';c.fillRect(0,53,480,17);
 c.save();c.translate(32,5);c.scale(1.4,1.4);drawBus(c,0,0,busId(bus.id),true);c.restore();
 if(!bus.activeExchange)return;
 const n=Math.abs(bus.change);for(let i=0;i<n;i++){let f=Math.min(1,Math.max(0,bus.fraction*n-i));if(bus.change<0)f=1-f;if(f>=1)continue;const x=180+i*17+(147-180-i*17)*f;
 c.fillStyle='#a66f51';c.beginPath();c.arc(x,32,3.5,0,7);c.fill();c.fillStyle=['#36676e','#744f78','#7b6642'][i%3];c.fillRect(x-3,36,6,10);c.fillStyle='#31443c';c.fillRect(x-3,45,2,7);c.fillRect(x+1,45,2,7)}
}
