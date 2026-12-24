import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createModels} from './shared/models.js'
import {start} from './shared/viewer.js'
import {readFile,access} from 'node:fs/promises'
const hash=v=>createHash('sha256').update(new Uint8Array(new Float64Array(v).buffer)).digest('hex')
class Element {
  children=[];style={};classList={toggle(){}}
  append(...items){this.children.push(...items)}
  replaceChildren(){this.children=[]}
  scrollIntoView(){}
  showModal(){this.open=true}
  close(){this.open=false}
  getContext(type){return type==='2d'?ctx:null}
  async decode(){this.width=this.height=4096}
}
let frame,output
const ctx={
  fillRect(){},drawImage(){},
  getImageData(){return {data:new Uint8Array(4096*4096*4)}},
  createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},
  putImageData(img){output=img.data}
}
Object.assign(globalThis,{window:globalThis,Image:Element,location:{search:'?lang=ru'},
  requestAnimationFrame(fn){frame=fn},innerWidth:340,innerHeight:500,devicePixelRatio:1})
const folders=process.argv.length>2?process.argv.slice(2):['starter','mango']
for(const folder of folders){
  const base=new URL('./'+folder+'/',import.meta.url)
  const {default:apt}=await import(new URL('apartment.js',base))
  const m=createModels(),cut=apt.build(m)
  assert(cut>0 && cut<=m.V.length/9 && m.V.every(Number.isFinite))
  if(folder==='mango'){
    assert.equal(hash(m.V),'fb0b62924e0817fc8ff7528f29be088f4f1259f6d69a153404be350d3cd75494')
    assert.equal(hash(m.solid.flat()),'2014305374d2f7d0bfcfc886ec9816f8b3e232e8498209a25e6def5f0978a1c8')
    assert.equal(cut,127872)
  }
  if(apt.atlas)await access(new URL(apt.atlas,base))
  const html=await readFile(new URL('index.html',base),'utf8')
  const nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([,id])=>['#'+id,new Element()]))
  nodes.footer=new Element();nodes.nav=new Element()
  for(let i=0;i<4;i++)nodes['#pad'].append(new Element())
  nodes.nav.append(new Element(),new Element())
  globalThis.document={querySelector:s=>nodes[s],createElement:()=>new Element(),documentElement:{}}
  await start(apt)
  frame(10)
  assert(output.some(Boolean))
  assert.equal(nodes['#strip'].children.length,apt.rooms.length)
  for(const [i,r] of apt.rooms.entries()){
    assert(r.camera.length===4 && r.pin.length===2 && r.names.length===3 && r.names.every(Boolean))
    assert(apt.contains(...r.camera))
    assert.equal(apt.locate(...r.camera.slice(0,2),i),i)
    for(const src of r.photos)await access(new URL(src,base))
    nodes['#strip'].children[i].onclick()
    frame(30+i*20)
    assert(!nodes['#pad'].hidden)
    assert.equal(nodes['#photo'].hidden,!r.photos.length)
    if(r.photos.length){
      nodes['#photo'].onclick()
      assert.equal(nodes['#shot'].src,r.photos[0])
      nodes['#closePic'].onclick()
    }
    for(let lang=0;lang<3;lang++){
      nodes['#lang'].selectedIndex=lang
      nodes['#lang'].onchange()
      assert.equal(nodes['#pins'].children[i].textContent,r.names[lang])
    }
    nodes['#plan'].onclick()
    assert(nodes['#pad'].hidden)
  }
  console.log(folder,apt.rooms.length,'rooms',m.V.length/9,'vertices OK')
}
