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
function analyze(lines,paths,text,v){
 const k=v.scale,mm=.0254*1000/72/k,query=index(lines,48*k)
 const frames=[],rings=[]
 for(const path of paths){
  const pts=path.commands.flatMap(c=>c.slice(1)),b=box(pts)
  if(path.commands.filter(c=>c[0]==='C').length>=3&&b[2]-b[0]<50*k&&b[3]-b[1]<50*k)rings.push(b)
  if(path.stroke&&pts.length===5&&dist(pts[0],pts[4])<k&&b[2]-b[0]>80*k&&b[3]-b[1]>80*k&&pts.every(([x,y])=>(x===b[0]||x===b[2])&&(y===b[1]||y===b[3])))frames.push(b)
 }
 const tags=text.flatMap(t=>Array.from(t.s.matchAll(/\b1\s*:\s*(\d+(?:[.,]\d+)?)/g),m=>({...t,scale:Number(m[1].replace(',','.'))}))).filter(t=>t.scale>0)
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
  const bounds=frames.find(b=>inside(b,t.p))||page
  let w=views.find(w=>w.bounds===bounds)
  if(!w)views.push(w={bounds,tags:[]})
  w.tags.push(t.scale)
 }
 if(!views.length)views.push({bounds:page,tags:[]})
 for(const w of views){
  const {bounds,tags}=w
  const local=text.filter(t=>inside(bounds,t.p)), axes=[],dims=[],bars=[]
  const near=(t,d)=>query(pad(box([t.p]),d*k)).filter(s=>s.every(p=>inside(pad(bounds,k),p)))
  for(const t of local){
   if(/^(?:[A-ZÅÄÖ]{1,2}\d{0,2}|\d{1,2}[A-Z]?)$/.test(t.s)){
    const ring=rings.some(b=>inside(b,t.p))
    const hits=near(t,25).filter(s=>(ring||s.style?.dash?.length)&&dist(...s)>60*k&&Math.min(...s.map(p=>dist(p,t.p)))<25*k&&Math.abs(dot(sub(t.p,s[0]),normal(unit(sub(s[1],s[0])))))<3*k)
    if(hits.length===1)axes.push({label:t.s,line:hits[0],ring})
   }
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
    if(value===0&&ticks.length>=3&&Math.abs(ticks[0].q-x)<4*k){
     const marks=ticks.map(({q})=>local.find(r=>dist(r.p,move(t.p,u,q-x))<4*k&&/^\d+(?:[.,]\d+)?\s*m?$/i.test(r.s)))
     const end=marks.at(-1)
     if(end&&/m$/i.test(end.s)&&marks.every((r,i)=>r&&Math.abs(parseFloat(r.s.replace(',','.'))/parseFloat(end.s.replace(',','.'))-(ticks[i].q-ticks[0].q)/(ticks.at(-1).q-ticks[0].q))<.02))
      bars.push({ratio:parseFloat(end.s.replace(',','.'))*1000/((ticks.at(-1).q-ticks[0].q)*mm),line:s})
    }
    if(value<10)continue
    const left=ticks.filter(r=>r.q<x-k).at(-1),right=ticks.find(r=>r.q>x+k)
    if(!left||!right)continue
    const width=right.q-left.q,delta=Math.abs(x-(right.q+left.q)/2)
    if(delta>width*.17)continue
    spans.push({a:move(s[0],u,left.q),b:move(s[0],u,right.q),u,value,ratio:value/(width*mm),helpers:[left.h,right.h],line:s,score:off+delta})
   }
   spans.sort((a,b)=>a.score-b.score)
   if(spans.length)dims.push(spans[0])
  }
  let conflict=new Set(tags).size>1||views.some(o=>o!==w&&overlap(pad(bounds,-k),o.bounds))
  const aligned=(p,q,u)=>Math.abs(dot(sub(p,q),u))<k
  for(const d of dims){
   const parts=dims.filter(r=>r!==d&&Math.abs(dot(d.u,r.u))>.999&&dist(r.a,r.b)<dist(d.a,d.b)-k)
   let p=d.a,sum=0,chain=[]
   for(let i=0;i<parts.length;i++){
    const options=parts.flatMap(r=>[[r.a,r.b,r],[r.b,r.a,r]]).filter(([a,b])=>aligned(p,a,d.u)&&dot(sub(b,p),d.u)>k&&dot(sub(b,d.b),d.u)<=k)
    if(options.length!==1)break
    const [,end,r]=options[0];sum+=r.value;chain.push(r);p=end
    if(aligned(p,d.b,d.u)){
     if(chain.length>=2){
      d.kind='totalmått';chain.forEach(r=>r.kind='delmått')
      if(Math.abs(sum-d.value)>.5)conflict=true
     }
     break
    }
   }
   const labels=[d.a,d.b].map(p=>axes.find(a=>Math.abs(dot(unit(sub(a.line[1],a.line[0])),d.u))<.03&&aligned(a.line[0],p,d.u))?.label)
   if(labels.every(Boolean)&&labels[0]!==labels[1])d.axes=labels.join('–')
  }
  const evidence=[...bars,...dims],scale=tags[0]||evidence[0]?.ratio
  if(evidence.some(r=>Math.abs(r.ratio/scale-1)>.02))conflict=true
  for(const d of dims)for(const other of dims){
   if(other===d||other.value===d.value)continue
   if((dist(d.a,other.a)<k&&dist(d.b,other.b)<k)||(dist(d.b,other.a)<k&&dist(d.a,other.b)<k))conflict=true
  }
  const verified=!conflict&&!!(bars.length||dims.some(d=>d.kind||d.axes))&&(!!tags.length||evidence.length>=2)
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
  Object.assign(w,{axes,dims,bars,scale,conflict,verified:verified&&!conflict,anchors,mm:mm*scale,k})
 }
 return {views,paths,query}
}
function measure(w,points,m){
 if(!w||w.conflict||points.some(p=>!inside(w.bounds,p))||!(m>0))return null
 const [a,b]=points
 const match=(p,h)=>inside(pad(box(h),2*w.k),p)&&Math.abs(dot(sub(p,h[0]),normal(unit(sub(h[1],h[0])))))<=w.k
 const hits=w.dims.filter(d=>w.verified&&(d.kind||d.axes||w.bars.length)&&Math.abs(m*1000/w.mm-1)<.02&&Math.abs(dot(sub(a,b),normal(d.u)))<w.k&&[a,b].some((p,i)=>match(p,d.helpers[0])&&match(points[1-i],d.helpers[1])))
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
return {analyze,textItems,measure,register,index,inside}
})()
if(typeof module!=='undefined')module.exports=Metrics
