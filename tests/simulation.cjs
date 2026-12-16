const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8'),routes=JSON.parse(html.match(/application\/json">(.*?)<\/script>/s)[1]);
const src=html.match(/<script>(.*?)<\/script>/s)[1].split('function draw()')[0];
const ctx={document:{querySelector:()=>({textContent:JSON.stringify(routes)})},localStorage:{getItem:()=>null}};
vm.createContext(ctx);vm.runInContext(src,ctx);let count=0;
for(let route=0;route<routes.length;route++)for(let d of [false,true])for(let home=0;home<routes[route].stops.length;home++)for(let scenario=0;scenario<4;scenario++){
const events=ctx.makePlan(route,d,home,scenario),riders=events.filter(s=>s.student).map(e=>e.student);assert.equal(events.at(-1).place,'JIET Universe, Mogra');assert.equal(events.at(-1).before,0);assert.equal(events.at(-1).type,'Parked');assert.equal(events.filter(e=>e.change>0).reduce((s,e)=>s+e.change,0),-events.filter(e=>e.change<0).reduce((s,e)=>s+e.change,0)||0);
assert.ok(riders.join(',')==='boarded,alighted'||riders.join(',').includes('could not board'));if(scenario===2)assert.ok(events.some(e=>e.miss));if(scenario===1)assert.ok(events.some(e=>e.type==='Empty stop'));for(const [i,e] of events.entries()){assert.ok(e.before+e.change>=0&&e.before+e.change<=16);assert.ok(e.start<=e.end);if(i)assert.equal(e.start,events[i-1].end);if(e.path)assert.ok(e.path.length>=2)}count++}console.log(count,'journey scenarios passed')

const fleetSource=fs.readFileSync(require('path').join(__dirname,'../fleet.js'),'utf8');
const sandbox={atlas:{rows:[]},get:()=>({value:'0'})};
vm.createContext(sandbox);vm.runInContext(fleetSource,sandbox);
for(let l=0;l<5;l++){
 vm.runInContext('levelNo='+l,sandbox);
 const sizes=[1,5,12,20,30], seenAtBay=new Set(), departed=new Set();
 for(let frame=0;frame<=1000;frame++){
  const fleet=sandbox.fleetState(frame/1000,true);
  assert.equal(new Set(fleet.map(b=>b.id)).size,sizes[l]);
  const parked=fleet.filter(b=>b.state==='At bay');
  assert.equal(new Set(parked.map(b=>b.bay)).size,parked.length);
  parked.forEach(b=>seenAtBay.add(b.id));
  fleet.filter(b=>b.state==='Departed').forEach(b=>departed.add(b.id));
 }
 assert.equal(seenAtBay.size,sizes[l]);assert.equal(departed.size,sizes[l]-1);
}
console.log('All five fleet sizes, bay assignments and departures passed')
const citySource=fs.readFileSync(require('path').join(__dirname,'../city-fleet.js'),'utf8');
Object.assign(sandbox,{lines:routes,campus:'JIET Universe, Mogra',campusPin:routes[0].directions[0].at(-1).path.at(-1)});
vm.runInContext(citySource,sandbox);
let transfers=0;
for(let rank=0;rank<29;rank++){
 const plan=sandbox.peerSchedule(rank,rank+1);
 for(const e of plan.events){
  const state=sandbox.peerSnapshot(plan,(e.start+e.end)/2);
  assert.ok(state.position.every(Number.isFinite));
  assert.ok(state.load>=0&&state.load<=16);
  if(e.path||e.action==='Entering stand')assert.equal(state.eta,e.end);
  if(e.change){assert.equal(state.change,e.change);assert.ok(state.activeExchange);transfers++}
 }
 assert.equal(plan.events.at(-1).before+plan.events.at(-1).change,0);
}
console.log(transfers,'city fleet passenger exchanges passed');
