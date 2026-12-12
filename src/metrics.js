// Coordinates are viewport pixels until converted to millimetres.
const Metrics=(()=>{
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 dist=(a,b)=>Math.hypot(...sub(a,b)), normal=u=>[-u[1],u[0]],
 unit=d=>d.map(x=>x/Math.hypot(...d)), move=(p,u,t)=>p.map((x,i)=>x+t*u[i]),
 box=pts=>pts.reduce(([l,t,r,b],[x,y])=>[Math.min(l,x),Math.min(t,y),Math.max(r,x),Math.max(b,y)],[Infinity,Infinity,-Infinity,-Infinity]),
 inside=([l,t,r,b],[x,y])=>x>=l&&x<=r&&y>=t&&y<=b,
 overlap=([l,t,r,b],[x,y,X,Y])=>r>=x&&b>=y&&l<=X&&t<=Y,
 pad=([l,t,r,b],d)=>[l-d,t-d,r+d,b+d]
function index(lines,size=64){
 const cells=new Map(),big=[]
 function visit(b,fn){
  const [l,t,r,h]=b.map(x=>Math.floor(x/size))
  if((r-l+1)*(h-t+1)>256)return false
  for(let i=l;i<=r;i++)for(let j=t;j<=h;j++)fn(i+','+j)
  return true
 }
 for(const s of lines){
  if(!visit(box(s),k=>{if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s)}))big.push(s)
 }
 return b=>{
  const hits=new Set(big)
  return (visit(b,k=>cells.get(k)?.forEach(s=>hits.add(s)))?[...hits]:lines).filter(s=>overlap(box(s),b))
 }
}
function textItems(items,v){
 return items.filter(t=>t.str?.trim()&&t.transform).map(t=>{
  const [a,b,c,d,x,y]=t.transform,p=v.convertToViewportPoint(x,y)
  const u=unit(sub(v.convertToViewportPoint(x+a,y+b),p))
  return {s:t.str.trim(),p:move(move(p,u,t.width*v.scale/2),sub(v.convertToViewportPoint(x+c,y+d),p),.35),u}
 })
}
// ISO 216 dimensions in mm. Match both sides, irrespective of PDF rotation.
function paperScales(text,v,mm){
 const sizes=[[841,1189],[594,841],[420,594],[297,420],[210,297],[148,210],[105,148]]
 const sides=[v.width*mm,v.height*mm].sort((a,b)=>a-b)
 const paper=sizes.findIndex(pair=>pair.every((n,i)=>Math.abs(n-sides[i])<n*.015))
 const labels=text.filter(t=>/^A[0-6]$/i.test(t.s))
 const all=[]
 for(const t of text){
  const matches=[...t.s.matchAll(/\b1\s*:\s*(\d+(?:[.,]\d+)?)/g)]
  for(const [i,m] of matches.entries()){
   const before=t.s.slice(i?matches[i-1].index+matches[i-1][0].length:0,m.index)
   const inline=before.match(/\bA([0-6])\s*[\s:()/=-]*$/i)||t.s.slice(m.index+m[0].length,matches[i+1]?.index).match(/^\s*\(?A([0-6])\b/i)
   const adjacent=labels.filter(l=>dist(l.p,t.p)<90*v.scale&&Math.abs(dot(sub(l.p,t.p),normal(t.u)))<5*v.scale).sort((a,b)=>dist(a.p,t.p)-dist(b.p,t.p))
   const format=inline?+inline[1]:adjacent.length?+adjacent[0].s[1]:null
   const scale=Number(m[1].replace(',','.'))
   if(scale>0)all.push({...t,scale,format})
  }
 }
 const formats=all.filter(t=>t.format!==null&&all.some(r=>r.format!==null&&r.format!==t.format&&dist(t.p,r.p)<180*v.scale))
 const primary=formats.filter(t=>t.format===paper)
 const alternatives=formats.filter(t=>t.format!==paper&&primary.some(r=>dist(r.p,t.p)<180*v.scale&&Math.abs(t.scale/r.scale/Math.pow(2,(t.format-paper)/2)-1)<.02))
 const tags=all.filter(t=>!alternatives.includes(t)&&!primary.includes(t))
 // A title block is a page default, never an additional detail frame.
 for(const t of primary)if(!tags.some(r=>r.scale===t.scale))tags.push({...t,pageDefault:true})
 return {tags,formats,paper,alternatives}
}
function axesFor(local,rings,near,k){
 const axes=[],symbols=[]
 for(const t of local){
  const label=t.s.replace(/\s+/g,'').toUpperCase()
  if(!/^(?:[A-ZÅÄÖ]{1,2}\d{0,3}|\d{1,2}[A-Z]?)$/.test(label))continue
  const b=rings.find(b=>inside(b,t.p))
  const p=b?[(b[0]+b[2])/2,(b[1]+b[3])/2]:t.p
  if(b)symbols.push({label,p})
  const hits=near(t,25).filter(s=>(b||s.style?.dash?.length)&&dist(...s)>60*k&&Math.min(...s.map(q=>dist(q,p)))<25*k&&Math.abs(dot(sub(p,s[0]),normal(unit(sub(s[1],s[0])))))<3*k)
  if(hits.length===1)axes.push({label,line:hits[0],ring:!!b})
 }
 for(const a of symbols){
  const same=symbols.filter(b=>b.label===a.label&&dist(a.p,b.p)>60*k)
  if(same.length!==1)continue
  const b=same[0],length=dist(a.p,b.p),u=unit(sub(b.p,a.p))
  const segments=near(a,length/k).filter(s=>dist(...s)>k&&s.every(p=>{
   const d=sub(p,a.p)
   return Math.abs(dot(d,normal(u)))<2*k&&dot(d,u)>0&&dot(d,u)<length
  }))
  if(segments.length>=2&&segments.reduce((n,s)=>n+dist(...s),0)>.2*length)
   axes.unshift({label:a.label,line:[a.p,b.p],ring:true})
 }
 return axes.filter((a,i)=>!axes.slice(0,i).some(b=>b.label===a.label&&a.line.every(p=>Math.abs(dot(sub(p,b.line[0]),normal(unit(sub(b.line[1],b.line[0])))))<3*k)))
}
function scaleBar(t,s,ticks,local,mm,k){
 if(ticks.length<3)return
 const u=unit(sub(s[1],s[0])),x=dot(sub(t.p,s[0]),u)
 const start=ticks.find(r=>Math.abs(r.q-x)<4*k)
 if(!start)return
 const marks=[]
 for(const r of local){
  if(!/^\d+(?:[.,]\d+)?\s*(m|meter)?$/i.test(r.s))continue
  const q=dot(sub(r.p,s[0]),u)
  if(Math.abs(dot(sub(r.p,t.p),normal(u)))>4*k)continue
  const tick=ticks.find(h=>Math.abs(h.q-q)<4*k)
  if(tick&&!marks.some(m=>m.tick===tick))marks.push({tick,r,value:parseFloat(r.s.replace(',','.'))})
 }
 marks.sort((a,b)=>a.value-b.value)
 const end=marks.at(-1)
 if(marks.length<3||!end.value||marks[0].tick!==start)return
 if(!/m(eter)?$/i.test(end.r.s)&&!local.some(r=>/^(m|meter)$/i.test(r.s)&&dist(r.p,end.r.p)<40*k))return
 const width=end.tick.q-start.q
 if(Math.abs(width)<10*k||marks.some(m=>Math.abs(m.value/end.value-(m.tick.q-start.q)/width)>.02))return
 return {ratio:end.value*1000/(Math.abs(width)*mm),line:s,value:end.value}
}
const agrees=(a,b)=>Math.abs(a/b-1)<=.02
function consensus(dims,k){
 // Only one vote per geometrical span. A total and its parts are dependent.
 const votes=[]
 for(const d of dims){
  if(d.ambiguous||d.bad||d.kind==='totalmått')continue
  if(!votes.some(r=>Math.abs(dot(r.u,d.u))>.999&&[r.a,r.b].every(p=>[d.a,d.b].some(q=>Math.abs(dot(sub(p,q),d.u))<k))))votes.push(d)
 }
 const ratios=votes.map(d=>d.ratio).sort((a,b)=>a-b)
 const clusters=ratios.map(x=>ratios.filter(r=>agrees(r,x))).sort((a,b)=>b.length-a.length)
 const best=clusters[0]||[],median=best[Math.floor(best.length/2)]
 return {count:best.length,total:votes.length,ratio:best.length>=3&&best.length>votes.length/2?median:null,
  rival:clusters.some(c=>c.length>=3&&!agrees(c[0],median)&&!agrees(c.at(-1),median))}
}
function blocked(w,points){
 return !w||w.conflict||points.some(p=>!inside(w.bounds,p))||w.zones.some(b=>overlap(b,box(points)))
}
function analyze(lines,paths,text,v){
 const k=v.scale,mm=.0254*1000/72/k,query=index(lines,48*k)
 const frames=[],rings=[]
 for(const path of paths){
  const pts=path.commands.flatMap(c=>c.slice(1)),b=box(pts)
  if(path.commands.filter(c=>c[0]==='C').length>=3&&b[2]-b[0]<50*k&&b[3]-b[1]<50*k)rings.push(b)
  if(path.stroke&&pts.length===5&&dist(pts[0],pts[4])<k&&b[2]-b[0]>80*k&&b[3]-b[1]>80*k&&pts.every(([x,y])=>(x===b[0]||x===b[2])&&(y===b[1]||y===b[3])))frames.push(b)
 }
 const {tags,formats,paper,alternatives}=paperScales(text,v,mm)
 const page=[0,0,v.width,v.height],views=[]
 const area=b=>(b[2]-b[0])*(b[3]-b[1])
 frames.sort((a,b)=>area(a)-area(b))
 // Unframed views require a clear gutter across the entire drawing.
 if(new Set(tags.map(t=>t.scale)).size>1&&!frames.some(b=>tags.some(t=>inside(b,t.p)))){
  function split(b,labels){
   for(const axis of [0,1]){
    const ordered=labels.slice().sort((a,b)=>a.p[axis]-b.p[axis])
    const intervals=query(b).map(box).filter(r=>r[axis+2]-r[axis]<(b[axis+2]-b[axis])*.95)
    for(let i=1;i<ordered.length;i++){
     let start=ordered[i-1].p[axis],end=ordered[i].p[axis]
     if(end-start<50*k)continue
     const gaps=[]
     for(const r of intervals.slice().sort((a,b)=>a[axis]-b[axis])){
      if(r[axis]>start)gaps.push([start,Math.min(end,r[axis])])
      start=Math.max(start,r[axis+2])
      if(start>=end)break
     }
     if(start<end)gaps.push([start,end])
     const gap=gaps.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0]
     if(!gap||gap[1]-gap[0]<20*k)continue
     const left=b.slice(),right=b.slice()
     left[axis+2]=right[axis]=(gap[0]+gap[1])/2
     split(left,ordered.slice(0,i));split(right,ordered.slice(i));return
    }
   }
   frames.push(b)
  }
  split(page,tags)
 }
 for(const t of tags){
  const bounds=t.pageDefault?page:frames.find(b=>inside(b,t.p))||page
  let w=views.find(w=>w.bounds===bounds)
  if(!w)views.push(w={bounds,tags:[]})
  w.tags.push(t.scale)
 }
 if(!views.length)views.push({bounds:page,tags:[]})
 for(const w of views){
  const {bounds,tags}=w
  const local=text.filter(t=>inside(bounds,t.p)), dims=[],bars=[]
  const near=(t,d)=>query(pad(box([t.p]),d*k)).filter(s=>s.every(p=>inside(pad(bounds,k),p)))
  const axes=axesFor(local,rings,near,k)
  for(const t of local){
   const num=t.s.replace(/\s/g,'').replace(',','.')
   if(!/^\d+(?:\.\d+)?(?:mm|m)?$/i.test(num))continue
   const value=parseFloat(num)*(/^\d+(\.\d+)?m$/i.test(num)?1000:1)
   const spans=[]
   for(const s of near(t,15)){
    const u=unit(sub(s[1],s[0])),n=normal(u),len=dist(...s)
    if(len<5*k||Math.abs(dot(u,t.u))<.98)continue
    const x=dot(sub(t.p,s[0]),u),off=Math.abs(dot(sub(t.p,s[0]),n))
    if(off>14*k||x< -3*k||x>len+3*k)continue
    const ticks=[]
    for(const h of query(pad(box(s),2*k))){
     if(dist(...h)<3*k||Math.abs(dot(unit(sub(h[1],h[0])),u))>.06)continue
     const [a,b]=h.map(p=>dot(sub(p,s[0]),n)).sort((a,b)=>a-b),q=dot(sub(h[0],s[0]),u)
     if(a<=k&&b>=-k&&q>=-k&&q<=len+k)ticks.push({q,h})
    }
    ticks.sort((a,b)=>a.q-b.q)
    if(value===0){
     const bar=scaleBar(t,s,ticks,local,mm,k)
     if(bar)bars.push(bar)
    }
    if(value<10||/^0\d/.test(num))continue
    const left=ticks.filter(r=>r.q<x-k).at(-1),right=ticks.find(r=>r.q>x+k)
    if(!left||!right)continue
    const width=right.q-left.q,delta=Math.abs(x-(right.q+left.q)/2)
    if(delta>width*.17)continue
    spans.push({a:move(s[0],u,left.q),b:move(s[0],u,right.q),u,value,ratio:value/(width*mm),helpers:[left.h,right.h],line:s,text:t.p,score:off+delta,weak:[left,right].some(({h})=>h.every(p=>Math.abs(dot(sub(p,s[0]),n))<2*k)||!h.some(p=>dot(sub(p,s[0]),n)<-k)||!h.some(p=>dot(sub(p,s[0]),n)>k))})
   }
   spans.sort((a,b)=>a.score-b.score)
   if(spans.length){
    const d=spans[0]
    d.ambiguous=d.weak||spans.some(r=>r!==d&&r.score<=d.score+2*k&&Math.abs(dist(r.a,r.b)-dist(d.a,d.b))>k)
    dims.push(d)
   }
  }
  let conflict=new Set(tags).size>1||views.some(o=>o!==w&&overlap(pad(bounds,-k),o.bounds))
  const aligned=(p,q,u)=>Math.abs(dot(sub(p,q),u))<k
  for(const d of dims){
   const parts=dims.filter(r=>!d.ambiguous&&!r.ambiguous&&Math.abs(dot(sub(r.a,d.a),normal(d.u)))<65*k&&r!==d&&Math.abs(dot(d.u,r.u))>.999&&dist(r.a,r.b)<dist(d.a,d.b)-k)
   let p=d.a,sum=0,chain=[]
   for(let i=0;i<parts.length;i++){
    const options=parts.flatMap(r=>[[r.a,r.b,r],[r.b,r.a,r]]).filter(([a,b])=>aligned(p,a,d.u)&&dot(sub(b,p),d.u)>k&&dot(sub(b,d.b),d.u)<=k)
    if(options.length!==1)break
    const [,end,r]=options[0];sum+=r.value;chain.push(r);p=end
    if(aligned(p,d.b,d.u)){
     if(chain.length>=2){
      d.kind='totalmått';chain.forEach(r=>r.kind='delmått')
      if(Math.abs(sum-d.value)>.5)for(const r of [d,...chain])r.bad='Delmått '+sum+' ≠ total '+d.value
     }
     break
    }
   }
   const labels=[d.a,d.b].map(p=>axes.find(a=>Math.abs(dot(unit(sub(a.line[1],a.line[0])),d.u))<.03&&aligned(a.line[0],p,d.u))?.label)
   if(labels.every(Boolean)&&labels[0]!==labels[1])d.axes=labels.join('–')
  }
  for(const d of dims)for(const other of dims){
   if(other===d||other.value===d.value)continue
   if((dist(d.a,other.a)<k&&dist(d.b,other.b)<k)||(dist(d.b,other.a)<k&&dist(d.a,other.b)<k))d.bad='Olika mått på samma sträcka'
  }
  const support=consensus(dims,k)
  const scale=tags[0]||bars[0]?.ratio||support.ratio||dims[0]?.ratio
  if(bars.some(b=>!agrees(b.ratio,scale))||support.rival||support.ratio&&!agrees(support.ratio,scale))conflict=true
  const zones=[]
  for(const d of dims){
   if(!agrees(d.ratio,scale)&&!d.ambiguous&&(d.kind||d.axes))d.bad||='Styrkt koppling avviker från skalan'
   if(d.bad)zones.push(pad(box([d.text,...d.helpers.flat()]),3*k))
  }
  const independent=dims.filter(d=>!d.bad&&!d.ambiguous&&agrees(d.ratio,scale)&&!zones.some(b=>overlap(b,box([d.a,d.b]))))
  if(zones.length&&(!independent.length||!(bars.length||consensus(independent,k).ratio)))conflict=true
  const verified=!conflict&&!!(support.ratio||bars.length&&(tags.length||independent.length)||tags.length&&independent.some(d=>d.kind||d.axes))
  const anchors=new Map()
  for(const a of axes)for(const b of axes){
   if(a.label>=b.label)continue
   const u=unit(sub(a.line[1],a.line[0])),n=normal(unit(sub(b.line[1],b.line[0])))
   if(Math.abs(dot(u,n))<.995)continue
   const p=move(a.line[0],u,dot(sub(b.line[0],a.line[0]),n)/dot(u,n))
   if(!inside(bounds,p))continue
   const key=a.label+'/'+b.label,old=anchors.get(key)
   if(old&&dist(old,p)>k)conflict=true
   anchors.set(key,p)
  }
  for(const d of dims){
   d.reason=d.bad||(d.ambiguous?'Osäker hjälplinje eller flera möjliga kopplingar':!agrees(d.ratio,scale)?'Avvikande skala, kontrollera kopplingen':!verified||conflict?'Skalan ej styrkt':'Stöds av geometrin')
   d.status=d.bad?'conflict':verified&&!conflict&&!d.ambiguous&&agrees(d.ratio,scale)?'ok':'uncertain'
  }
  Object.assign(w,{zones,support,paper,formats,alternatives,axes,dims,bars,scale,conflict,verified:verified&&!conflict,anchors,mm:mm*scale,k})
 }
 return {views,paths,query}
}
function measure(w,points,m){
 if(blocked(w,points)||!(m>0))return null
 const [a,b]=points
 const match=(p,h)=>inside(pad(box(h),2*w.k),p)&&Math.abs(dot(sub(p,h[0]),normal(unit(sub(h[1],h[0])))))<=w.k
 const hits=w.dims.filter(d=>w.verified&&d.status==="ok"&&Math.abs(m*1000/w.mm-1)<.02&&Math.abs(dot(sub(a,b),normal(d.u)))<w.k&&[a,b].some((p,i)=>match(p,d.helpers[0])&&match(points[1-i],d.helpers[1])))
 if(new Set(hits.map(d=>d.value)).size>1)return null
 const d=hits[0]
 return d?{length:d.value/1000,source:'Ritningsmått '+d.value+' mm · '+(d.kind||d.axes||'måttlinje'),exact:true}:
 {length:dist(a,b)*m,source:'Skalmätt 1:'+Number((m*1000*w.k*72/25.4).toFixed(2))+' · uppskattning, okänd mätosäkerhet',exact:false}
}
// Fit both handednesses with fixed physical scale. Reject collinear or inconsistent controls.
function register(w,ref){
 if(!w.verified||!ref.verified)return null
 const keys=[...w.anchors.keys()].filter(k=>ref.anchors.has(k))
 if(keys.length<3)return null
 const xy=(v,key)=>v.anchors.get(key).map(x=>x*v.mm)
 const p=xy(w,keys[0]),q=xy(ref,keys[0])
 keys.sort((a,b)=>dist(p,xy(w,b))-dist(p,xy(w,a)))
 const u=unit(sub(xy(w,keys[0]),p)),v=unit(sub(xy(ref,keys[0]),q))
 const fits=[]
 for(const sign of [1,-1]){
  const apply=x=>move(move(q,v,dot(sub(x,p),u)),normal(v),sign*dot(sub(x,p),normal(u)))
  const error=Math.max(...keys.map(k=>dist(apply(xy(w,k)),xy(ref,k))))
  if(error<=10)fits.push({sign,error,keys,transform:x=>apply(x.map(t=>t*w.mm))})
 }
 return fits.length===1?fits[0]:null
}
return {blocked,analyze,textItems,measure,register,index,inside}
})()
if(typeof module!=='undefined')module.exports=Metrics
