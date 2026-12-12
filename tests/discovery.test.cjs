const {test}=require('node:test')
const assert=require('node:assert/strict')
const D=require('../src/discovery.js'),W=require('../src/walls.js'),M=require('../src/metrics.js')
function plan(){
 const lines=[],ctx={id:'test',height:2800,verified:true,seeds:[],labels:[],openings:[],defs:{YV7:{th:240},IV2:{th:100}},arcs:[],chains:[],axes:[]}
 function strip(from,to,y=0,vertical=false,type='YV7'){
  const half=ctx.defs[type].th/2,p=(x,d)=>vertical?[y+d,x]:[x,y+d]
  for(const d of [-half,half])lines.push([p(from,d),p(to,d)])
  ctx.labels.push({code:type,p:p((from+to)/2,0)})
 }
 function hole(l,y=0,vertical=false,kind='Dörr',offset=0){
  const p=(x,d)=>vertical?[y+d,x]:[x,y+d]
  for(const x of [l,l+850])lines.push([p(x,-120),p(x,120)])
  ctx.openings.push({p:p(l+425,offset),kind,width:850,height:kind==='Dörr'?2100:1250,code:kind==='Dörr'?'DS8':'F9',exact:true})
  if(offset)lines.push([p(l+425,offset),p(l+425,0)])
 }
 function run(){
  ctx.rawQuery=ctx.query=M.index(lines,800)
  const f=D.discover(ctx,lines,70,500)
  const walls=W.identify({...ctx,seeds:ctx.seeds.concat(f.seeds),openings:ctx.openings.concat(f.aligned)})
  return {f,walls,list:D.reconcile(f,walls)}
 }
 return {ctx,strip,hole,lines,run}
}
test('Ingen referensvägg · två dörrar och mellanparti utan littera',()=>{
 const p=plan()
 p.strip(0,800);p.hole(800);p.strip(1650,1770);p.hole(1770);p.strip(2620,3510)
 p.ctx.labels.splice(1,1)
 const {walls,list}=p.run()
 assert.equal(walls.length,1);assert.equal(walls[0].q.length,3.51)
 assert.ok(walls[0].rawOnly);assert.equal(list.length,2)
 assert.equal(list.filter(o=>o.exact).length,2)
 assert.equal(W.totals(walls,[],()=>0).types.length,0)
})
test('Två huvudkonturer och typdefinition ger missad vägg',()=>{
 const p=plan();p.strip(0,4100)
 assert.equal(p.run().walls[0].type,'YV7')
 p.ctx.labels=[]
 assert.equal(p.run().walls.length,0)
})
test('Utbyggnad med flera hörn, sidodörr, kort pelare och anslutande innervägg',()=>{
 const p=plan()
 p.strip(0,2600,0,true);p.strip(0,1500,4100,true);p.hole(1500,4100,true);p.strip(2350,2600,4100,true)
 p.strip(0,900,2600);p.hole(900,2600);p.strip(1750,2000,2600);p.hole(2000,2600);p.strip(2850,4100,2600)
 p.strip(0,2600,1875,true,'IV2')
 const {walls}=p.run()
 assert.equal(walls.length,4)
 assert.equal(walls.filter(w=>w.type==='YV7').length,3)
 assert.deepEqual(walls.map(w=>w.openings.length).sort(),[0,0,1,2])
 assert.ok(walls.some(w=>w.joints.some(j=>j.kind==='T')))
})
for(const kind of ['Dörr','Fönster'])test(kind+' med förskjuten littera och ledare',()=>{
 const p=plan();p.strip(0,900);p.hole(900,0,false,kind,730);p.strip(1750,2950)
 const {f,walls}=p.run()
 assert.equal(f.aligned.length,1);assert.equal(walls.length,1)
 assert.equal(walls[0].openings[0].kind,kind)
})
test('Littera bevaras även utan smyg och vägg',()=>{
 const p=plan();p.hole(700);p.lines.length=0
 const {list}=p.run()
 assert.equal(list.length,1);assert.equal(list[0].exact,false)
 assert.ok(list[0].reasons.includes('Saknad geometrisk öppning'))
})
test('Breddavvikelse och saknad smyg visas utan brygga',()=>{
 const p=plan();p.strip(0,850);p.hole(850);p.lines.pop();p.strip(1700,2500)
 p.ctx.openings[0].width=1270
 const {list,walls}=p.run()
 assert.equal(walls.length,2)
 assert.match(list[0].reasons.join(),/smyg/);assert.match(list[0].reasons.join(),/Avvikande dimension/)
})
test('Råkontur över referensvägg ger ingen dubbelräkning',()=>{
 const p=plan();p.strip(0,3000)
 p.ctx.seeds.push({a:[0,0],b:[3000,0],th:240,type:'YV7',ref:1})
 const {f,walls}=p.run()
 assert.equal(f.seeds.length,0);assert.equal(walls.length,1)
})
test('Parallellt materialskikt blir ingen självständig vägg',()=>{
 const p=plan();p.strip(0,3400);p.lines.push([[0,40],[3400,40]])
 assert.equal(p.run().walls.length,1)
})
test('Trappgrafik och möbelrektangel utan stöd ger ingen vägg',()=>{
 const p=plan()
 for(let n=0;n<12;n++)p.lines.push([[0,n*180],[1250,n*180]])
 p.lines.push([[0,0],[0,1980]],[[1250,0],[1250,1980]])
 assert.equal(p.run().walls.length,0)
})
const wall={id:'v',a:[0,0],b:[6000,0],group:'Yttervägg',openings:[],grid:[{name:'B',x:0},{name:'C',x:6000}]}
const rect={x:1800,w:950,h:2150,bottom:4000}
const meta={scale:true,direction:'ÖSTER',corners:[0,6000]}
test('Fasad utan planöppningar ger speglade alternativ, aldrig avdrag',()=>{
 const [f]=D.project([rect],[wall],meta)
 assert.deepEqual(f.choices.map(c=>c.p[0]),[1800,4200])
 assert.match(f.reasons.join(),/våningskoppling.*Konkurrerande/)
 assert.equal(wall.openings.length,0)
})
test('Stomaxlar styr omvänd läsriktning utan hörn',()=>{
 const [f]=D.project([rect],[wall],{scale:true,axes:[{name:'C',x:0},{name:'B',x:6000}]})
 assert.equal(f.choices.length,1);assert.equal(f.choices[0].p[0],4200)
})
test('Avvikande byggnad eller skala stoppar projektion',()=>{
 for(const bad of [{mismatch:true},{scale:false}])assert.equal(D.project([rect],[wall],{...meta,...bad})[0].choices.length,0)
})
test('Två matchande fönster ger position för tredje fasadöppning',()=>{
 const openings=[{p:[1000,0],width:950,height:2150},{p:[2700,0],width:1200,height:1200}]
 const list=D.project([rect,{...rect,x:3500,w:1200,h:1200},{...rect,x:5200,w:720}],[{...wall,openings}],{scale:true})
 assert.equal(list[2].choices[0].p[0],4400)
})
test('Motstridiga typer ger spärr och saknat netto',()=>{
 const p=plan();p.strip(0,3200)
 p.ctx.labels.push({code:'IV2',p:[1550,0]})
 const [w]=p.run().walls
 assert.equal(w.state,'conflict')
 assert.match(w.errors.join(),/vägglittera/)
 assert.equal(w.q.net,null)
})
test('Två möjliga värdar lämnar ärendet öppet för kontroll',()=>{
 const p=plan();p.strip(0,900);p.hole(900);p.strip(1750,2500)
 const {f,walls}=p.run()
 const [o]=D.reconcile(f,[...walls,{...walls[0],id:'alternativ'}])
 assert.equal(o.exact,false);assert.equal(o.hosts.length,2)
 assert.match(o.reasons.join(),/Konkurrerande/)
})
test('Blad och karm utan littera stödjer geometri, inte avdrag',()=>{
 const p=plan();p.strip(0,900);p.hole(900);p.strip(1750,2500)
 p.ctx.openings=[]
 p.lines.push([[900,0],[900,850]],[[900,20],[1750,20]])
 const {list,walls}=p.run()
 assert.equal(list.length,1);assert.equal(walls.length,1)
 assert.equal(list[0].exact,false);assert.equal(walls[0].q.net,null)
})
test('Registrerade måttkedjor med axelstöd ger ny okänd vägg',()=>{
 const p=plan();p.strip(0,2400);p.ctx.labels=[]
 const lines=[0,2400].map(x=>[[x,-300],[x,300]])
 p.ctx.chains=[{totalMm:2400,points:[[0,-280],[2400,-280]],helpers:lines}]
 p.ctx.axes=[{label:'G',line:lines[0]}]
 const {walls}=p.run()
 assert.equal(walls.length,1);assert.equal(walls[0].exact,2400)
 assert.equal(walls[0].state,'uncertain')
})
