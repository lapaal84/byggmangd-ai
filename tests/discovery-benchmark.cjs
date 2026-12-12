// Test the geometry handoff with the older engine deliberately disconnected.
const W=require('../src/walls.js'),D=require('../src/discovery.js'),M=require('../src/metrics.js')
const assert=require('node:assert/strict')
const lines=[],openings=[],labels=[]
for(let i=0;i<32;i++){
 const y=3800*i
 for(let j=0;j<4;j++){
  const x=1500*j
  for(const z of [-110,110])lines.push([[x,y+z],[x+600,y+z]])
  if(!j)labels.push({code:'YV8',p:[x+300,y]})
  if(j===3)continue
  for(const X of [x+600,x+1500])lines.push([[X,y-110],[X,y+110]])
  openings.push({code:'DS5',p:[x+1050,y],width:900,height:2100,kind:'Dörr',exact:true})
 }
}
for(let i=0;i<6000;i++){
 const x=(i%60)*175,y=Math.floor(i/60)*1250
 lines.push([[x,y],[x+65,y+95]])
}
const query=M.index(lines,800)
const ctx={openings,labels,seeds:[],chains:[],axes:[],arcs:[],query,rawQuery:query,verified:true,id:'M',defs:{YV8:{th:220}},height:2700}
const times=[]
for(let i=0;i<13;i++){
 const start=performance.now()
 const found=D.discover(ctx,lines,70,500)
 const walls=W.identify({...ctx,seeds:found.seeds,openings:openings.concat(found.aligned)})
 const catalog=D.reconcile(found,walls)
 if(i>=2)times.push(performance.now()-start)
 assert.equal(walls.length,32);assert.equal(catalog.filter(o=>o.exact).length,96)
 assert.ok(walls.every(w=>w.rawOnly&&w.state==='uncertain'))
}
console.log(lines.length,'segments, no reference, 32 walls, 96 openings, median of 11',Math.round(times.sort((a,b)=>a-b)[5]),'ms')
