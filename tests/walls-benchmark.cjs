// Synthetic repeated units. No reference-project data or absolute timing threshold.
const W=require('../src/walls.js'),M=require('../src/metrics.js')
const assert=require('node:assert/strict')
const lines=[],seeds=[],openings=[]
for(let i=0;i<48;i++){
 const y=3200*Math.floor(i/6),x=7800*(i%6)
 for(let j=0;j<=3;j++){
  const X=x+1900*j
  for(const z of [y-100,y+100])lines.push([[X,z],[X+1000,z]])
  seeds.push({a:[X,y],b:[X+1000,y],type:'YV7',th:200,ref:seeds.length+1})
  if(j===3)continue
  for(const z of [X+1000,X+1900])lines.push([[z,y-100],[z,y+100]])
  openings.push({p:[X+1450,y],kind:'Dörr',width:900,height:2100,code:'D2',exact:true})
 }
}
for(let i=0;i<10000;i++){
 const x=(i%100)*450,y=Math.floor(i/100)*236
 lines.push([[x,y],[x+15,y+6]])
}
const ctx={seeds,openings,id:'bench',verified:true,height:2700,query:M.index(lines,800),
 axes:[],arcs:[],labels:[],chains:[],defs:{YV7:{th:200,material:['200 Betong']}}}
const times=[]
for(let i=0;i<13;i++){
 const start=performance.now(),walls=W.identify(ctx),end=performance.now()
 if(i>=2)times.push(end-start)
 assert.equal(walls.length,48)
 assert.ok(walls.every(w=>w.openings.length===3&&w.q.length===6.7&&Math.abs(w.q.net-12.42)<.00001))
}
console.log('192 segments, 48 walls with 144 openings, median of 11 runs',Math.round(times.sort((a,b)=>a-b)[5]),'ms')
