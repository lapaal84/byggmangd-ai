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
const label=(s,x,y)=>({s,p:[x,y],u:[1,0]})
const sheet=(w,h)=>({scale:1,width:w*72/25.4,height:h*72/25.4})
const stamp=[label('A1',30,20),label('1:50',70,20),label('A3',30,40),label('1:100',70,40)]
test('Välj skala efter format och rotation, behåll konflikt vid okänd storlek',()=>{
 for(const [w,h,scale] of [[841,594,50],[594,841,50],[297,420,100]]){
  const [v]=M.analyze([],[],stamp,sheet(w,h)).views
  assert.equal(v.scale,scale)
  assert.equal(v.verified,false)
  assert.equal(v.alternatives.length,1)
 }
 assert.ok(M.analyze([],[],stamp,sheet(310,330)).views[0].conflict)
 assert.ok(M.analyze([],[],[label('A1 1:50',30,20),label('A3 1:75',30,40)],sheet(841,594)).views[0].conflict)
})
function dimensionSet(scales){
 const lines=[],text=[tag(50,50)]
 for(const [i,n] of scales.entries()){
  const x=30*i+5,y=50*i+70
  lines.push([[x,y],[x+100,y]],[[x,y-8],[x,y+8]],[[x+100,y-8],[x+100,y+8]])
  text.push(label(String(Math.round(n*100*25.4/72)),x+50,y-4))
 }
 return {lines,text}
}
test('Flera oberoende stöd för annan skala ger global spärr trots majoritet',()=>{
 const {lines,text}=dimensionSet([50,50,50,50,75,75,75])
 const w=M.analyze(lines,[],text,viewport).views[0]
 assert.ok(w.conflict&&!w.verified)
 assert.equal(M.measure(w,[[20,40],[50,40]],.01),null)
})
test('Upprepade texter ger bara en röst',()=>{
 const {lines,text}=dimensionSet([50])
 const w=M.analyze(lines,[],text.concat(Array(6).fill(text[1])),viewport).views[0]
 assert.equal(w.support.total,1)
 assert.equal(w.verified,false)
})
test('Två möjliga måttlinjer ger osäker koppling även när skalan stämmer',()=>{
 const {lines,text}=dimensionSet([50,50,50,50])
 lines.push([[15,62],[95,62]],[[15,58],[15,66]],[[95,58],[95,66]])
 const w=M.analyze(lines,[],text,viewport).views[0]
 assert.ok(w.verified)
 assert.equal(w.dims[0].status,'uncertain')
 assert.equal(M.measure(w,lines[0],w.mm/1000).exact,false)
})
test('Felaktig skalstock ger konflikt, felaktiga mellanmarkeringar verifierar inte skalan',()=>{
 const lines=[[[10,100],[110,100]],...[10,60,110].map(x=>[[x,96],[x,104]])]
 const analyze=n=>M.analyze(lines,[],[tag(10,50),label('0',10,90),label(String(n),60,90),label('6 m',110,90)],viewport).views[0]
 assert.ok(analyze(3).conflict)
 assert.equal(analyze(2).bars.length,0)
 assert.equal(analyze(2).verified,false)
})
