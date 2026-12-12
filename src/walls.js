// One sheet/view per model. Plan coordinates and thicknesses in mm, areas in m².
// Read-only proposals: no registration or mutation of the reference engine.
const WallModel=(()=>{
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]], dot=(p,u)=>p[0]*u[0]+p[1]*u[1]
const add=(a,u,d)=>[a[0]+u[0]*d,a[1]+u[1]*d], norm=d=>Math.hypot(...d)
const nrm=u=>[-u[1],u[0]], cross=(a,b)=>a[0]*b[1]-a[1]*b[0]
const len=s=>norm(sub(s.b,s.a)), at=(w,t,y=0)=>add(add(w.a,w.u,t),w.n,y)
const loc=(w,p)=>[dot(sub(p,w.a),w.u),dot(sub(p,w.a),w.n)]
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
const unique=a=>[...new Set(a)], proximity=(w,p)=>{const [x,y]=loc(w,p);return Math.hypot(x-clamp(x,0,len(w)),y)}
function frame(a,b){
 let d=sub(b,a)
 if(d[0]<-.001||Math.abs(d[0])<=.001&&d[1]<0){[a,b]=[b,a];d=sub(b,a)}
 const u=d.map(x=>x/norm(d))
 return {a,b,u,n:nrm(u)}
}
function runs(spans){
 const out=[]
 for(const [x,y] of spans.sort((a,b)=>a[0]-b[0])){
  if(y<=x)continue
  const last=out.at(-1)
  if(last&&x<=last[1]+1e-5)last[1]=Math.max(last[1],y)
  else out.push([x,y])
 }
 return out
}
function intersect(a,b){
 const out=[]
 for(let i=0,j=0;i<a.length&&j<b.length;){
  const x=Math.max(a[i][0],b[j][0]),y=Math.min(a[i][1],b[j][1])
  if(y-x>=45)out.push([x,y])
  if(a[i][1]<b[j][1])i++;else j++
 }
 return out
}
function localLines(w,query,margin){
 const a=w.a,b=w.b
 const near=query([Math.min(a[0],b[0])-margin,Math.min(a[1],b[1])-margin,Math.max(a[0],b[0])+margin,Math.max(a[1],b[1])+margin])
 const faces=[],ends=[]
 for(const [p,q] of near){
  const [x,y]=loc(w,p),[X,Y]=loc(w,q)
  if(Math.abs(y-Y)<=5&&Math.abs(x-X)>=40)faces.push({p:(y+Y)/2,l:Math.min(x,X),r:Math.max(x,X)})
  if(Math.abs(x-X)<=8&&Math.abs(y-Y)>=30)ends.push({p:(x+X)/2,l:Math.min(y,Y),r:Math.max(y,Y)})
 }
 return {faces,ends}
}
function rawSpans(faces,y,tol=6){
 return runs(faces.filter(z=>Math.abs(z.p-y)<=tol).map(z=>[z.l,z.r]))
}
function groupSeeds(seeds){
 const groups=[]
 for(const s of seeds.slice().sort((a,b)=>b.th-a.th||len(b)-len(a))){
  const g=groups.find(w=>Math.abs(cross(w.u,s.u))<.003&&Math.abs(w.th-s.th)<=12&&
    [s.a,s.b].every(p=>Math.abs(loc(w,p)[1])<=8))
  if(g)g.seeds.push(s)
  else groups.push({...s,seeds:[s]})
 }
 return groups
}
function typeAt(w,labels,defs){
 const near=labels.filter(l=>proximity(w,l.p)<Math.min(450,w.th/2+200)&&loc(w,l.p)[0]>=0&&loc(w,l.p)[0]<=len(w))
 const codes=unique([...w.types,...near.map(l=>l.code)].filter(Boolean))
 if(codes.length>1)w.errors.push('Motstridiga vägglittera '+codes.join(', '))
 w.type=codes.length===1?codes[0]:''
 w.direct=near.some(l=>l.code===w.type)
 w.def=defs[w.type]
 if(w.def?.conflict)w.errors.push('Motstridiga väggdefinitioner')
 w.nominal=w.def?.th||null
 if(w.type&&!w.direct)w.sources.push(w.rawOnly?'Typ via råkontur':'Typförslag från referensmotorn')
 if(w.nominal&&Math.abs(w.nominal-w.th)>Math.max(6,w.nominal*.03))w.errors.push('Tjocklek avviker från väggregister')
}
function jamb(ends,x,half){
 return ends.some(z=>Math.abs(z.p-x)<=15&&z.l<=-half+12&&z.r>=half-12&&z.l>=-half-60&&z.r<=half+60)
}
function arcAt(w,l,r,arcs){
 return arcs.some(pair=>{
  const [a,b]=pair.map(p=>loc(w,p))
  return [[a,b],[b,a]].some(([p,q])=>Math.abs(Math.abs(q[1]-p[1])-(r-l))<35&&Math.abs(p[1])<=w.th/2+30&&
    (Math.abs(p[0]-l)<35&&Math.abs(q[0]-r)<35||Math.abs(p[0]-r)<35&&Math.abs(q[0]-l)<35))
 })
}
function opening(w,l,r,ctx){
 if(r-l<300||!(jamb(w.ends,l,w.th/2)&&jamb(w.ends,r,w.th/2)))return null
 const mid=(l+r)/2,arc=arcAt(w,l,r,ctx.arcs)
 const labels=ctx.openings.filter(o=>{
  const [x,y]=loc(w,o.p)
  return Math.abs(x-mid)<=Math.min(180,(r-l)*.2)&&Math.abs(y)<=w.th/2+300
 })
 const matches=labels.filter(o=>!o.conflict&&o.width>0&&Math.abs(o.width-(r-l))<=25)
 const frame=w.faces.filter(z=>Math.abs(z.p)<w.th/2-8&&Math.abs(z.l-l)<18&&Math.abs(z.r-r)<18)
 if(labels.some(o=>o.conflict)||unique(labels.map(o=>[o.code,o.width,o.height].join('|'))).length>1)return null
 const o=matches.find(h=>h.exact)||matches[0]
 if(!o&&!arc)return null
 if(labels.length&&!o&&labels[0].width)return null
 const kind=o?.kind||'Dörr'
 if(kind==='Fönster'&&arc)return null
 if(!arc&&!o?.exact&&!frame.length)return null
 if(o?.bridge&&o.type&&w.type&&o.type!==w.type)return null
 if(!o&&labels.some(h=>h.kind==='Fönster'))return null
 return {kind,label:o,code:o?.code||'Dörrbåge',width:o?.width||r-l,height:o?.height||null,
  a:at(w,l),b:at(w,r),p:at(w,mid),exact:!!(o?.exact&&o.height),source:[o?.source,arc?'båge':'',frame.length?'karm':'','två smygar'].filter(Boolean).join(' · ')}
}
function pieces(group,ctx){
 const xs=group.seeds.flatMap(s=>[loc(group,s.a)[0],loc(group,s.b)[0]])
 const start=Math.min(...xs),end=Math.max(...xs)
 const base={...group,a:at(group,start),b:at(group,end)}
 const {faces,ends}=localLines(base,group.seeds.every(s=>s.raw)&&ctx.rawQuery||ctx.query,base.th+50)
 // Filtered strokes establish the wall. Raw geometry can corroborate an
 // opening but cannot create a wall or supply either face of a pier.
 const raw=ctx.rawQuery?localLines(base,ctx.rawQuery,base.th+50):{faces,ends}
 base.faces=raw.faces;base.ends=raw.ends
 const buckets=new Map()
 for(const e of raw.ends){
  const key=Math.round(e.p)
  if(!buckets.has(key))buckets.set(key,[])
  buckets.get(key).push(e)
 }
 for(const [x,segments] of buckets){
  if(segments.length<2)continue
  for(const [l,r] of runs(segments.map(e=>[e.l,e.r])))if(jamb([{p:x,l,r}],x,base.th/2))base.ends.push({p:x,l,r})
 }
 const half=base.th/2
 const strips=[-half,half].map(y=>rawSpans(faces,y).map(([a,b])=>[Math.max(a,0),Math.min(b,end-start)]))
 const out=[]
 const seeds=group.seeds.map(s=>({s,l:loc(base,s.a)[0],r:loc(base,s.b)[0]}))
 const spans=[]
 for(const [x,y] of intersect(...strips)){
  const transitions=seeds.filter(a=>a.s.type&&a.r>x&&a.r<y&&seeds.some(b=>b.s.type&&a.s.type!==b.s.type&&Math.abs(a.r-b.l)<1))
  const points=[x,...unique(transitions.map(a=>a.r)).sort((a,b)=>a-b),y]
  for(let i=1;i<points.length;i++)spans.push([points[i-1],points[i]])
 }
 let last=null
 for(const [l,r] of spans){
  const owners=seeds.filter(t=>Math.min(t.r,r)-Math.max(t.l,l)>30)
  const pier=!owners.length&&r-l<=650&&last&&r>l
  if(!owners.length&&!pier){last=null;continue}
  const types=unique(owners.map(o=>o.s.type).filter(Boolean))
  const op=last&&opening(base,last.r,l,ctx)
  if(last&&l-last.r>=300&&!op&&ctx.openings.some(o=>{
   const [x,y]=loc(base,o.p)
   return x>last.r&&x<l&&Math.abs(y)<half+300
  }))last.unresolved=true
  if(op&&(!types.length||!last.types.length||types.every(t=>last.types.includes(t)))){
   if(pier&&!last.pending)last.rollback=[last.r,last.openings.length]
   last.r=r;last.openings.push(op);last.types=unique(last.types.concat(types));last.owners.push(...owners)
   last.pending=pier
  }else if(!pier){
   last={l,r,owners,types,openings:[],pending:false}
   out.push(last)
  }else last=null
 }
 return out.map(row=>{
  if(row.pending){
   row.r=row.rollback[0];row.openings.length=row.rollback[1];row.unresolved=true
  }
  const {l,r,owners,types,openings}=row
  const w={...frame(at(base,l),at(base,r)),th:base.th,types,openings,errors:[],notes:[],sources:['Två väggkonturer'],links:[],layers:[],joints:[],
   alternatives:unique(owners.map(t=>t.s.ref)),bounds:[0,r-l]}
  w.rawOnly=owners.every(t=>t.s.raw)
  w.rawSupport=unique(owners.filter(t=>t.s.raw).flatMap(t=>t.s.support))
  if(w.rawSupport.length)w.sources.push('PDF-konturer · '+w.rawSupport.join(', '))
  if(w.rawOnly)w.notes.push('Nytt konturförslag · kontrollera utbredning och typ')
  if(row.unresolved)w.notes.push('Öppning utan säker fortsättning')
  if(owners.some(t=>t.l<l-25||t.r>r+25))w.notes.push('Längdalternativ begränsat av konturer')
  if(owners.some(t=>t.s.hints>openings.length))w.notes.push('Öppningsförslag utan styrkt geometri')
  // A continuous sill may cross a window. Require both jambs and a
  // schedule plus a frame or swing before counting one inside solid strokes.
  for(const label of ctx.openings){
   const [x,y]=loc(base,label.p)
   if(!label.exact||!label.width||Math.abs(y)>half+300||x<=l||x>=r)continue
   const endsNear=t=>unique(base.ends.filter(z=>Math.abs(z.p-t)<50&&jamb([z],z.p,half)).map(z=>z.p))
   const a=endsNear(x-label.width/2),b=endsNear(x+label.width/2)
   if(a.length!==1||b.length!==1||a[0]<l||b[0]>r)continue
   const h=opening(base,a[0],b[0],ctx)
   if(h&&/karm|båge/.test(h.source)&&!w.openings.some(o=>norm(sub(o.p,h.p))<15))w.openings.push(h)
  }
  typeAt(w,ctx.labels,ctx.defs)
  return w
 })
}
// Positive physical overlap is never summed twice. Distinct parallel corridors remain separate.
function parallels(walls){
 const kept=[]
 for(const w of walls.sort((a,b)=>b.th-a.th||len(b)-len(a))){
  let absorbed=false
  for(const a of kept){
   if(Math.abs(cross(a.u,w.u))>.005)continue
   const [x,y]=loc(a,w.a),[X,Y]=loc(a,w.b)
   const left=Math.min(x,X),right=Math.max(x,X)
   if(Math.min(len(a),right)-Math.max(0,left)<=2||Math.max(Math.abs(y),Math.abs(Y))>=(w.th+a.th)/2-2)continue
   if(left>=-12&&right<=len(a)+12&&Math.abs(y)+w.th/2<=a.th/2+6&&(!w.type||a.type===w.type)){
    if(w.type===a.type&&Math.abs(w.th-a.th)<13&&Math.abs(y)<10)a.sources.push('Samma vägg · alternativ längd '+Math.round(len(w))+' mm')
    if(!w.rawOnly&&a.rawOnly){
     a.rawOnly=false
     a.notes.push('Möjligt materialskikt inom råkontur')
    }
    a.alternatives=unique(a.alternatives.concat(w.alternatives))
    if(w.openings.length&&w.openings.some(h=>!a.openings.some(o=>norm(sub(h.p,o.p))<15)))a.errors.push('Olika öppningar i överlappande förslag')
    absorbed=true;break
   }
   a.errors.push('Överlappande väggförslag');w.errors.push('Överlappande väggförslag')
  }
  if(!absorbed)kept.push(w)
 }
 return kept
}
function join(walls){
 for(let i=0;i<walls.length;i++)for(const b of walls.slice(i+1)){
  const a=walls[i],den=cross(a.u,b.u)
  if(Math.abs(den)<.05)continue
  const delta=sub(b.a,a.a),x=cross(delta,b.u)/den,y=cross(delta,a.u)/den
  if(x< -b.th/2-1||x>len(a)+b.th/2+1||y< -a.th/2-1||y>len(b)+a.th/2+1)continue
  const edge=(w,t)=>Math.min(t,len(w)-t)<=(w===a?b:a).th/2+2
  const A=edge(a,x),B=edge(b,y)
  const kind=A&&B?'Hörn':A||B?'T':'Kryss'
  a.joints.push({kind,x,other:b.id});b.joints.push({kind,x:y,other:a.id})
  if(a.errors.length||b.errors.length){
   a.notes.push('Osäker anslutning · inget automatavdrag');b.notes.push('Osäker anslutning · inget automatavdrag');continue
  }
  if(Math.abs(den)<.999){a.errors.push('Sned anslutning');b.errors.push('Sned anslutning');continue}
  // Through wall takes the junction. At a corner the thicker wall runs through.
  const priority=a.th-b.th||len(a)-len(b)||Math.abs(a.u[0])-Math.abs(b.u[0])||a.u[1]-b.u[1]
  const owner=A===B?(priority>=0?a:b):A?b:a
  const cut=owner===a?b:a,t=cut===a?x:y
  const interval=[clamp(t-owner.th/2,0,len(cut)),clamp(t+owner.th/2,0,len(cut))]
  if(interval[1]>interval[0])cut.cuts.push(interval)
  if(A===B){for(const w of [a,b])w.notes.push('Kontrollera genomgående skikt vid '+kind.toLowerCase())}
 }
}
function lengthAfter(a,b,cuts){
 return b-a-runs(cuts.map(([l,r])=>[Math.max(l,a),Math.min(r,b)])).reduce((sum,[l,r])=>sum+r-l,0)
}
function layerLengths(w,ctx){
 const {faces}=localLines(w,ctx.query,w.th+100)
 const rows=(w.def?.material||[]).map(name=>{
  const m=name.match(/^\s*(\d+(?:[.,]\d+)?)(?:\s*[x×]\s*(\d+))?\s*(?:mm\s*)?(?=[A-Za-zÅÄÖåäö])/i)
  return {name,th:Number((m?.[2]||m?.[1]||'0').replace(',','.'))}
 })
 if(!rows.length)return []
 // A stud and cavity insulation can share a depth only if the
 // register and measured thickness support that interpretation.
 const total=rows.reduce((a,b)=>a+b.th,0)
 const target=w.nominal||w.th
 const groups=[]
 for(let i=0;i<rows.length;i++){
  const a=rows[i],b=rows[i+1]
  const pair=b&&a.th===b.th&&[a,b].some(r=>/REGEL|STOMME/i.test(r.name))&&[a,b].some(r=>/ISOLERING|MINERALULL/i.test(r.name))
  if(pair&&total>target+5){groups.push([a,b]);i++}
  else groups.push([a])
 }
 const depth=groups.reduce((n,g)=>n+g[0].th,0)
 const exact=rows.every(r=>r.th>0)&&Math.abs(depth-w.th)<=5&&Math.abs(depth-target)<=5
 if(!exact)w.sources.push('Skiktföljd eller total tjocklek behöver kontrolleras')
 if(exact&&groups.length<rows.length)w.sources.push('Regel och isolering i gemensamt djup enligt tjocklekskontroll')
 function ranges(offset){
  const spans=rawSpans(faces,offset,4).filter(([a,b])=>a<len(w)&&b>0)
  if(!spans.length)return null
  const [a,b]=[spans[0][0],spans.at(-1)[1]]
  if(Math.abs(a)>w.th||Math.abs(b-len(w))>w.th)return null
  for(let i=1;i<spans.length;i++){
   const l=spans[i-1][1],r=spans[i][0]
   if(!w.openings.some(o=>Math.abs(loc(w,o.a)[0]-l)<20&&Math.abs(loc(w,o.b)[0]-r)<20))return null
  }
  return [a,b]
 }
 function build(sign){
  let y=-w.th/2*sign
  return groups.flatMap((group,i)=>{
   const row=group[0]
   const a=exact&&ranges(y);y+=sign*row.th
   const b=exact&&ranges(y)
   if(!a||!b)return group.map(r=>({...r,level:i+1,length:null}))
   // Mean of boundary lengths gives the centre length for linear mitres.
   const length=(lengthAfter(...a,w.cuts)+lengthAfter(...b,w.cuts))/2
   return group.map(r=>({...r,level:i+1,length,edges:[a,b]}))
  })
 }
 const f=build(1),r=build(-1),score=a=>a.filter(x=>x.length>0).length
 if(score(f)!==score(r))return score(f)>score(r)?f:r
 return f.map((a,i)=>a.length===r[i].length?a:{...a,length:null})
}
function evidence(w,ctx){
 const L=len(w),matches=[]
 for(const c of ctx.chains){
  const points=c.points.map(p=>loc(w,p)),first=points[0],last=points.at(-1)
  if(Math.abs(first[1]-last[1])>5||Math.abs(first[1])>1500)continue
  const ends=[first[0],last[0]].sort((a,b)=>a-b)
  if(Math.abs(ends[0])>12||Math.abs(ends[1]-L)>12)continue
  const reaches=x=>c.helpers.some(h=>{
   const [a,b]=h.map(p=>loc(w,p))
   return Math.max(Math.abs(x-a[0]),Math.abs(x-b[0]))<15&&Math.min(a[1],b[1])<=w.th/2+30&&Math.max(a[1],b[1])>=-w.th/2-30
  })
  if(reaches(0)&&reaches(L))matches.push(c.totalMm)
 }
 if(unique(matches).length>1||matches.some(v=>Math.abs(v-L)>Math.max(15,L*.02)))w.errors.push('Motstridiga måttkedjor')
 w.exact=matches.length&&unique(matches).length===1?matches[0]:null
 if(w.exact)w.sources.push('Verifierad måttkedja '+w.exact+' mm')
 for(const axis of ctx.axes){
  const [[x,y],[X,Y]]=axis.line.map(p=>loc(w,p))
  if(Math.abs(x-X)<10&&Math.min(Math.abs(x),Math.abs(x-L))<12&&Math.min(y,Y)<=0&&Math.max(y,Y)>=0)w.sources.push('Stomaxel '+axis.label)
 }
 if(w.def?.source)w.sources.push(w.def.source)
 if(w.direct)w.sources.push('Närliggande vägglittera')
 if(w.alternatives.length>1)w.sources.push('Referensförslag '+w.alternatives.join(', '))
}
function quantity(w,height){
 let doors=0,windows=0,unknown=false
 const seen=[]
 for(const o of w.openings){
  const x=loc(w,o.p)[0]
  if(seen.some(q=>Math.abs(q.x-x)<5&&q.o.width===o.width&&q.o.height===o.height&&o.kind===q.o.kind))continue
  if(seen.some(q=>Math.abs(q.x-x)<(q.o.width+o.width)/2-1)||x<o.width/2-1||x+o.width/2>len(w)+1||
    w.cuts.some(([a,b])=>x+o.width/2>a&&x-o.width/2<b))w.errors.push('Överlappande öppning eller anslutning')
  seen.push({x,o})
  if(!o.exact||!(o.height>0)){unknown=true;continue}
  if(o.height>height||!(o.width>0))w.errors.push('Orimligt öppningsmått')
  if(o.kind==='Dörr')doors+=o.height*o.width/1e6
  else windows+=o.height*o.width/1e6
 }
 const length=lengthAfter(0,len(w),w.cuts)+(w.exact||len(w))-len(w)
 const gross=length*height/1e6
 if(!(gross>doors+windows))w.errors.push('Orimlig nettoarea')
 if(unknown)w.notes.push('Ofullständiga öppningsmått')
 return {length:length/1000,height:height/1000,gross,doors,windows,net:w.incomplete||unknown||w.errors.length?null:gross-doors-windows}
}
function identify(ctx){
 const valid=ctx.seeds.filter(s=>!s.risk&&len(s)>=45&&s.th>0).map(s=>({...s,...frame(s.a,s.b)}))
 const walls=parallels(groupSeeds(valid).flatMap(g=>pieces(g,ctx)))
 const sorted=walls.sort((a,b)=>a.a[1]-b.a[1]||a.a[0]-b.a[0]||a.th-b.th)
 for(const [i,w] of sorted.entries()){
  w.id=ctx.id+'-V'+String(i+1).padStart(3,'0');w.cuts=[]
  evidence(w,ctx)
  if(!ctx.verified)w.notes.push('Skala ej styrkt')
  if(ctx.registered?.(w))w.notes.push('Överlapp med registrerad vägg på samma sida')
  if(ctx.blocked?.(w))w.errors.push('Måttkonflikt')
  if(!w.type||!w.nominal)w.notes.push('Ofullständig typdefinition')
  w.candidates=[]
  for(const o of ctx.openings){
   const [x,y]=loc(w,o.p)
   if(x>0&&x<len(w)&&Math.abs(y)<=w.th/2+200&&!w.openings.some(h=>norm(sub(h.p,o.p))<350)){w.candidates.push(o);w.notes.push('Öppning att kontrollera')}
  }
 }
 // One physical opening may only belong to one wall, even in parallel corridors.
 const used=new Map()
 for(const w of sorted)for(const h of w.openings){
  if(!h.label)continue
  const other=used.get(h.label)
  if(other&&other!==w){
   other.errors.push('Öppning har flera möjliga väggar')
   w.errors.push('Öppning har flera möjliga väggar')
  }
  used.set(h.label,w)
 }
 join(sorted)
 for(const w of sorted){
  w.nodes=[]
  for(const j of w.joints){
   let node=w.nodes.find(n=>Math.abs(n.x-j.x)<=10)
   if(!node){node={x:j.x,kinds:[],ids:[]};w.nodes.push(node)}
   node.ids.push(j.other);node.kinds=unique([...node.kinds,j.kind])
  }
  w.adjustments=runs(w.cuts.slice())
  if(w.notes.some(n=>n.includes('Öppning')))w.incomplete=true
  w.q=quantity(w,ctx.height)
  w.layers=layerLengths(w,ctx)
  w.notes=unique(w.notes);w.errors=unique(w.errors)
  w.state=w.errors.length?'conflict':w.notes.length?'uncertain':w.exact&&w.direct?'verified':'likely'
  w.group=/^YV/.test(w.type)?'Yttervägg':/^IV/.test(w.type)?'Innervägg':'Oklassad'
 }
 return sorted
}
function totals(walls,recipes,quantityFn,draft){
 const layersByName=new Map()
 const types=new Map(),materials=new Map(),seen=new Set(),omitted=[]
 for(const w of walls){
  if(seen.has(w.id)||w.state==='conflict'||w.state==='uncertain'||w.q.net==null)continue
  seen.add(w.id)
  const key=w.type||'Okänd',t=types.get(key)||{type:key,count:0,length:0,gross:0,doors:0,windows:0,net:0}
  t.count++
  for(const k of ['length','gross','doors','windows','net'])t[k]+=w.q[k]
  types.set(key,t)
  const norm=s=>s.toLowerCase().replace(/(\d),(?=\d)/g,'$1.').replace(/(\d)\s*mm\b/g,'$1').replace(/(\d)\s*[x×]\s*(?=\d)/g,'$1×').replace(/\s+/g,' ').trim()
  for(const l of w.layers){
   if(!(l.length>0))continue
   const k=norm(l.name)
   const sum=layersByName.get(k)||{name:l.name,length:0,gross:0,net:0}
   const area=l.length*w.q.height/1000
   if(area<w.q.windows+w.q.doors){omitted.push(w.id+' '+l.name);continue}
   sum.length+=l.length/1000;sum.gross+=area;sum.net+=area-w.q.windows-w.q.doors
   layersByName.set(k,sum)
  }
  for(const r of recipes.filter(r=>w.type&&r.type===w.type)){
   const layers=w.layers.filter(l=>norm(l.name)===norm(r.material)||draft?.(w.type,[l.name]).some(d=>norm(d.material)===norm(r.material)))
   const length=layers.length===1&&layers[0].length>0?layers[0].length/1000:null
   if(!(Number(r.factor)>0)||!length&&(w.joints.length||w.layers.length)){omitted.push(w.id+' '+r.material);continue}
   const gross=length?length*w.q.height:w.q.gross
   const net=gross-w.q.windows-w.q.doors
   if(net<0){omitted.push(w.id+' '+r.material);continue}
   const value=quantityFn(r,{...w.q,length:length||w.q.length,gross,net})
   if(!Number.isFinite(value)||value<0){omitted.push(w.id+' '+r.material);continue}
   const k=norm(r.material)+'|'+r.unit
   const a=materials.get(k)||{name:r.material,unit:r.unit,base:0,total:0}
   a.base+=value;a.total+=value*(1+Number(r.spill||0)/100);materials.set(k,a)
  }
 }
 return {layers:[...layersByName.values()],types:[...types.values()],materials:[...materials.values()],omitted}
}
return {identify,totals,quantity,proximity,loc,at}
})()
if(typeof module!=='undefined')module.exports=WallModel
