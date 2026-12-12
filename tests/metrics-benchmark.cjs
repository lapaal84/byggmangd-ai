// Run with node. Optional first argument is an older metrics.js path.
const M=require(process.argv[2]?require('node:path').resolve(process.argv[2]):'../src/metrics.js')
const assert=require('node:assert/strict')
const lines=[],text=[{s:'1:50',p:[20,20],u:[1,0]}]
for(let i=0;i<60;i++){
 const y=30*i+40
 for(let j=0;j<12;j++){
  const x=100*j+20
  lines.push([[x,y],[x+99,y]],[[x,y-8],[x,y+8]],[[x+99,y-8],[x+99,y+8]])
  text.push({s:'1746',p:[x+49.5,y-5],u:[1,0]})
 }
}
for(let i=0;i<10000;i++){
 const x=i%100*12,y=18*Math.floor(i/100)
 lines.push([[x,y],[x+1,y+1]])
}
const times=[]
for(let i=0;i<13;i++){
 const t=performance.now()
 const [view]=M.analyze(lines,[],text,{width:1300,height:1900,scale:1}).views
 if(i>=2)times.push(performance.now()-t)
 assert.equal(view.dims.length,720)
 assert.equal(view.conflict,false)
 if(view.wallSupport)assert.equal(view.wallSupport.length,0)
}
console.log('720 dimensions, 12160 segments, median of 11 runs',Math.round(times.sort((a,b)=>a-b)[5]),'ms')
