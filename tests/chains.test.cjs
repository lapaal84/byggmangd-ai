const test=require('node:test')
const assert=require('node:assert/strict')
const M=require('../src/metrics.js')
const viewport={scale:1,width:2400,height:1800}
const mm=72/25.4/50
function fixture({angle=0,shift=0,gap=0,stagger=0,extra=false,total=11660,weak=false,parts=[2500,4500,2500,2160],short=false,tag=true}={}){
 const lines=[],text=[],cos=Math.cos(angle),sin=Math.sin(angle)
 const pt=(x,y)=>[550+x*cos-y*sin,300+x*sin+y*cos]
 const line=(x,y,X,Y)=>lines.push([pt(x,y),pt(X,Y)])
 const label=(x,y,s)=>text.push({p:pt(x,y),s:String(s),u:[cos,sin]})
 if(tag)label(20,-60,'1:50')
 function tick(x,y){line(x,y-(weak?0:8),x,y+8)}
 let x=0
 parts.forEach((value,i)=>{
  if(i===1)x+=gap
  const X=x+value*mm,y=i===2?stagger:0
  line(x,y,X,y);tick(x,y);tick(X,y);label((x+X)/2,y-5,value)
  if(extra&&i===1){
   const mid=(x+X)/2
   line(mid-30,-6,mid+30,-6)
   tick(mid-30,-6);tick(mid+30,-6)
   tick(mid-15,y);tick(mid+15,y)
  }
  x=X
 })
 line(shift,27,x+shift,27);tick(shift,27);tick(x+shift,27);label(shift+x/2,22,total)
 if(short){
  for(const [i,v] of [95,170].entries()){
   const y=100+i*50
   line(0,y,v*mm,y);tick(0,y);tick(v*mm,y);label(v*mm/2,y-5,v)
  }
 }
 return M.analyze(lines,[],text,viewport).views[0]
}
for(const angle of [0,Math.PI/2,.61]){
 test('Komplett kedja med konkurrerande hjälplinjer vid '+angle,()=>{
  const w=fixture({angle,extra:true})
  assert.equal(w.wallSupport.length,1)
  assert.deepEqual(w.wallSupport[0].offsetsMm,[0,2500,7000,9500,11660])
  assert.ok(w.dims[1].alternate)
  assert.ok(w.dims.every(d=>d.status==='ok'))
  for(const d of w.dims)assert.equal(M.measure(w,[d.a,d.b],w.mm/1000).length,d.value/1000)
 })
}
test('Ingen kedja över lucka, sidoförskjutning eller parallell rad',()=>{
 for(const bad of [{gap:4},{shift:5},{stagger:10}]){
  const w=fixture(bad)
  assert.equal(w.chains.length,0)
  assert.equal(w.wallSupport.length,0)
 }
})
test('Geometriskt sammanhängande svaga hjälplinjer kan styrkas av delsumma',()=>{
 const w=fixture({weak:true})
 assert.equal(w.wallSupport.length,1)
 assert.equal(w.stats.ok,5)
})
test('Skaltext ensam styrker inga oberoende kortmått',()=>{
 const w=fixture({parts:[95],total:95})
 assert.ok(!w.verified)
 assert.equal(w.stats.ok,0)
})
test('Korta mått behöver extra stöd från kedjan',()=>{
 const w=fixture({parts:[95,170,2500],total:2765,short:true})
 assert.equal(w.stats.likely,2)
 assert.equal(w.stats.ok,4)
 assert.equal(w.wallSupport.length,1)
 for(const d of w.dims.filter(d=>d.status==='likely'))assert.equal(M.measure(w,[d.a,d.b],w.mm/1000).exact,false)
})
test('Felaktigt totalmått ger aldrig underlag för väggrekonstruktion',()=>{
 const w=fixture({total:11665})
 assert.ok(w.conflict)
 assert.equal(w.wallSupport.length,0)
 assert.equal(w.stats.conflict,5)
})
test('Varken grafik eller felaktiga kopplingar kan verifieras av skala ensam',()=>{
 const w=fixture({gap:3,weak:true})
 assert.equal(w.stats.ok,0)
 assert.equal(w.wallSupport.length,0)
})
test('Tusentalsmellanrum behålls när ingen delkedja finns',()=>{
 const width=11660*mm
 const lines=[[[10,100],[10+width,100]],[[10,90],[10,110]],[[10+width,90],[10+width,110]]]
 const text=[{s:'11 660',p:[10+width/2,95],width:25,u:[1,0]}]
 const w=M.analyze(lines,[],text,viewport).views[0]
 assert.deepEqual(w.dims.map(d=>d.value),[11660])
 assert.ok(!w.verified)
})
test('Två sammanfogade kortmått utan totalmått ger inget verifierat stöd',()=>{
 const lines=[[[10,100],[10+265*mm,100]],...[0,95,265].map(v=>[[10+v*mm,90],[10+v*mm,110]])]
 const text=[{s:'1:50',p:[10,20],u:[1,0]},{s:'95 170',p:[17,95],width:13,u:[1,0]}]
 const w=M.analyze(lines,[],text,viewport).views[0]
 assert.deepEqual(w.dims.map(d=>d.value),[95,170])
 assert.equal(w.stats.ok,0)
 assert.equal(w.wallSupport.length,0)
})
test('Ändpunkter valda enbart efter skalan ger ingen exakt längd',()=>{
 const lines=[],text=[{s:'1:50',p:[10,20],u:[1,0]}]
 function dim(x,y,width){
  lines.push([[x,y],[x+width,y]],[[x,y-8],[x,y+8]],[[x+width,y-8],[x+width,y+8]])
 }
 for(let i=0;i<4;i++){
  const x=10+i*20,y=90+100*i
  dim(x,y,100)
  text.push({s:'1764',p:[x+50,y-5],u:[1,0]})
 }
 dim(40,84,40)
 const w=M.analyze(lines,[],text,viewport).views[0],d=w.dims[0]
 assert.ok(w.verified&&d.alternate)
 assert.equal(d.status,'likely')
 assert.equal(M.measure(w,[d.a,d.b],w.mm/1000).exact,false)
})
