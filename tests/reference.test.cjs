const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const ctx = vm.createContext({state:{walls:[{id:'AUTO:abc|1:0:0:100:0'}]}});
for (const file of ['src/quantities.js','src/geometry.js'])
  vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});

// Legacy declarations still in the UI. Fail explicitly if a boundary moves.
function loadBlock(name, end) {
  const start = html.indexOf('function '+name+'(');
  const stop = html.indexOf(end,start);
  assert.ok(start >= 0 && stop > start,name);
  vm.runInContext(html.slice(start,stop),ctx,{filename:name});
}
loadBlock('overlapsSavedWall','function joinOpeningCandidates(');
loadBlock('wallDefinitionConsensus','function definitionFor(');
loadBlock('openingCode','function windowModules(');
loadBlock('bridgeOpeningLookup','function openingFirstAudit(');
loadBlock('bridgeTypedOpenings','function extendLabelContours(');
loadBlock('groupOverlap','const batchPanel=');
const lines = length => [[[0,0],[length,0]],[[0,200],[length,200]]];
const walls = length => ctx.axisCandidates(lines(length),.001,70,500);
const pattern = [0,3,6].map(x=>({x,w:1,h:2,bottom:0,y:0}));
const matches = rects => ctx.facadePatternMatches(pattern,rects);
const studs = length => ctx.recipeQuantity({basis:'Stående c/c (mm)',factor:600,unit:'st'},{length});
const check = (name,fn,expected) => test(name,()=>assert.equal(fn(),expected));
check('T01 690 mm',()=>walls(690).length,0);
check('T02 700 mm',()=>walls(700).length,1);
check('T03 symmetri',()=>matches(pattern).length,2);
check('T04 ofullständigt mönster',()=>matches(pattern.slice(0,2)).length,0);
check('T05 samma sida',()=>ctx.overlapsSavedWall('AUTO:abc|1:0:0:100:0'),true);
check('T06 annan sida',()=>ctx.overlapsSavedWall('AUTO:abc|2:0:0:100:0'),false);
check('T07 6 m',()=>studs(6),11);
check('T08 två 3 m',()=>studs(3)+studs(3),12);

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' != '+b);
const catalogue = require('./cases.json');
const active = new Set(['D001','D002']); // Real file picker in browser.py
function regression(id, fn) {
  assert.ok(catalogue[id] && !active.has(id));
  active.add(id);
  test(id+' '+catalogue[id],fn);
}

// Input to the existing bridge stage: typed pieces, label centres and schedule.
// These cases do not assert that upstream extraction found all fragments.
function bridge(codes, middle=1000) {
  const segments = [], labels = [];
  let x=0;
  for (let i=0;i<=codes.length;i++) {
    const right=x+((i===0||i===codes.length)?2000:middle);
    segments.push({a:[x,0],b:[right,0],type:'YV01',th:200,confidence:''});
    labels.push({str:codes[i],transform:[1,0,0,1,right+500,0]});
    x=right+1000;
  }
  labels.pop();
  const sheet={name:'Test',page:1,text:'MÅTT AVSER VÄGGÖPPNINGSMÅTT LITTERA ANTAL BREDD HÖJD YDT1 1 1000 2100 F1 1 1000 1200'};
  const {cs,stats}=ctx.bridgeTypedOpenings(segments,labels,{convertToViewportPoint:(x,y)=>[x,y]},.001,[sheet]);
  assert.equal(stats.joined,codes.length);
  assert.equal(cs.length,1);
  const w=cs[0];
  near(w.length,(x-1000)/1000);
  assert.deepEqual(Array.from(w.multiOpenings,h=>h.code),codes);
  w.height=2.7;
  const rows=w.multiOpenings.map(h=>({kind:h.kind,area:h.width*h.height/1e6}));
  Object.assign(w,ctx.multiOpeningTotals(rows,ctx.gross(w)));
  near(w.doors,codes.filter(c=>c==='YDT1').length*2.1);
  near(w.windows,codes.filter(c=>c==='F1').length*1.2);
  return w;
}
regression('W001',()=>{
  const ws=walls(6000);
  assert.equal(ws.length,1);
  near(ws[0].length,6);
  near(ws[0].th,200);
});
for (const [id,count] of [['W002',1],['W003',2],['W004',5]])
  regression(id,()=>bridge(Array(count).fill('YDT1')));
