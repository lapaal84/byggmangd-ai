const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const W=require('../src/walls.js'),M=require('../src/metrics.js')
const scope=vm.createContext({})
for(const name of ['quantities','geometry'])vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),scope)
const html=fs.readFileSync('index.html','utf8')
vm.runInContext(html.slice(html.indexOf('function graphicWallRisks('),html.indexOf('\n}',html.indexOf('function graphicWallRisks('))+2),scope)
const def={th:200,material:['50 Gips','150 Isolering']}
function project(){
 const lines=[],seeds=[],openings=[],labels=[],arcs=[]
 const ctx={id:'s',height:2700,verified:true,chains:[],axes:[],lines,seeds,openings,labels,arcs,defs:{YV3:def,IV1:{th:200},IV2:{th:200}}}
 ctx.run=()=>W.identify({...ctx,query:M.index(lines,800)})
 ctx.add=(x,X,y=0,type='YV3',th=200)=>{
  for(const z of [y-th/2,y+th/2])lines.push([[x,z],[X,z]])
  seeds.push({a:[x,y],b:[X,y],th,type,ref:seeds.length+1})
 }
 ctx.jamb=x=>lines.push([[x,-100],[x,100]])
 ctx.open=(x,kind='Dörr',width=900)=>{
  ctx.jamb(x);ctx.jamb(x+width)
  openings.push({kind,width,height:kind==='Dörr'?2100:1200,p:[x+width/2,0],code:kind==='Dörr'?'YD1':'F4',exact:true})
 }
 return ctx
}
function row(kinds,between=1000){
 const ctx=project()
 let x=0
 for(const kind of kinds){
  ctx.add(x,x+between)
  ctx.open(x+between,kind)
  x+=between+900
 }
 ctx.add(x,x+1000)
 return ctx
}
for(const n of [0,1,2,3,5])test('Hel yttervägg med '+n+' dörrar',()=>{
 const ctx=row(Array(n).fill('Dörr')),old=JSON.stringify(ctx.seeds)
 const result=ctx.run()
 assert.equal(JSON.stringify(ctx.seeds),old)
 assert.equal(result.length,1)
 const [w]=result
 assert.equal(w.openings.length,n)
 assert.equal(w.q.length,(1000+1900*n)/1000)
 assert.ok(Math.abs(w.q.doors-1.89*n)<1e-8)
 assert.ok(Math.abs(w.q.net-(w.q.length*2.7-w.q.doors))<1e-8)
})
test('Två dörrar och fönster med 200 mm mellanpartier, duplicerad littera',()=>{
 const c=row(['Dörr','Fönster','Dörr'],200)
 c.openings.push({...c.openings[0]})
 const [w]=c.run()
 assert.equal(w.openings.length,3)
 assert.equal(w.q.windows,1.08);assert.equal(w.q.doors,3.78)
 assert.equal(w.q.gross,11.61)
})
test('Ingen brygga genom ostyrkt lucka, pelare eller motstridig förteckning',()=>{
 for(const mode of ['saknas','pelare','konflikt','smyg']){
  const c=row(['Dörr'])
  if(mode==='saknas')c.openings=[]
  if(mode==='pelare'){c.openings=[];c.lines.push([[1100,-200],[1100,200]],[[1400,-200],[1400,200]])}
  if(mode==='konflikt')c.openings[0].conflict=true
  if(mode==='smyg')c.lines.splice(2,1)
  assert.equal(c.run().length,2,mode)
 }
})
test('Äldre förslag som redan passerar lucka granskas på nytt',()=>{
 const c=row(['Dörr']);c.seeds=[{...c.seeds[0],b:[2900,0]}];c.openings=[]
 assert.deepEqual(c.run().map(w=>w.q.length),[1,1])
})
test('Dörrbåge med smygar ger hel vägg men ingen påhittad höjd',()=>{
 const c=row(['Dörr']);c.openings=[];c.arcs=[[[1000,0],[1900,900]]]
 const ws=c.run()
 assert.equal(ws.length,1);assert.equal(ws[0].q.net,null)
})
test('Materialskikt och alternativa längder räknas en gång',()=>{
 const c=project();c.add(0,6000);c.add(0,6000,-75,'',50);c.add(0,6000,25,'',150)
 c.seeds.push({...c.seeds[0],a:[50,0],ref:4})
 const ws=c.run()
 assert.equal(ws.length,1);assert.deepEqual(ws[0].layers.map(l=>l.length),[6000,6000])
 assert.equal(ws[0].alternatives.length,4)
})
test('Identiska lägenheter och gemensam vägg, samma PDF två gånger',()=>{
 const c=project();c.add(0,6000);c.add(0,6000,3000,'IV1');c.add(0,6000,6000)
 c.seeds.push({...c.seeds[1],ref:4})
 const ws=c.run()
 assert.equal(new Set(ws.map(w=>w.id)).size,3)
 const result=W.totals(ws.concat(c.run()),[],scope.recipeQuantity)
 assert.equal(result.types.find(r=>r.type==='IV1').count,1)
 assert.equal(result.types.find(r=>r.type==='YV3').length,12)
})
function junction(x,start){
 const c=project()
 c.add(0,6000)
 for(const d of [-100,-50,100])c.lines.push([[x+d,start],[x+d,3000]])
 c.seeds.push({a:[x,start],b:[x,3000],th:200,type:'YV3',ref:2})
 return c.run()
}
for(const [kind,x,start,expected] of [['Hörn',5900,-100,8.9],['T',3000,0,8.9],['Kryss',3000,-3000,11.8]])test(kind+' utan dubbla skikt',()=>{
 const ws=junction(x,start)
 assert.equal(ws[0].joints[0].kind,kind)
 assert.equal(ws.reduce((n,w)=>n+w.q.length,0),expected)
 const branch=ws.find(w=>w.u[1]===1)
 assert.equal(branch.layers[0].length,kind==='Kryss'?5800:2900)
})
test('Olika skiktavslut längs uppmätta konturer',()=>{
 const c=project();c.add(0,5000)
 c.lines.push([[100,-50],[4900,-50]])
 assert.deepEqual(c.run()[0].layers.map(l=>l.length),[4900,4900])
})
test('Samma material och dimension, olika typ, separat dimension och spill',()=>{
 const c=project();c.add(0,5000,0,'IV1');c.add(0,3000,2000,'IV2')
 const recipes=['45 x 95','45×95','45×120'].map((material,i)=>({type:i?'IV2':'IV1',material,unit:'m',basis:'Vägglängd',factor:1,spill:i?10:0}))
 const t=W.totals(c.run(),recipes,scope.recipeQuantity)
 assert.equal(t.materials.length,2);assert.equal(t.materials[0].base,8);assert.equal(t.materials[0].total,8.3)
})
test('Materialbyte behåller två typer och motstridiga typer spärras',()=>{
 const c=project();c.add(0,2000,0,'IV1');c.add(2000,4000,0,'IV2')
 assert.deepEqual(c.run().map(w=>w.type),['IV1','IV2'])
 c.labels.push({code:'IV2',p:[800,0]})
 assert.equal(c.run()[0].state,'conflict')
})
test('Måttkedja kräver kopplade hjälplinjer, axel och nominell tjocklek redovisas',()=>{
 const c=project();c.add(0,6000,0,'IV1',198)
 c.labels.push({code:'IV1',p:[700,0]});c.axes.push({label:'C',line:[[0,-500],[0,500]]})
 c.chains=[{totalMm:6002,points:[[0,-450],[6000,-450]],helpers:[]}]
 assert.equal(c.run()[0].exact,null)
 c.chains[0].helpers=[[[0,-460],[0,-50]],[[6000,-460],[6000,-50]]]
 const [w]=c.run()
 assert.equal(w.q.length,6.002);assert.equal(w.th,198);assert.equal(w.nominal,200);assert.equal(w.state,'verified')
 assert.ok(w.sources.includes('Stomaxel C'))
})
for(const [name,count,th] of [['Trappsteg',7,150],['Möbler och köksinredning',3,300]])test(name+' flaggas och utesluts',()=>{
 const c=project()
 for(let i=0;i<count;i++)c.add(0,900,i*(th+50),'',th)
 scope.graphicWallRisks(c.seeds,.001)
 c.seeds.forEach(s=>s.risk=!!s.graphicRisk)
 assert.equal(c.run().length,0)
})
test('Sned vägg och fönster, separata mått',()=>{
 const c=row(['Fönster'])
 const rotate=([x,y])=>[.8*x-.6*y,.6*x+.8*y]
 c.lines.splice(0,c.lines.length,...c.lines.map(l=>l.map(rotate)))
 for(const s of c.seeds){s.a=rotate(s.a);s.b=rotate(s.b)}
 c.openings[0].p=rotate(c.openings[0].p)
 const ws=c.run()
 assert.equal(ws.length,1);assert.equal(ws[0].q.windows,1.08)
})
test('Överlapp med väggregistret visas men ingår inte i förslagssumman',()=>{
 const c=project();c.add(0,4400);c.registered=()=>true
 const ws=c.run()
 assert.equal(ws[0].state,'uncertain')
 assert.equal(W.totals(ws,[],scope.recipeQuantity).types.length,0)
})
test('Två parallella väggar kan inte få samma dörravdrag',()=>{
 const c=row(['Dörr'])
 for(const l of [...c.lines])c.lines.push(l.map(([x,y])=>[x,y+300]))
 for(const s of [...c.seeds])c.seeds.push({...s,a:[s.a[0],300],b:[s.b[0],300]})
 const ws=c.run()
 assert.equal(ws.length,2)
 assert.ok(ws.every(w=>w.state==='conflict'))
 assert.equal(W.totals(ws,[],scope.recipeQuantity).types.length,0)
})
test('Fönster genom kontinuerlig bröstningslinje kräver karm och smygar',()=>{
 const c=project();c.add(0,5000);c.open(1000,'Fönster',1200)
 assert.equal(c.run()[0].q.net,null)
 c.lines.push([[1000,0],[2200,0]])
 assert.equal(c.run()[0].q.windows,1.44)
})
test('Anslutningens avdrag påverkas inte av ordningen på indata',()=>{
 const c=project()
 c.add(0,6000,0,'IV1')
 c.lines.push([[2900,-3000],[2900,3000]],[[3100,-3000],[3100,3000]])
 c.seeds.push({a:[3000,-3000],b:[3000,3000],th:200,type:'IV1',ref:2})
 const first=c.run().map(w=>[w.id,w.q.length])
 c.seeds.reverse()
 assert.deepEqual(c.run().map(w=>[w.id,w.q.length]),first)
})
test('Två filtrerade smygar i rådata och kort mellanparti utan eget förslag',()=>{
 const c=row(['Dörr','Fönster'],160)
 c.seeds.splice(1,1)
 c.rawQuery=M.index(c.lines.slice(),800)
 c.lines.splice(2,2)
 const ws=c.run()
 assert.equal(ws.length,1)
 assert.equal(ws[0].openings.length,2)
 assert.equal(ws[0].q.doors,1.89)
 assert.equal(ws[0].q.windows,1.08)
})
test('Ofullständig fortsättning ger inget fritt mellanparti',()=>{
 const c=row(['Dörr','Dörr'],160)
 c.seeds.splice(1,1)
 c.openings.pop()
 const ws=c.run()
 assert.equal(ws[0].openings.length,0)
 assert.equal(ws[0].q.net,null)
})
test('Regel och isolering delar djup bara vid styrkt total',()=>{
 const c=project()
 c.defs.YV3={th:200,material:['25 GIPS','45x150 REGEL','150 ISOLERING','25 GIPS']}
 c.add(0,4000)
 c.lines.push([[0,-75],[4000,-75]],[[0,75],[4000,75]])
 const w=c.run()[0]
 assert.deepEqual(w.layers.map(l=>l.level),[1,2,2,3])
 assert.deepEqual(w.layers.map(l=>l.length),[4000,4000,4000,4000])
 const t=W.totals([w],[],scope.recipeQuantity)
 assert.equal(t.layers.find(l=>l.name==='25 GIPS').length,8)
 c.defs.YV3.th=230
 assert.ok(c.run()[0].layers.every(l=>l.length===null))
})
test('Mått från modul ger ej avdrag, även med karm',()=>{
 const c=row(['Dörr'])
 c.openings[0].exact=false
 c.lines.push([[1000,0],[1900,0]])
 const w=c.run()[0]
 assert.equal(w.q.net,null);assert.equal(w.q.doors,0)
})
test('Dubbel brygga från plan och tidigare motor ger ett avdrag',()=>{
 const c=row(['Dörr'])
 c.openings.unshift({...c.openings[0],bridge:true,exact:false})
 const [w]=c.run()
 assert.equal(w.openings.length,1)
 assert.equal(w.q.doors,1.89)
 c.openings[0].conflict=true
 assert.equal(c.run().length,2)
})
test('Nod och avdrag redovisas bara en gång per anslutning',()=>{
 const ws=junction(5900,-100)
 assert.equal(ws.flatMap(w=>w.adjustments).length,1)
 assert.ok(ws.every(w=>w.nodes.length===1))
})
test('Samma mått med decimalpunkt, kommatecken och mm summeras',()=>{
 const c=project()
 for(const [i,name] of ['200,0 mm BETONG','200.0 Betong'].entries()){
  const type='IV'+(i+1)
  c.defs[type]={th:200,material:[name]}
  c.add(0,2000,i*1500,type)
 }
 const t=W.totals(c.run(),[],scope.recipeQuantity)
 assert.equal(t.layers.length,1)
 assert.equal(t.layers[0].length,4)
})
