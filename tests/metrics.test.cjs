const test=require('node:test')
const assert=require('node:assert/strict')
const M=require('../src/metrics.js')
const viewport={scale:1,width:800,height:500}
const tag=(x,scale)=>({s:'SKALA 1:'+scale,p:[x,50],u:[1,0]})
test('Två vyer utan ram med fri spalt',()=>{
 const lines=[[[10,100],[330,100]],[[450,100],[740,100]]]
 const {views}=M.analyze(lines,[],[tag(120,50),tag(550,100)],viewport)
 assert.deepEqual(views.map(v=>v.scale),[50,100])
 assert.ok(views.every(v=>!v.verified))
 assert.equal(M.measure(views[0],[[30,150],[610,150]],.01),null)
 const est=M.measure(views[0],[[20,150],[120,150]],.01)
 assert.equal(est.exact,false)
 assert.match(est.source,/okänd/)
})
test('Överlappande skaltexter på samma plats ger ingen mängd',()=>{
 const w=M.analyze([],[],[tag(20,50),tag(20,100)],viewport).views[0]
 assert.ok(w.conflict)
 assert.equal(M.measure(w,[[20,90],[80,90]],1),null)
})
test('Indexet har samma träffar som full sökning, även för långa diagonaler',()=>{
 const lines=Array.from({length:10000},(_,i)=>[[i%100*10-500,10*Math.floor(i/100)],[i%100*10-492,10*Math.floor(i/100)+3]])
 lines.push([[-5000,-5000],[5000,5000]])
 const query=M.index(lines,12)
 for(const [x,y,a,b] of [[-50,40,50,80],[-1,-1,0,0],[-1000,-1000,1000,1000]]){
  assert.deepEqual(new Set(query([x,y,a,b])),new Set(lines.filter(([[l,t],[r,h]])=>l<=a&&t<=b&&r>=x&&h>=y)))
 }
})
test('Kollinearitet, felaktig skala och ogrundade axlar stoppar inpassning',()=>{
 const grid=(pts,mm=1)=>({verified:true,mm,anchors:new Map(pts.entries())})
 const row=grid([[0,0],[1000,0],[2000,0]])
 assert.equal(M.register(row,row),null)
 const pts=[[0,0],[2000,0],[0,2000]]
 assert.equal(M.register(grid(pts),grid(pts,1.1)),null)
 assert.equal(M.register(grid(pts),{...grid(pts),verified:false}),null)
})
test('Sned rotation och förskjutning ger referensens millimeter',()=>{
 const a=[[0,0],[500,0],[0,500]]
 const view=pts=>({verified:true,mm:2,anchors:new Map(pts.entries())})
 const fit=M.register(view(a),view(a.map(([x,y])=>[.8*x-.6*y+300,.6*x+.8*y+100])))
 assert.deepEqual(fit.transform([50,100]).map(Math.round),[560,420])
})
