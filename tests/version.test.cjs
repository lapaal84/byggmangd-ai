const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
function worker(versions){
 const origin='https://byggmangd-ai-test.github.io'
 const events={},requests=[]
 const self={location:{origin},addEventListener:(k,v)=>events[k]=v}
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self,URL,Response,fetch:async(url,options)=>{
  requests.push(url)
  assert.equal(options.cache,'no-store')
  return new Response('TESTMILJÖ <small>'+versions.shift()+'</small>')
 }})
 function request(url=origin+'/',mode='navigate'){
  let result
  events.fetch({request:{mode,url},respondWith:p=>result=p})
  return result
 }
 return {request,requests}
}
test('Äldre startsida efter processomstart medför ny versionskontroll',async()=>{
 const {request,requests}=worker(['0.5.15','0.5.16.2'])
 assert.match(await (await request()).text(),/0\.5\.16\.2/)
 assert.match(requests[1],/checkVersion=/)
})
test('Två gamla svar stoppas och en nyare version släpps igenom',async()=>{
 assert.equal((await worker(['0.5.16','0.5.15']).request()).status,503)
 assert.equal((await worker(['0.5.17']).request()).status,200)
})
test('Service worker hanterar varken produktion eller PDF-data',()=>{
 const {request,requests}=worker([])
 assert.equal(request('https://lapaal84.github.io/byggmangd-ai/'),undefined)
 assert.equal(request('https://byggmangd-ai-test.github.io/project.pdf'),undefined)
 assert.equal(request(undefined,'cors'),undefined)
 assert.equal(requests.length,0)
})
