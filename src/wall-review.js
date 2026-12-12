// The reference list remains the sole route to registration. This model never writes project data.
window.WallReview=(()=>{
 let active=null
 const panel=document.createElement('details')
 panel.id='reconstruction'
 panel.hidden=true
 panel.innerHTML='<summary><b>Sammanhängande väggar · 0.5.16.2</b></summary>'+
 '<p>Förhandsgranskning av aktuell vy. Inga förslag läggs till i väggregistret här. Längd i m och area för en sida i m².</p>'+
 '<div id="wcStats"></div><label>Visa på ritningen<select id="wcFilter"><option value="all">Alla rekonstruerade</option><option value="reference">Referens 0.5.15.2</option><option value="exceptions">Avvikelser</option><option>Yttervägg</option><option>Innervägg</option><option value="openings">Öppningar</option><option value="duplicates">Alternativ och överlapp</option><option value="verified">Verifierade</option></select></label>'+
 '<button id="wcCompare">Kontrollera mot andra ritningar</button><button id="wcPause" hidden>Pausa efter bladet</button><button id="wcStop" hidden>Avbryt efter bladet</button><progress hidden id="wcProgress"></progress><div id="wcCompareStatus" role="status"></div>'+
 '<details><summary>Preliminära mängder per typ och material</summary><div id="wcTotals" style="overflow:auto"></div></details>'+
 '<div id="wcList" style="max-height:24vh;overflow:auto"></div>'
 $('rvAutoStatus').after(panel)
 const detail=document.createElement('div')
 detail.id='wcDetail';detail.hidden=true
 detail.style.cssText='max-height:21vh;overflow:auto;white-space:pre-line;background:white;border-left:4px solid #006080;padding:8px'
 rs.before(detail)
 const names={verified:'Verifierad',likely:'Sannolik',uncertain:'Osäker',conflict:'Motstridig'}
 const colors={verified:'#00835d',likely:'#2063ca',uncertain:'#cb7100',conflict:'#ae0042'}
 const show=()=>active&&$('wcFilter').value!=='reference'&&active.token===reviewToken&&active.view===metricActive&&reviewMeters()===active.m
 const key=document.createElement('div')
 key.id='wcKey';key.hidden=true
 key.style.cssText='background:white;padding:6px;max-height:17vh;overflow:auto'
 key.innerHTML='<select id="wcPaint" aria-label="Vägglager"><option value="state">Ny motor · status</option><option value="type">Ny motor · väggtyp</option><option value="old">Tidigare motor · typ</option></select><label><input type="checkbox" id="wcUncertain"> Osäkra öppningar</label> <label><input type="checkbox" id="wcAlternatives"> Alternativ</label><div id="wcLegend"></div>'
 rs.before(key)
 const issues=document.createElement('details')
 issues.innerHTML='<summary>Öppningar, alternativ och orsaker</summary><div id="wcIssues" style="max-height:28vh;overflow:auto"></div>'
 $('wcStats').after(issues)
 const paint=$('wcPaint')
 function legend(){
  if(!active)return
  const root=$('wcLegend')
  root.replaceChildren(paint.value==='old'?'Tidigare motor · ':'Ny motor · ')
  function tag(label,color){
   const el=document.createElement('strong')
   el.textContent='■ '+label+'  ';el.style.color=color;root.append(el)
  }
  if(paint.value==='state')for(const [k,v] of Object.entries(names))tag(v,colors[k])
  else for(const t of new Set(paint.value==='old'?rvCandidates.map(displayWallType):active.walls.map(w=>w.type)))tag(t||'Okänd',typeColor(t))
  if(paint.value!=='old'){
   tag('Dörr','#ad6500');tag('Fönster','#007088')
   if($('wcUncertain').checked)tag('Romb · osäker / fasad','#652b91')
   if($('wcAlternatives').checked)tag('Streckad · alternativ','#273342')
  }
  if($('showSources').checked)root.append(' Måttkällor visas också.')
 }
 function inspect(o){
  const host=o.hosts?.length===1?o.hosts[0]:null
  select(host)
  detail.hidden=false
  detail.textContent=(host?detail.textContent+'\n':'')+[
   o.id+' · '+o.kind+' '+(o.code||'')+' · '+o.status,
   (o.width?fmt(o.width):'?')+' × '+(o.height?fmt(o.height):'?')+' mm · '+(o.source||'Plantext'),
   o.p?'Position i vyn (mm) '+o.p.map(Math.round).join(', '):'',
   ...(o.reasons||[]),...(o.trials||[])].filter(Boolean).join('\n')
  if(o.p){
   rs.scrollLeft=o.p[0]/active.unit*reviewZoom-rs.clientWidth/2
   rs.scrollTop=o.p[1]/active.unit*reviewZoom-rs.clientHeight/2
  }
 }
 function overview(){
  const {found,catalog,walls,elevations}=active
  const root=$('wcIssues');root.replaceChildren()
  const counts=new Map()
  for(const w of walls){
   const why=[...w.errors,...w.notes]
   if(!w.exact)why.push('Ingen måttkedja med båda ändpunkterna styrkta')
   if(!w.direct)why.push('Ingen direkt typkoppling')
   for(const s of new Set(why))counts.set(s,(counts.get(s)||0)+1)
  }
  root.append('Orsaker per vägg, flera möjliga · '+[...counts].map(([s,n])=>n+' '+s).join(' · '))
  if(found.truncated)root.append(' · Tät grafik begränsade råsökningen.')
  const faceMarks=[]
  for(const [i,f] of elevations.entries()){
   const trials=f.choices.map(c=>c.id+' · '+c.via+(c.sign<0?' speglad':' direkt')+(c.known?' · tidigare öppning':' · ny position'))
   const proposal={...f,id:'Fasad '+(i+1),trials,code:f.direction}
   for(const c of f.choices)faceMarks.push({...proposal,p:c.p})
   if(f.choices.length===1)proposal.p=f.choices[0].p
   f.detail=proposal
  }
  active.faceMarks=faceMarks
  const all=[...catalog,...elevations.map(f=>f.detail)]
  let i=0
  function page(){
   const end=Math.min(i+50,all.length)
   for(;i<end;i++){
    const o=all[i],button=document.createElement('button')
    button.textContent=o.id+' · '+(o.code||o.kind)+' · '+(o.reasons[0]||o.status)
    button.onclick=()=>{inspect(o);detail.scrollIntoView({block:'center'})}
    root.append(button)
   }
   if(i<all.length){
    const more=document.createElement('button');more.textContent='Visa fler'
    more.onclick=()=>{more.remove();page()};root.append(more)
   }
  }
  page()
  const n=f=>catalog.filter(f).length
  $('wcStats').append(' · Nya från PDF '+walls.filter(w=>w.rawOnly).length+
   ' · Misstänkta dubletter '+walls.filter(w=>w.errors.some(e=>e.includes('Överlappande vägg'))||w.sources.some(s=>s.includes('alternativ längd'))).length+
   ' · Littera '+found.hints.filter(h=>!h.bridge).length+' · Geometriska kandidater '+n(o=>o.geometry)+
   ' · Entydig vägg '+n(o=>o.hosts.length===1)+' · Styrkta avdragsmått '+n(o=>o.exact)+
   ' · Granska i plan '+n(o=>!o.exact)+' · Fasadkandidater '+elevations.filter(f=>!f.unreadable).length+
   ' · Möjliga nya från fasad '+elevations.filter(f=>f.choices.some(c=>!c.known)).length+
   ' · Granska i fasad '+elevations.length)
  legend()
 }
 function reset(){
  key.hidden=true
  if(job){job.stop=true;job.resume?.()}
  active=null;panel.hidden=true;detail.hidden=true
  $('wcList').replaceChildren();$('wcTotals').replaceChildren()
 }
 function filtered(w){
  const f=$('wcFilter').value
  return f==='all'||w.state===f||f===w.group||f==='exceptions'&&(w.notes.length||w.errors.length)||
   f==='openings'&&w.openings.length||f==='duplicates'&&(w.alternatives.length>1||w.notes.some(t=>t.includes('Överlapp'))||w.errors.some(t=>t.includes('Överlapp')))
 }
 function area(w){
  const q=w.q
  return fmt(q.length)+' m · brutto '+fmt(q.gross)+' · dörrar '+fmt(q.doors)+' · fönster '+fmt(q.windows)+' · netto '+(q.net==null?'ej fastställt':fmt(q.net))+' m²'
 }
 function select(w){
  active.focus=w;detail.hidden=!w
  if(w)detail.textContent=[
   w.id+' · '+(w.type||'Okänd typ')+' · '+names[w.state]+' · '+w.group,
   'Kontur '+fmt(Math.hypot(w.a[0]-w.b[0],w.a[1]-w.b[1])/1000)+' m · '+area(w),
   'Uppmätt '+fmt(w.th)+' mm · nominellt '+(w.nominal?w.nominal+' mm':'saknas'),
   w.rawOnly?'Ny motor · direkt från PDF':'Ny motor · rekonstruktion med referensstöd',
   ...(!w.exact?['Verifierad kedja med samma ändpunkter saknas']:[]),
   ...(!w.direct?['Direkt vägglittera saknas']:[]),
   ...(!w.layers.length||w.layers.some(l=>l.length==null)?['Materialskikt saknas eller kan ha feltolkats']:[]),
   w.sources.join(' · '),...w.errors,...w.notes,...w.links,
   ...w.nodes.map(n=>n.kinds.join('/')+' vid '+fmt(n.x)+' mm · '+n.ids.join(', ')),
   ...w.adjustments.map(([a,b])=>'Anslutningsavdrag '+fmt(b-a)+' mm · '+fmt(a)+'–'+fmt(b)+' mm'),
   ...w.candidates.map(o=>'Öppning att kontrollera · '+o.code+' · '+(o.source||'plantext')+' · inget avdrag'),
   ...w.openings.map(h=>h.kind+' '+h.code+' · '+fmt(h.width)+' × '+(h.height||'?')+' mm · '+h.source+(h.exact?'':' · ej avdraget')),
   ...(w.layers.length?w.layers.map(l=>'Skikt '+l.level+' · '+l.name+' · '+(l.length!=null?fmt(l.length/1000)+' m':'kontrollera skiktlängd')):['Skikt saknas i underlaget'])
  ].join('\n')
  reviewDraw()
 }
 function list(){
  if(!active)return
  const root=$('wcList');root.replaceChildren()
  for(const w of active.walls.filter(filtered).sort((a,b)=>b.errors.length-a.errors.length||b.notes.length-a.notes.length)){
   const btn=document.createElement('button')
   btn.style.cssText='display:block;width:100%;margin:4px 0;text-align:left;background:'+colors[w.state]
   btn.textContent=w.id+' · '+(w.type||'?')+' · '+names[w.state]+' · '+fmt(w.q.length)+' m · '+w.openings.length+' öppningar'
   btn.onclick=()=>{
    select(w)
    rs.scrollIntoView({block:'center'})
    rs.scrollLeft=(w.a[0]+w.b[0])/2/active.unit*reviewZoom-rs.clientWidth/2
    rs.scrollTop=(w.a[1]+w.b[1])/2/active.unit*reviewZoom-rs.clientHeight/2
   }
   root.append(btn)
  }
  if(!root.childElementCount&&$('wcFilter').value!=='reference')root.textContent='Inga träffar i filtret.'
 }
 function totals(){
  const root=$('wcTotals');root.replaceChildren()
  function line(text){const p=document.createElement('p');p.textContent=text;root.append(p)}
  const usable=active.walls.filter(w=>w.q.net!=null&&w.state!=='conflict'&&w.state!=='uncertain')
  const result=WallModel.totals(usable,state.recipes,recipeQuantity,recipeDraft)
  line('Verifierade och sannolika förslag i vyn. '+usable.length+' av '+active.walls.length+' ingår. Höjd '+fmt(active.height)+' mm från inställning.')
  for(const group of ['Yttervägg','Innervägg','Oklassad']){
   const set=usable.filter(w=>w.group===group)
   if(!set.length)continue
   const q={}
   for(const k of ['length','gross','doors','windows','net'])q[k]=set.reduce((s,w)=>s+w.q[k],0)
   line(group+' · '+area({q}))
  }
  for(const q of result.types)line(q.type+' × '+q.count+' · '+area({q}))
  line('Uppmätta skikt · längd, brutto och netto vid genomgående öppningar')
  for(const l of result.layers)line(l.name+' · '+fmt(l.length)+' m · '+fmt(l.gross)+' / '+fmt(l.net)+' m²')
  const missing=usable.filter(w=>!w.layers.length||w.layers.some(l=>!l.length))
  if(missing.length)line(missing.length+' väggar saknar helt eller delvis mätbara skikt.')
  line('Material från recept · teoretiskt + spill = beställningsmängd, före förpackningsavrundning')
  if(!result.materials.length)line('Inga beräkningsbara recept.')
  for(const a of result.materials)line(a.name+' · '+fmt(a.base)+' + '+fmt(a.total-a.base)+' = '+fmt(a.total)+' '+a.unit)
  if(result.omitted.length)line('Ej medräknade recept med oklar skiktkoppling eller längd · '+result.omitted.join(', '))
 }
 function describe(){
  const {walls,count,typed,discarded}=active
  $('wcStats').textContent='Referens '+count+' förslag ('+typed+' typade, '+(count-typed)+' okända) · '+discarded+' riskmarkerade eller avvisade. '+walls.length+' rekonstruerade. '+
   Object.keys(names).map(k=>names[k]+' '+walls.filter(w=>w.state===k).length).join(' · ')+' · '+walls.reduce((n,w)=>n+w.openings.length,0)+' öppningar.'
  $('wcStats').append(document.createTextNode(' Referensbryggor '+debugData.bridge.joined+' · '+active.diagnostics.join(' · ')))
  overview();totals();list()
 }
 function curves(paths,mm){
  const arcs=[]
  for(const path of paths){
   if(!path.stroke)continue
   let p=null,previous=null
   for(const [op,a,b,c] of path.commands){
    if(op==='C'&&p){
     // Two tangent 45-degree cubics can represent one door swing.
     const dist=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1])
     if(previous){
      const [start,first,end]=previous,R=dist(start,c)/Math.SQRT2
      const t=R*4/3*Math.tan(Math.PI/16)
      const mid=end.map((x,i)=>(x+a[i])/2)
      if(R*mm>=300&&dist(mid,p)<.01*R&&Math.abs(dist(start,p)-.76537*R)<.02*R&&
         Math.abs(dist(p,c)-.76537*R)<.02*R&&[dist(first,start),dist(end,p),dist(p,a),dist(b,c)].every(v=>Math.abs(v-t)<.02*R))
       arcs.push([start.map(x=>x*mm),c.map(x=>x*mm)])
     }
     previous=[p,a,b]
     const u=[a[0]-p[0],a[1]-p[1]],v=[b[0]-c[0],b[1]-c[1]]
     const l=Math.hypot(...u),r=Math.hypot(...v),chord=Math.hypot(p[0]-c[0],p[1]-c[1])
     if(l*mm>160&&Math.abs(l/r-1)<.08&&Math.abs(l/chord-.3905)<.03&&Math.abs(u[0]*v[0]+u[1]*v[1])<.08*l*r)
      arcs.push([p.map(x=>x*mm),c.map(x=>x*mm)])
    }
    if(op!=='C')previous=null
    p=c||a
   }
  }
  return arcs
 }
 function run(items){
  reset()
  const view=metricActive,m=reviewMeters(),unit=m*1000,height=wallHeightMeters($('rvHeight').value)*1000
  if(!view||!m||!height||debugData?.token!==reviewToken)return
  const sheet=sheets[reviewIndex],to=p=>p.map(x=>x*unit),from=p=>p.map(x=>x/unit)
  const seeds=rvCandidates.map((c,i)=>({a:to(c.a),b:to(c.b),th:c.th,ref:i+1,type:c.type||"",
   risk:!!(c.rejected||c.graphicRisk||c.enclosingRisk),hints:c.multiOpenings?.length||(c.windowHit||c.openingGap?1:0)}))
  const job=sh=>sh.text?.match(/UPPDRAG\.?(?:\s*NR)?\s*[: ]?\s*(\d{5,8})\b/i)?.[1]
  const projectId=job(sheet)
  const related=sheets.filter(sh=>!projectId||!job(sh)||job(sh)===projectId)
  const defs=Object.create(null)
  const labels=Metrics.textItems(items,reviewVP).map(t=>({p:to(t.p),code:t.s.toUpperCase().replace(/\s/g,'')})).filter(t=>/^(YV|IVB?|V)\d{1,3}$/.test(t.code))
  for(const t of new Set([...seeds.map(s=>s.type),...labels.map(l=>l.code)].filter(Boolean))){
   const sources=related.filter(sh=>sh.definitions?.[t])
   const match=wallDefinitionConsensus(sources.map(sh=>sh.definitions[t]))
   defs[t]={...match.definition,conflict:match.status==='conflict',source:sources.map(sh=>sh.name+' s. '+sh.page).join(', ')}
  }
  const schedules=related.flatMap(sh=>openingSchedule(sh.text||'').map(o=>({...o,source:sh.name+' s. '+sh.page})))
  const openings=(debugData.openingFirst||[]).map(r=>{
   const hits=schedules.filter(s=>s.code===r.code||s.code===r.code.replace(/[HV]$/,''))
   return {...(hits[0]||r.hit),code:r.code,p:to(r.p),exact:!!hits.length,conflict:hits.some(h=>h.width!==hits[0].width||h.height!==hits[0].height),
    kind:/^F(?!D)/.test(r.code)?'Fönster':'Dörr'}
  })
  // Bridge positions were recorded before trimming, corner extension or sorting.
  const bridges=debugData.bridges.slice()
  for(const c of rvCandidates){
   const d=Math.hypot(c.b[0]-c.a[0],c.b[1]-c.a[1])
   if(!d||c.rejected||c.graphicRisk)continue
   for(const hit of c.multiOpenings||[]){
    if(!Number.isFinite(hit.x)||!hit.code)continue
    const center=c.a.map((x,i)=>x+(c.b[i]-x)*hit.x/(m*d))
    if(!bridges.some(h=>h.code===hit.code&&Math.hypot(...center.map((x,i)=>x-h.center[i]))*unit<120))
     bridges.push({...hit,center,type:c.type})
   }
   if(c.openingCenter&&c.windowHit?.code)bridges.push({...c.windowHit,center:c.openingCenter,type:c.type})
  }
  for(const h of bridges){
   const hits=schedules.filter(s=>s.code===h.code||s.code===h.code.replace(/[HV]$/,''))
   const p=to(h.center)
   const conflict=hits.some(s=>s.width!==hits[0].width||s.height!==hits[0].height||
      h.width&&Math.abs(h.width-s.width)>25||h.height&&h.height!==s.height)
   openings.push({...h,...hits[0],p,conflict,exact:!!hits.length&&!conflict,bridge:true,
    source:'Referensbrygga · '+(hits[0]?.source||'uppskattat mått'),kind:/^F(?!D)/.test(h.code)?'Fönster':'Dörr'})
  }
  const kept=new Set(debugData.kept)
  const query=b=>metricPage.query(b.map(x=>x/unit)).filter(l=>kept.has(l)).map(l=>l.map(to))
  const ctx={id:sheet.key.slice(0,8)+'-'+sheet.page+'-'+(+$('metricView').value+1),height,verified:view.verified,
   registered:w=>overlapsSavedWall('AUTO:'+sheet.key+'|'+sheet.page+':'+[...w.a,...w.b].map(x=>Math.round(x/unit/reviewVP.scale)).join(':')),
   seeds,labels,openings,query,rawQuery:b=>metricPage.query(b.map(x=>x/unit)).map(l=>l.map(to)),defs,arcs:curves(metricPage.paths,unit),
   chains:view.wallSupport.map(c=>({...c,points:c.points.map(to),helpers:c.helpers.flat().map(h=>h.map(to))})),
   axes:view.axes.map(a=>({...a,line:a.line.map(to)})),blocked:w=>Metrics.blocked(view,[from(w.a),from(w.b)])}
  const found=Discovery.discover(ctx,debugData.raw.map(l=>l.map(to)),+$('rvMin').value,+$('rvMax').value)
  ctx.openings=ctx.openings.concat(found.aligned)
  ctx.seeds=seeds.concat(found.seeds)
  const walls=WallModel.identify(ctx)
  for(const w of walls){
   w.grid=[]
   for(const axis of ctx.axes){
    const [[x,y],[X,Y]]=axis.line.map(p=>WallModel.loc(w,p))
    if(Math.abs(x-X)<15&&y*Y<=0)w.grid.push({name:axis.label,x:(x+X)/2})
   }
  }
  const catalog=Discovery.reconcile(found,walls)
  const diagnostics=catalog.filter(o=>o.bridge||o.source?.includes('Referensbrygga')).map(o=>o.code+' · '+(o.reasons.join(', ')||o.status))
  key.hidden=false;paint.value='state'
  active={found,catalog,elevations:[],building:$('rvBuilding').value.trim(),floor:$('rvFloor').value.trim(),diagnostics,walls,height,unit,m,view,sheet,related,token:reviewToken,count:debugData.reference.count,typed:debugData.reference.typed,discarded:seeds.filter(s=>s.risk).length}
  $('wcFilter').value='all';$('wcCompare').disabled=false;$('wcCompare').textContent='Kontrollera mot andra ritningar'
  const heights=facadeSources(related,sheet).filter(r=>r.section&&r.dims.includes(Math.round(height)))
  $('wcCompareStatus').textContent=heights.length?'Sektionsblad med samma höjdtal (ej bekräftad våningskoppling) · '+heights.map(r=>r.s.name).join(', '):'Ingen bekräftad sektionshöjd.'
  const session=active
  active.initial=$('wcCompareStatus').textContent
  journal('last').then(last=>{
   if(active===session&&!job&&last?.plan===sheet.key&&last.page===sheet.page){
    $('wcCompareStatus').textContent+=' Föregående kontroll avbröts vid '+last.file+'. Slutförda blad återanvänds.'
    $('wcCompare').textContent='Återuppta kontroll'
   }
  }).catch(()=>{})
  panel.hidden=false;panel.open=true
  describe();reviewDraw()
 }
 // A changed reference or calibration must not leave stale totals on screen.
 for(const id of ['rvAutoList','wallStrokeFilter','wallPatternFilter','reviewScale','fineOK']){
  $(id).addEventListener(id==='fineOK'?'click':'change',()=>{
   if(active&&(id!=='fineOK'||active.m!==reviewMeters())){reset();reviewDraw()}
  })
 }
 $('rvAutoList').addEventListener('click',e=>{
  if(active&&e.target.matches('button')&&/Avvisa|Frigör|Registrerad/.test(e.target.textContent)){reset();reviewDraw()}
 })
 $('batchApprove').addEventListener('click',()=>{if(active){reset();reviewDraw()}})
 function draw(){
  if(!show())return
  const {walls,unit,focus}=active,ctx=ro.getContext('2d')
  ctx.save()
  function stroke(a,b,width,color,alpha){
   ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath()
   ctx.moveTo(a[0]/unit,a[1]/unit);ctx.lineTo(b[0]/unit,b[1]/unit);ctx.stroke()
  }
  for(const w of walls.filter(filtered)){
   stroke(w.a,w.b,Math.max(3/reviewZoom,w.th/unit),paint.value==='type'?typeColor(w.type):colors[w.state],focus===w ? .9 : focus ? .19 : .51)
   for(const o of w.openings)stroke(o.a,o.b,Math.max(2/reviewZoom,w.th/unit*.5),o.kind==='Dörr'?'#ad6500':'#007088',.95)
  }
  if($('wcAlternatives').checked){
   ctx.setLineDash([6/reviewZoom,4/reviewZoom])
   for(const w of walls.filter(filtered))for(const id of w.alternatives){
    const s=typeof id==='number'?rvCandidates[id-1]:active.found.seeds.find(r=>r.ref===id)
    if(s)stroke(...[s.a,s.b].map(p=>s.raw?p:p.map(x=>x*unit)),2/reviewZoom,'#273342',.95)
   }
   ctx.setLineDash([])
  }
  if($('wcUncertain').checked){
   ctx.globalAlpha=1;ctx.strokeStyle='#652b91';ctx.lineWidth=2/reviewZoom
   for(const o of [...active.catalog,...active.faceMarks]){
    if(o.exact||!o.p)continue
    const [x,y]=o.p.map(t=>t/unit),d=8/reviewZoom
    ctx.beginPath();ctx.moveTo(x,y-d);ctx.lineTo(x+d,y);ctx.lineTo(x,y+d);ctx.lineTo(x-d,y);ctx.closePath();ctx.stroke()
   }
  }
  ctx.restore()
 }
 ro.addEventListener('click',e=>{
  if(!show()||!['','pan'].includes(reviewMode)||Date.now()<gestureUntil)return
  const p=coord(e).map(x=>x*active.unit)
  const limit=10*active.unit/reviewZoom
  const hit=[...active.catalog,...active.faceMarks].find(o=>
   (o.hosts?.some(filtered)&&o.a&&Discovery.segment(o.a,o.b,p)<limit)||
   ($('wcUncertain').checked&&!o.exact&&o.p&&Discovery.dist(o.p,p)<limit))
  if(hit){e.stopImmediatePropagation();inspect(hit);return}
  const hits=active.walls.filter(w=>filtered(w)&&WallModel.proximity(w,p)<=w.th/2+6*active.unit/reviewZoom)
  if(!hits.length)return
  e.stopImmediatePropagation();select(hits[(hits.indexOf(active.focus)+1)%hits.length])
 },true)
 function change(){
  if(!active)return
  if(paint.value==='old')$('wcFilter').value='reference'
  else if($('wcFilter').value==='reference')$('wcFilter').value='all'
  select(null);legend();list()
 }
 paint.onchange=change
 $('wcFilter').onchange=()=>{
  if($('wcFilter').value==='reference')paint.value='old'
  else if(paint.value==='old')paint.value='state'
  change()
 }
 for(const id of ['wcUncertain','wcAlternatives','showSources'])$(id).addEventListener('change',()=>{legend();reviewDraw()})
 panel.ontoggle=()=>{if(active)reviewDraw()}
 // Other disciplines are corroboration only. No raw text changes a length or an opening.
 // Only compact matches and a recovery marker. No PDF copies or project writes.
 let database,job
 async function journal(key,value){
  if(!database)database=new Promise((resolve,reject)=>{
   const req=indexedDB.open('bm-wall-check-162',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('results')
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
  })
  const db=await database
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('results',value===undefined?'readonly':'readwrite')
   const store=tx.objectStore('results')
   const req=value===undefined?store.get(key):store.put(value,key)
   tx.oncomplete=()=>resolve(req.result)
   tx.onabort=()=>reject(tx.error)
  })
 }
 async function digest(data){
  return pdfHash(new TextEncoder().encode(JSON.stringify(data)))
 }
 async function scan(a,sh,entries){
  const matches=new Map(a.walls.map(w=>[w,{facades:[],structure:[]}]))
  const doc=await archiveDocument(sh.key)
  let page
  try{
    page=await doc.getPage(sh.page)
    const v=page.getViewport({scale:1})
    const items=(await page.getTextContent()).items,paths=[],lines=vectorSegments(await page.getOperatorList(),v,paths)
    const source=sh.name+' s. '+sh.page
    const entry=entries.find(e=>e.s===sh)
    const elevations=[]
    if(lines.length>100000)throw Error("För komplext blad")
    const views=entry?.views.length?entry.views:entry?.facade?[{x:0,y:v.height,scale:sh.scales?.[0]}]:[]
    for(const view of views){
     const scale=facadeScaleEvidence(items,v,lines,view.scale)
     if(!scale.m){
      elevations.push({source,direction:view.direction,kind:'Fasadvy',choices:[],reasons:['Skala saknas · ingen geometrisk projektion'],status:'Ej mätbar vy',unreadable:true})
      continue
     }
     const band=facadeBand(view,views,v.width,v.height)
     const rects=facadeRectangles(facadeJoinSegments(lines,scale.m),band,scale.m)
     if(!rects.length)elevations.push({source,direction:view.direction,kind:'Fasadvy',choices:[],reasons:['Inga slutna öppningskonturer i fasadvyn'],status:'Ej kopplad',unreadable:true})
     const mm=scale.m*1000
     const inside=p=>p[0]>=band.left&&p[0]<=band.right&&p[1]>=band.top&&p[1]<=band.bottom
     const sides=lines.filter(([p,q])=>inside(p)&&inside(q)&&Math.abs(p[0]-q[0])*mm<12&&Math.abs(p[1]-q[1])*mm>=2300).map(([p])=>p[0]*mm)
     const words=Metrics.textItems(items,v).filter(t=>inside(t.p))
     const axes=words.filter(t=>/^[A-Z]{0,2}\d{1,2}$|^[A-Z]$/.test(t.s)&&sides.some(x=>Math.abs(x-t.p[0]*mm)<60)).map(t=>({name:t.s,x:t.p[0]*mm}))
     const tokens=re=>[...new Set(words.flatMap(t=>t.s.toUpperCase().match(re)?.slice(1)||[]))]
     const levels=tokens(/^(?:PLAN|VÅNING)\s+(\d+)$/),houses=tokens(/^(?:HUS|BYGGNAD)\s+([A-Z0-9]+)$/)
     const meta={source,direction:view.direction,scale:scale.verified,axes,
      corners:sides.length>=2?[Math.min(...sides),Math.max(...sides)]:null,
      building:houses.length===1&&houses[0]===a.building.toUpperCase(),level:levels.length===1&&levels[0]===a.floor,
      mismatch:levels.length&&!levels.includes(a.floor)||houses.length&&!houses.includes(a.building.toUpperCase())}
     const openings=rects.map(r=>({x:r.x*1000,bottom:r.bottom*1000,w:r.w*1000,h:r.h*1000}))
     elevations.push(...Discovery.project(openings,a.walls,meta))
     if(!scale.verified||meta.mismatch)continue
     for(const w of a.walls){
      if(w.group!=='Yttervägg')continue
      const pattern=w.openings.filter(o=>o.exact).map(o=>({x:WallModel.loc(w,o.p)[0]/1000,w:o.width/1000,h:o.height/1000,bottom:o.kind==='Dörr'?0:null}))
      if(pattern.length<2)continue
      for(const hit of facadePatternMatches(pattern,rects))matches.get(w).facades.push(source+' · öppningsmönster '+(hit.sign<0?'speglat':'direkt'))
     }
    }
    if(/^K-/i.test(sh.name.split('/').pop())&&sourceKind(sh.name,sh.kind)==='Plan'){
     const views=Metrics.analyze(lines,paths,Metrics.textItems(items,v),v).views
     const index=Metrics.index(lines)
     for(const v2 of views){
      const fit=Metrics.register(a.view,v2)
      if(!fit)continue

      for(const w of a.walls){
       const [p,q]=[w.a,w.b].map(p=>fit.transform(p.map(x=>x/a.unit)).map(x=>x/v2.mm))
       if(Metrics.blocked(v2,[p,q]))continue
       const tol=18/v2.mm
       if(index([p[0]-tol,p[1]-tol,p[0]+tol,p[1]+tol]).some(l=>l.every(x=>Math.min(...[p,q].map(y=>Math.hypot(x[0]-y[0],x[1]-y[1])))<tol)&&Math.hypot(l[0][0]-l[1][0],l[0][1]-l[1][1])>2*tol))
        matches.get(w).structure.push(source+' · ändpunkter på registrerad K-linje, restfel '+fmt(fit.error)+' mm')
      }
     }
    }
    return {version:Discovery.version,rows:[...matches.values()],elevations}
  }finally{
   try{page?.cleanup()}finally{await doc.destroy()}
  }
 }
 // Never export filenames, hashes, exception text, URLs, wall IDs or project fields.
 const diagnosticsButton=document.createElement('button')
 diagnosticsButton.id='wcReport'
 diagnosticsButton.textContent='Hämta teknisk felrapport utan projektuppgifter'
 $('retryArchive').after(diagnosticsButton)
 let phase='redo',fault='ingen'
 const faultCode=e=>['QuotaExceededError','AbortError','InvalidStateError','TypeError','RangeError'].includes(e?.name)?e.name:'analysfel'
 diagnosticsButton.onclick=async()=>{
  let interrupted=false
  try{interrupted=!!(await journal('last'))&&!job}catch{fault='lokal lagring'}
  const info={version:'0.5.16.2',pdfjs:window.pdfjsLib?.version||'saknas',
   hemskarm:!!navigator.standalone||matchMedia('(display-mode: standalone)').matches,
   workerStyrSidan:!!navigator.serviceWorker?.controller,
   status:interrupted?'avbruten vid tidigare körning':phase,felkategori:fault,
   procent:Math.floor($('wcProgress').position*100),oppnaExtraDokument:warmPDF.size}
  download('ByggMangd-felrapport.json',JSON.stringify(info,null,2),'application/json')
 }
 const pause=$('wcPause')
 pause.onclick=()=>{
  if(!job)return
  job.paused=!job.paused
  pause.textContent=job.paused?'Fortsätt':'Pausa efter bladet'
  if(!job.paused)job.resume?.()
 }
 $('wcStop').onclick=()=>{if(job){job.stop=true;job.resume?.();$('wcStop').disabled=true}}
 async function compare(){
  const a=active;if(!a||job)return
  const task=job={stop:false}
  const report=$('wcCompareStatus'),bar=$('wcProgress'),stop=$('wcStop')
  phase='samordnar';fault='ingen'
  pause.textContent='Pausa efter bladet';pause.hidden=false
  stop.hidden=bar.hidden=false;stop.disabled=false;$('wcCompare').disabled=true
  let read=0,failed=0,reused=0,linked=0
  const issues=[],elevations=[]
  try{
   const entries=facadeSources(a.related,a.sheet)
   const others=a.related.filter(s=>s!==a.sheet&&(/^K-/i.test(s.name.split('/').pop())||entries.some(e=>e.s===s)))
   const matches=new Map(a.walls.map(w=>[w,{facades:[],structure:[]}]))
   const signature=await digest([Discovery.version,a.building,a.floor,a.sheet.key,a.sheet.page,a.unit,a.view.mm,a.view.verified,[...a.view.anchors],
     a.walls.map(w=>[w.id,w.a,w.b,w.group,w.openings.map(o=>[o.p,o.kind,o.width,o.height,o.exact])])])
   bar.max=others.length||1;bar.value=0
   for(const sh of others){
    if(a!==active)return
    if(task.stop)break
    const percent=Math.floor(100*read/bar.max)
    if(task.paused){
     report.textContent='Pausad · '+percent+' % · '+(others.length-read)+' blad kvar'
     phase='pausad'
     await new Promise(resolve=>{task.resume=resolve})
     task.resume=null
     if(a!==active)return
     if(task.stop)break
     phase='samordnar'
    }
    const key=await digest([signature,sh.key,sh.page,sh.name,sh.kind])
    const safe=key&&signature&&[sh,a.sheet].every(s=>/^[a-f0-9]{64}$/.test(s.key))
    report.textContent=percent+' % · Kontrollerar '+(read+1)+' av '+others.length+' · '+sh.name+' s. '+sh.page+' · kvar efter detta '+(others.length-read-1)
    try{
     let rows=safe&&await journal(key)
     if(rows?.version===Discovery.version)reused++
     else{
      await journal('last',{plan:a.sheet.key,page:a.sheet.page,file:sh.name,n:read})
      rows=await scan(a,sh,entries)
      if(safe)await journal(key,rows)
     }
     if(a!==active)return
     elevations.push(...rows.elevations)
     rows.rows.forEach((row,i)=>{
      const m=matches.get(a.walls[i])
      for(const field of ['facades','structure'])m[field].push(...row[field])
     })
    }catch(error){fault=faultCode(error);failed++;issues.push(sh.name+' s. '+sh.page+' · '+error.message)}
    bar.value=++read
    await new Promise(resolve=>setTimeout(resolve,0))
   }
   if(a!==active)return
   await journal('last',null)
   if(a!==active)return
  for(const [w,hits] of matches){
   w.links=[]
   for(const [kind,rows] of [['Fasad',hits.facades],['K-plan',hits.structure]]){
    if(rows.length===1)w.links.push('Kompletterande kandidat · '+rows[0])
    if(rows.length>1)w.links.push(kind+' · flera träffar, osäker koppling · '+rows.length)
   }
   if(hits.facades.length===1||hits.structure.length===1)linked++
  }
   const more=read<others.length||failed>0
   phase=more?'delresultat':'klar'
   report.textContent=(others.length?Math.floor(100*read/bar.max):100)+' % · '+a.initial+' '+(more?'Delresultat · ':'')+read+' blad · '+reused+' återanvända · '+(others.length-read)+' kvar · '+linked+' väggar med en träff · '+failed+' olästa blad. Kontrollera våningsplan och orientering. Inga mängder ändrade. '+issues.slice(0,3).join(' · ')
   a.elevations=elevations;describe();reviewDraw()
   if(a.focus)select(a.focus)
   $('wcCompare').textContent=more?'Återuppta kontroll':'Kontroll genomförd'
  }catch(error){fault=faultCode(error);phase='fel';if(a===active)report.textContent='Kontrollen avbröts · '+error.message}
  finally{if(phase==="samordnar"||phase==="pausad")phase="avbruten";job=null;pause.hidden=bar.hidden=stop.hidden=true;$('wcCompare').disabled=false}
 }
 $('wcCompare').onclick=compare
 return {show,run,reset,draw,get current(){return active}}
})()
