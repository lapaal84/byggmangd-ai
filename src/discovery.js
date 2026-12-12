// All plan coordinates in mm. Keep observations even when no host survives.
const Discovery=(()=>{
 const version='0.5.16.2'
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]
 const dist=(a,b)=>Math.hypot(...sub(a,b)),mid=(a,b)=>a.map((x,i)=>(x+b[i])/2)
 const pt=(o,u,d)=>o.map((v,i)=>v+u[i]*d)
 const segment=(a,b,p)=>{
  const d=sub(b,a),t=dot(sub(p,a),d)/(dot(d,d)||1)
  return dist(p,pt(a,d,Math.max(0,Math.min(1,t))))
 }
 function discover(ctx,lines,min,max){
  const bands=new Map(),seeds=[],gaps=[],probes=[],marks=ctx.openings
  const hints=marks.map(o=>({...o,leaders:[]}))
  let truncated=false,examined=0
  for(const h of hints){
   const [x,y]=h.p
   for(const [a,b] of ctx.rawQuery([x-170,y-170,x+170,y+170])){
    const d=dist(a,b)
    if(d>=150&&d<=2400&&Math.min(dist(a,h.p),dist(b,h.p))<125)
     h.leaders.push(dist(a,h.p)<dist(b,h.p)?b:a)
   }
  }
  for(const [a,b] of lines){
   if(dist(a,b)<45)continue
   const angle=(Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])*1800/Math.PI)+1800)%1800
   if(!bands.has(angle))bands.set(angle,[])
   bands.get(angle).push([a,b])
  }
  // Sweep parallel faces. Density and evidence checks prevent hatch-only seeds.
  for(const [angle,rows] of bands){
   const rad=angle*Math.PI/1800,u=[Math.cos(rad),Math.sin(rad)],v=[-u[1],u[0]]
   const at=(x,y)=>[x*u[0]+y*v[0],x*u[1]+y*v[1]]
   const rails=[]
   for(const [a,b] of rows){
    const y=dot(mid(a,b),v),l=dot(a,u),r=dot(b,u)
    rails.push({y,l:Math.min(l,r),r:Math.max(l,r)})
   }
   rails.sort((a,b)=>a.y-b.y)
   const pairs=new Map()
   for(let i=0;i<rails.length;i++){
    const a=rails[i]
    if(examined>50000)break
    for(let j=i+1;j<rails.length;j++){
     const b=rails[j],th=b.y-a.y
     if(th>max)break
     if(j-i>180){truncated=true;break}
     const l=Math.max(a.l,b.l),r=Math.min(a.r,b.r)
     if(th<min||r-l<45)continue
     if(++examined>50000){truncated=true;break}
     const key=Math.round(a.y/4)+'/'+Math.round(b.y/4)
     if(!pairs.has(key))pairs.set(key,{y:(a.y+b.y)/2,th,parts:[]})
     pairs.get(key).parts.push([l,r])
    }
   }
   for(const {y,th,parts} of pairs.values()){
    const spans=[]
    for(const [l,r] of parts.sort((a,b)=>a[0]-b[0])){
     const last=spans.at(-1)
     if(last&&l<=last[1]+.01)last[1]=Math.max(last[1],r)
     else spans.push([l,r])
    }
    const position=x=>at(x,y)
    const close=p=>Math.abs(dot(p,v)-y)<=th/2+300
    const types=ctx.labels.filter(t=>close(t.p)&&ctx.defs[t.code]?.th&&
      !ctx.defs[t.code].conflict&&Math.abs(ctx.defs[t.code].th-th)<=Math.max(6,th*.03))
    const local=hints.filter(h=>close(h.p)||h.leaders.some(close))
    const arcs=ctx.arcs.filter(ab=>ab.some(close))
    if(!types.length&&!local.length&&!arcs.length&&!ctx.chains.length&&spans.length<2)continue
    const supported=new Set()
    for(let i=1;i<spans.length;i++){
     const l=spans[i-1][1],r=spans[i][0],width=r-l
     if(width<300||width>4800)continue
     const a=position(l),b=position(r),p=mid(a,b)
     const near=local.filter(h=>dist(h.p,p)<Math.max(600,width*.55)||h.leaders.some(q=>dist(q,p)<160))
     const arc=arcs.some(ab=>ab.some(q=>Math.min(dist(q,a),dist(q,b))<th/2+60)&&Math.abs(dist(...ab)/Math.SQRT2-width)<40)
     if(!near.length&&!arc&&!types.length&&spans.length>30)continue
     if(probes.length>=1500){truncated=true;break}
     const box=[Math.min(a[0],b[0])-th,Math.min(a[1],b[1])-th,Math.max(a[0],b[0])+th,Math.max(a[1],b[1])+th]
     const raw=ctx.rawQuery(box)
     const jamb=x=>raw.some(([s,t])=>Math.max(Math.abs(dot(s,u)-x),Math.abs(dot(t,u)-x))<=15&&
       Math.abs(dot(mid(s,t),v)-y)<30&&Math.abs(dist(s,t)-th)<45)
     const left=jamb(l),right=jamb(r)
     const leaf=raw.some(([s,t])=>Math.min(...[s,t].flatMap(q=>[dist(q,a),dist(q,b)]))<th/2+25&&
       Math.abs(dist(s,t)-width)<35&&Math.abs(dot(sub(s,t),u))<30)
     const frame=raw.some(([s,t])=>Math.abs(dot(mid(s,t),v)-y)<th/2-8&&
       Math.abs(dot(mid(s,t),u)-(l+r)/2)<15&&Math.abs(Math.abs(dot(sub(s,t),u))-width)<25)
     if(!near.length&&!arc&&!(left&&right&&(frame||leaf)))continue
     const sources=['Väggavbrott',left&&'första smyg',right&&'andra smyg',leaf&&'dörrblad',arc&&'dörrbåge',frame&&'karm'].filter(Boolean)
     const failures=[]
     if(!left)failures.push('Saknad första smyg')
     if(!right)failures.push('Saknad andra smyg')
     if(!arc&&!frame&&!leaf)failures.push('Saknad dörrbåge, dörrblad och karm')
     const g={a,b,p,width,th,kind:arc||leaf?'Dörr':frame?'Fönster':'Öppning',sources,failures,near:[],left,right}
     probes.push(g)
     for(const h of near){
      const leader=h.leaders.some(q=>dist(q,p)<160)
      const centered=Math.abs(dot(h.p,u)-(l+r)/2)<=Math.min(180,width*.2)&&close(h.p)
      const reasons=failures.filter(x=>!x.includes('dörrbåge')||!h.exact)
      if(h.conflict)reasons.push('Motstridig förteckning')
      if(h.width&&Math.abs(width-h.width)>25)reasons.push('Avvikande dimension '+Math.round(width)+' mm')
      if(!leader&&!centered)reasons.push('Förskjuten littera utan styrkt hänvisningslinje')
      if((arc||leaf)&&h.kind==='Fönster')reasons.push('Dörrgeometri vid fönsterlittera')
      const trial={h,g,leader,reasons}
      g.near.push(trial)
      ;(h.trials??=[]).push(trial)
     }
     if(left&&right&&(arc||frame&&leaf||g.near.some(t=>!t.reasons.length&&t.h.exact))){
      supported.add(i-1);supported.add(i)
     }
    }
    for(const [i,[l,r]] of spans.entries()){
     const a=position(l),b=position(r)
     const codes=[...new Set(types.filter(t=>segment(a,b,t.p)<th/2+180).map(t=>t.code))]
     const chain=ctx.chains.some(c=>[c.points[0],c.points.at(-1)].every(p=>close(p))&&
       Math.abs(c.totalMm-(r-l))<12&&[a,b].every(q=>c.helpers.some(h=>segment(...h,q)<th/2+20)))
     const axis=ctx.axes.some(t=>[a,b].some(q=>segment(...t.line,q)<15))
     if(!supported.has(i)&&!(codes.length===1&&r-l>=350)&&!(chain&&axis))continue
     const type=codes.length===1?codes[0]:''
     if(ctx.seeds.some(s=>!s.risk&&Math.abs(s.th-th)<12&&[a,b].every(q=>segment(s.a,s.b,q)<9)))continue
     if(ctx.seeds.some(s=>s.risk&&[a,b].every(q=>segment(s.a,s.b,q)<12)))continue
     if(seeds.length>=400){truncated=true;break}
     seeds.push({a,b,th,type,raw:true,ref:'PDF'+(seeds.length+1),support:[type&&'Typ och tjocklek',chain&&'Måttkedja',axis&&'Stomaxel',supported.has(i)&&'Öppningsgeometri'].filter(Boolean)})
    }
   }
  }
  const aligned=[]
  for(const h of hints){
   const valid=(h.trials||[]).filter(t=>!t.reasons.length)
   if(valid.length===1&&valid[0].leader&&dist(h.p,valid[0].g.p)>180){
    const {trials,leaders,...label}=h
    aligned.push({...label,p:valid[0].g.p,source:'Hänvisningslinje · '+(h.source||'plan')})
   }
  }
  for(const g of probes){
   // A leaf and frame may support a door without a label, never its height.
   if(!g.near.length&&g.left&&g.right&&g.sources.includes('dörrblad')&&g.sources.includes('karm'))
    aligned.push({code:'Dörrblad',kind:'Dörr',width:g.width,p:g.p,exact:false,source:'Blad och karm'})

   if(gaps.some(q=>dist(q.p,g.p)<15&&Math.abs(q.width-g.width)<15&&Math.abs(q.th-g.th)<10))continue
   gaps.push(g)
  }
  return {seeds,hints,gaps,aligned,truncated}
 }
 function reconcile(found,walls){
  const list=[]
  for(const w of walls)for(const o of w.openings){
   const existing=list.find(c=>dist(c.p,o.p)<15&&Math.abs(c.width-o.width)<25)
   if(existing){existing.hosts.push(w);existing.exact=false;existing.reasons.push('Konkurrerande väggkoppling');continue}
   list.push({...o,geometry:true,hosts:[w],reasons:[...w.errors,...(!o.exact?[o.height?'Ej styrkt öppningsmått':'Saknad öppningshöjd']:[])],exact:o.exact&&!w.errors.length})
  }
  for(const g of found.gaps){
   if(list.some(o=>dist(o.p,g.p)<20&&Math.abs(o.width-g.width)<=25))continue
   const near=g.near.map(t=>t.h)
   list.push({...g,geometry:true,hosts:[],source:g.sources.join(' · '),code:[...new Set(near.map(h=>h.code))].join('/'),
    height:near.length===1?near[0].height:null,reasons:[...g.failures,...(!near.some(h=>h.height)?["Saknad öppningshöjd"]:[]),...new Set(g.near.flatMap(t=>t.reasons)),'Otillräckligt stöd för väggens fortsättning']})
  }
  for(const h of found.hints){
   const choices=(h.trials||[]).map(t=>Math.round(t.g.width)+' mm vid '+t.g.p.map(Math.round).join(', ')+' · '+(t.reasons.join(', ')||'geometriskt stöd'))
   const match=list.filter(o=>o.code?.split('/').includes(h.code)&&(dist(o.p,h.p)<260||h.trials?.some(t=>dist(t.g.p,o.p)<20)))
   if(match.length===1){match[0].trials=choices;continue}
   list.push({...h,geometry:false,hosts:[],exact:false,trials:choices,reasons:[match.length?'Konkurrerande väggkoppling':'Saknad geometrisk öppning',
    ...(!h.height?['Saknad öppningshöjd']:[]),...(h.conflict?['Motstridig öppningsförteckning']:[])]})
  }
  return list.map((o,i)=>({...o,id:'Ö'+(i+1),status:o.hosts.length===1?o.exact?'Styrkta mått':'Kopplad, kontroll krävs':'Ej entydigt kopplad'}))
 }
 // Elevation rectangles are proposals in mm. Never add them to a quantity.
 function project(rects,walls,meta){
  const proposals=[],seen=new Set(),fits=[]
   if(meta.scale&&!meta.mismatch)for(const w of walls){
    if(w.group!=='Yttervägg')continue
    const L=dist(w.a,w.b),u=sub(w.b,w.a).map(x=>x/L)
    const anchors=[]
    if(meta.corners&&Math.abs(meta.corners[1]-meta.corners[0]-L)<60)
     for(const sign of [1,-1])anchors.push({sign,base:sign===1?-meta.corners[0]:meta.corners[1],via:'Fasadhörn och vägglängd'})
    const axes=(meta.axes||[]).filter(a=>w.grid?.some(h=>h.name===a.name)).slice(0,40)
    for(const a of axes)for(const b of axes){
     if(a.x>=b.x||a.name===b.name)continue
     const A=w.grid?.find(h=>h.name===a.name),B=w.grid?.find(h=>h.name===b.name)
     if(!A||!B||Math.abs(Math.abs(A.x-B.x)-(b.x-a.x))>35)continue
     const sign=Math.sign(B.x-A.x)
     anchors.push({sign,base:A.x-sign*a.x,via:'Stomaxlar '+a.name+' och '+b.name})
    }
    const pairs=[]
    pairsLoop:for(const h of w.openings)for(const q of rects){
     if(Math.abs(q.w-h.width)>70||h.height&&Math.abs(q.h-h.height)>70)continue
     pairs.push({x:dot(sub(h.p,w.a),u),q})
     if(pairs.length>=80)break pairsLoop
    }
    for(const a of pairs.slice(0,80))for(const b of pairs.slice(0,80)){
     if(a.x>=b.x||a.q===b.q||Math.abs(b.x-a.x-Math.abs(b.q.x-a.q.x))>55)continue
     const sign=Math.sign(b.q.x-a.q.x)
     anchors.push({sign,base:a.x-sign*a.q.x,via:'Inbördes avstånd och dimensioner'})
    }

    const unique=new Map()
    for(const t of anchors)unique.set(t.sign+'|'+Math.round(t.base/10),t)
    if(unique.size)fits.push({w,L,u,anchors:[...unique.values()].slice(0,60),limited:unique.size>60||pairs.length>=80})
   }
  for(const r of rects){
   const choices=[]
   const reasons=[]
   if(!meta.scale)reasons.push('Skalstock ej verifierad')
   if(!meta.direction)reasons.push('Saknad fasadriktning')
   if(!meta.building)reasons.push('Saknad byggnadskoppling')
   if(!meta.level)reasons.push('Saknad våningskoppling')
   if(meta.mismatch)reasons.push('Annan byggnad eller våning')
   const kind=r.kind||(r.h>=1900&&r.h<=2700?'Möjlig dörr':'Möjligt fönster')
   for(const {w,L,u,anchors,limited} of fits){
    if(choices.length>=30)break
    if(limited)reasons.push('Begränsat urval av många fasadalternativ')
    for(const {sign,base,via} of anchors){
     if(choices.length>=30){reasons.push('Fler än 30 lägen möjliga');break}
     const x=base+sign*r.x
     if(x<r.w/2-20||x>L-r.w/2+20)continue
     const key=w.id+'|'+r.x+'|'+r.bottom+'|'+r.w+'|'+r.h+'|'+Math.round(x/10)+'|'+sign
     if(seen.has(key))continue
     seen.add(key)
     const p=pt(w.a,u,x)
     const match=w.openings.find(o=>dist(o.p,p)<80)
     choices.push({id:w.id,p,sign,via,known:!!match,conflict:!!match&&(Math.abs(match.width-r.w)>70||match.height&&Math.abs(match.height-r.h)>70)})
    }
   }
   if(meta.direction)reasons.push("Fasadriktning "+meta.direction+" · kontrollera planens nordriktning")
   if(!choices.length)reasons.push('Otillräcklig fasadkoppling · saknar passande hörn, axelpar eller öppningsmönster')
   if(choices.length>1)reasons.push('Konkurrerande väggkoppling eller spegling')
   if(choices.some(c=>c.conflict))reasons.push('Avvikande dimension mot plan')
   proposals.push({kind,width:r.w,height:r.h,x:r.x,source:meta.source,direction:meta.direction,choices,reasons,
    status:'Fasadförslag · inget avdrag',level:meta.level})
  }
  return proposals
 }
 return {version,project,discover,reconcile,dist,segment}
})()
if(typeof module!=='undefined')module.exports=Discovery
