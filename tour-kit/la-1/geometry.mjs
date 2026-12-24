import {readFileSync,writeFileSync} from 'node:fs'
import apt from './apartment.js'
const boxes=[]
const make=Function('boxes',readFileSync(new URL('../shared/models.js',import.meta.url),'utf8').replace('export function','function').replace('if(block)','boxes.push([V.length/9,r?54:6]);if(block)')+';return createModels()')
const m=make(boxes);apt.build(m)
writeFileSync('faces.bin',new Float32Array(m.V))
writeFileSync('boxes.json',JSON.stringify(boxes))