regression('W005',()=>{
  const w=bridge(['YDT1','YDT1'],200);
  near(w.multiOpenings[1].x-w.multiOpenings[0].x-1,.2);
});
regression('W006',()=>bridge(['YDT1','F1']));
test('12 m, tre dörrar, 26,10 m² netto',()=>{
  const w=bridge(['YDT1','YDT1','YDT1'],2500);
  near(w.length,12);
  near(ctx.gross(w),32.4);
  near(ctx.net(w),26.1);
  near(ctx.recipeQuantity({basis:'Netto',factor:.195},w),5.0895);
  near(ctx.recipeQuantity({basis:'Vägglängd',factor:2},w),24);
  near(ctx.recipeQuantity({basis:'Liggande c/c (mm)',factor:600,unit:'lm'},w),72);
  near(ctx.roof({area:10,angle:60}),20);
});
test('Ogiltiga öppningsavdrag spärras',()=>{
  for (const area of [0,-1,'',NaN,10,11])
    assert.equal(ctx.multiOpeningTotals([{area}],10),null);
});
test('Väggdefinitioner normaliseras och konflikter spärras',()=>{
  const a={th:200,material:[' 13   gips ']};
  assert.equal(ctx.wallDefinitionConsensus([]).status,'missing');
  assert.equal(ctx.wallDefinitionConsensus([a,{th:200,material:['13 GIPS']}]).status,'consistent');
  assert.equal(ctx.wallDefinitionConsensus([a,{...a,th:210}]).definition,null);
});
const pair=[{x:0,w:1,h:2.1,bottom:0},{x:4,w:1.6,h:2,bottom:0}];
const project = (sign,objects=pair) => objects.map(o=>({...o,x:8+sign*o.x,y:2}));
for (const [id,sign] of [['F001',1],['F003',-1]])
  regression(id,()=>{
    const hits=ctx.facadePatternMatches(pair,project(sign));
    assert.deepEqual(Array.from(hits,h=>h.sign),[sign]);
  });
regression('F005',()=>{
  const hits=ctx.facadePatternMatches(pair,[...project(1),{x:12,w:.5,h:.4,bottom:0,y:2}]);
  assert.equal(hits.length,1);
  near(hits[0].rects[1].w,1.6);
});
regression('F011',()=>{
  const mixed=[pair[0],{x:4,w:1,h:1.2,bottom:.9}];
  const hits=ctx.facadePatternMatches(mixed,project(1,mixed).map(o=>({...o,bottom:-o.bottom})));
  assert.equal(hits.length,1);
  near(hits[0].rects[1].h,1.2);
});
test('Delöverlapp flaggas men stum skarv tillåts',()=>{
  const a={a:[0,0],b:[4000,0]};
  assert.ok(ctx.groupOverlap(a,{a:[3000,0],b:[5000,0]},.001));
  assert.ok(!ctx.groupOverlap(a,{a:[4000,0],b:[5000,0]},.001));
});
test('Sned geometri utan öppning',()=>{
  const rot=([x,y])=>[(x-y)/Math.SQRT2,(x+y)/Math.SQRT2];
  near(ctx.candidates(lines(6000).map(l=>l.map(rot)),.001,70,500)[0].length,6);
});
test('PDF-skydd och lokal worker',()=>{
  assert.equal((html.match(/pdfjsLib[.]getDocument/g)||[]).length,1);
  assert.match(html,/getDocument\(\{data:bytes,isEvalSupported:false/);
  assert.ok(html.includes('./vendor/pdf.worker.min.mjs') && !html.includes('cdnjs.cloudflare.com'));
});
assert.equal(Object.keys(catalogue).length,46);
for(const [id,title] of Object.entries(catalogue))
  if (!active.has(id)) test.todo('Mål '+id+' '+title);
