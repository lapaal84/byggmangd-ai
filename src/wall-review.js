// The reference list remains the sole route to registration. This model never writes project data.
window.WallReview=(()=>{
 let active=null
 const panel=document.createElement('details')
 panel.id='reconstruction'
 panel.hidden=true
 panel.innerHTML='<summary><b>Sammanhängande väggar · 0.5.16</b></summary>'+
 '<p>Förhandsgranskning av aktuell vy. Inga förslag läggs till i väggregistret här. Längd i m och area för en sida i m².</p>'+
 '<div id="wcStats"></div><label>Visa på ritningen<select id="wcFilter"><option value="all">Alla rekonstruerade</option><option value="reference">Referens 0.5.15.2</option><option value="exceptions">Avvikelser</option><option>Yttervägg</option><option>Innervägg</option><option value="openings">Öppningar</option><option value="duplicates">Alternativ och överlapp</option><option value="verified">Verifierade</option></select></label>'+
 '<button id="wcCompare">Kontrollera mot andra ritningar</button><div id="wcCompareStatus" role="status"></div>'+
 '<details><summary>Preliminära mängder per typ och material</summary><div id="wcTotals" style="overflow:auto"></div></details>'+
 '<div id="wcList" style="max-height:24vh;overflow:auto"></div>'
 $('rvAutoStatus').after(panel)
 const detail=document.createElement('div')
 detail.id='wcDetail';detail.hidden=true
 detail.style.cssText='max-height:21vh;overflow:auto;white-space:pre-line;background:white;border-left:4px solid #006080;padding:8px'
 rs.before(detail)
 const names={verified:'Verifierad',likely:'Sannolik',uncertain:'Osäker',conflict:'Motstridig'}
 const colors={verified:'#00835d',likely:'#2063ca',uncertain:'#cb7100',conflict:'#ae0042'}
 const show=()=>active&&panel.open&&$('wcFilter').value!=='reference'&&active.token===reviewToken&&active.view===metricActive&&reviewMeters()===active.m
 function reset(){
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
   w.sources.join(' · '),...w.errors,...w.notes,...w.links,
   ...w.joints.map(j=>j.kind+' med '+j.other),
   ...w.openings.map(h=>h.kind+' '+h.code+' · '+fmt(h.width)+' × '+(h.height||'?')+' mm · '+h.source+(h.exact?'':' · ej avdraget')),
   ...(w.layers.length?w.layers.map(l=>l.name+' · '+(l.length!=null?fmt(l.length/1000)+' m':'kontrollera skiktlängd')):['Skikt saknas i underlaget'])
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
  line('Material från projektets recept, före och efter spill')
  if(!result.materials.length)line('Inga beräkningsbara recept.')
  for(const a of result.materials)line(a.name+' · '+fmt(a.base)+' → '+fmt(a.total)+' '+a.unit)
  if(result.omitted.length)line('Ej medräknade recept med oklar skiktkoppling eller längd · '+result.omitted.join(', '))
 }
 function describe(){
  const {walls,count,typed,discarded}=active
  $('wcStats').textContent='Referens '+count+' förslag ('+typed+' typade, '+(count-typed)+' okända) · '+discarded+' riskmarkerade eller avvisade. '+walls.length+' rekonstruerade. '+
   Object.keys(names).map(k=>names[k]+' '+walls.filter(w=>w.state===k).length).join(' · ')+' · '+walls.reduce((n,w)=>n+w.openings.length,0)+' öppningar.'
  totals();list()
 }
 function curves(paths,mm){
  const arcs=[]
  for(const path of paths){
   if(!path.stroke)continue
   let p=null
   for(const [op,a,b,c] of path.commands){
    if(op==='C'&&p){
     const u=[a[0]-p[0],a[1]-p[1]],v=[b[0]-c[0],b[1]-c[1]]
     const l=Math.hypot(...u),r=Math.hypot(...v),chord=Math.hypot(p[0]-c[0],p[1]-c[1])
     if(l*mm>160&&Math.abs(l/r-1)<.08&&Math.abs(l/chord-.3905)<.03&&Math.abs(u[0]*v[0]+u[1]*v[1])<.08*l*r)
      arcs.push([p.map(x=>x*mm),c.map(x=>x*mm)])
    }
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
  const seeds=rvCandidates.map((c,i)=>({a:to(c.a),b:to(c.b),th:c.th,ref:i+1,type:displayWallType(c),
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
  const kept=new Set(debugData.kept)
  const query=b=>metricPage.query(b.map(x=>x/unit)).filter(l=>kept.has(l)).map(l=>l.map(to))
  const ctx={id:sheet.key.slice(0,8)+'-'+sheet.page+'-'+(+$('metricView').value+1),height,verified:view.verified,
   registered:w=>overlapsSavedWall('AUTO:'+sheet.key+'|'+sheet.page+':'+[...w.a,...w.b].map(x=>Math.round(x/unit/reviewVP.scale)).join(':')),
   seeds,labels,openings,query,defs,arcs:curves(metricPage.paths,unit),
   chains:view.wallSupport.map(c=>({...c,points:c.points.map(to),helpers:c.helpers.flat().map(h=>h.map(to))})),
   axes:view.axes.map(a=>({...a,line:a.line.map(to)})),blocked:w=>Metrics.blocked(view,[from(w.a),from(w.b)])}
  const walls=WallModel.identify(ctx)
  active={walls,height,unit,m,view,sheet,related,token:reviewToken,count:seeds.length,typed:seeds.filter(s=>s.type).length,discarded:seeds.filter(s=>s.risk).length}
  $('wcFilter').value='all';$('wcCompare').disabled=false;$('wcCompare').textContent='Kontrollera mot andra ritningar'
  const heights=facadeSources(related,sheet).filter(r=>r.section&&r.dims.includes(Math.round(height)))
  $('wcCompareStatus').textContent=heights.length?'Sektionsblad med samma höjdtal (ej bekräftad våningskoppling) · '+heights.map(r=>r.s.name).join(', '):'Ingen bekräftad sektionshöjd.'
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
   stroke(w.a,w.b,Math.max(3/reviewZoom,w.th/unit),colors[w.state],focus===w ? .9 : focus ? .19 : .51)
   for(const o of w.openings)stroke(o.a,o.b,Math.max(2/reviewZoom,w.th/unit*.5),o.kind==='Dörr'?'#ffbf00':'#23e5ff',.95)
  }
  ctx.restore()
 }
 ro.addEventListener('click',e=>{
  if(!show()||!['','pan'].includes(reviewMode)||Date.now()<gestureUntil)return
  const p=coord(e).map(x=>x*active.unit)
  const hits=active.walls.filter(w=>filtered(w)&&WallModel.proximity(w,p)<=w.th/2+6*active.unit/reviewZoom)
  if(!hits.length)return
  e.stopImmediatePropagation();select(hits[(hits.indexOf(active.focus)+1)%hits.length])
 },true)
 $('wcFilter').onchange=()=>{if(active){select(null);list()}}
 panel.ontoggle=()=>{if(active){detail.hidden=!show()||!active.focus;reviewDraw()}}
 // Other disciplines are corroboration only. No raw text changes a length or an opening.
 async function compare(){
  const a=active;if(!a)return
  $('wcCompare').disabled=true
  const report=$('wcCompareStatus'),prior=report.textContent
  const entries=facadeSources(a.related,a.sheet)
  const others=a.related.filter(s=>s!==a.sheet&&(/^K-/i.test(s.name.split('/').pop())||entries.some(e=>e.s===s)))
  const matches=new Map(a.walls.map(w=>[w,{facades:[],structure:[]}]))
  let read=0,failed=0
  for(const sh of others){
   if(a!==active)return
   report.textContent='Kontrollerar '+(++read)+' av '+others.length+' · '+sh.name
   try{
    const page=await docs.get(sh.key).getPage(sh.page),v=page.getViewport({scale:1})
    const items=(await page.getTextContent()).items,paths=[],lines=vectorSegments(await page.getOperatorList(),v,paths)
    const source=sh.name+' s. '+sh.page
    const entry=entries.find(e=>e.s===sh)
    for(const view of entry?.views||[]){
     const scale=facadeScaleEvidence(items,v,lines,view.scale)
     if(!scale.verified)continue
     const rects=facadeRectangles(facadeJoinSegments(lines,scale.m),facadeBand(view,entry.views,v.width,v.height),scale.m)
     for(const w of a.walls){
      if(w.group!=='Yttervägg')continue
      const pattern=w.openings.filter(o=>o.exact).map(o=>({x:WallModel.loc(w,o.p)[0]/1000,w:o.width/1000,h:o.height/1000,bottom:o.kind==='Dörr'?0:null}))
      if(pattern.length<2)continue
      for(const hit of facadePatternMatches(pattern,rects))matches.get(w).facades.push(source+' · öppningsmönster '+(hit.sign<0?'speglat':'direkt'))
     }
    }
    if(/^K-/i.test(sh.name.split('/').pop())&&sourceKind(sh.name,sh.kind)==='Plan'){
     const views=Metrics.analyze(lines,paths,Metrics.textItems(items,v),v).views
     for(const v2 of views){
      const fit=Metrics.register(a.view,v2)
      if(!fit)continue
      const index=Metrics.index(lines)
      for(const w of a.walls){
       const [p,q]=[w.a,w.b].map(p=>fit.transform(p.map(x=>x/a.unit)).map(x=>x/v2.mm))
       if(Metrics.blocked(v2,[p,q]))continue
       const tol=18/v2.mm
       if(index([p[0]-tol,p[1]-tol,p[0]+tol,p[1]+tol]).some(l=>l.every(x=>Math.min(...[p,q].map(y=>Math.hypot(x[0]-y[0],x[1]-y[1])))<tol)&&Math.hypot(l[0][0]-l[1][0],l[0][1]-l[1][1])>2*tol))
        matches.get(w).structure.push(source+' · ändpunkter på registrerad K-linje, restfel '+fmt(fit.error)+' mm')
      }
     }
    }
   }catch{failed++}
   await new Promise(resolve=>setTimeout(resolve,0))
  }
  if(a!==active)return
  let linked=0
  for(const [w,hits] of matches){
   w.links=[]
   for(const [kind,rows] of [['Fasad',hits.facades],['K-plan',hits.structure]]){
    if(rows.length===1)w.links.push('Kompletterande kandidat · '+rows[0])
    if(rows.length>1)w.links.push(kind+' · flera träffar, osäker koppling · '+rows.length)
   }
   if(hits.facades.length===1||hits.structure.length===1)linked++
  }
  report.textContent=prior+' '+read+' blad · '+linked+' väggar med en träff · '+failed+' olästa blad. Kontrollera våningsplan och orientering. Inga mängder ändrade.'
  if(a.focus)select(a.focus)
  $('wcCompare').textContent='Kontroll genomförd'
 }
 $('wcCompare').onclick=compare
 return {show,run,reset,draw,get current(){return active}}
})()
