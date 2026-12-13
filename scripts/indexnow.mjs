import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const origin='https://blago-home.co.il';
const key='b1a60e83d94c47f2a6915c8e3027df14';
const mode=process.argv[2];
if(mode==='manifest'){
 const result={};
 async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const p=dir+'/'+entry.name;if(entry.isDirectory())await walk(p);else if(entry.name==='index.html'){const html=await readFile(p,'utf8');const stable=html.replace(/<script\b[^>]*src=[^>]*><\/script>/gi,'');result[origin+p.slice(5,-10)]=createHash('sha256').update(stable).digest('hex');}}}
 await walk('_site/static');await walk('_site/business/static');
 await writeFile('_site/indexnow-manifest.json',JSON.stringify(result));
 let previous={};const response=await fetch(origin+'/indexnow-manifest.json',{signal:AbortSignal.timeout(15000)});
 if(response.ok)previous=await response.json();else if(response.status!==404)throw Error('Previous manifest HTTP '+response.status);
 const changed=[...new Set([...Object.keys(result).filter(u=>result[u]!==previous[u]),...Object.keys(previous).filter(u=>!(u in result))])].filter(u=>u.startsWith(origin+'/'));
 await writeFile('indexnow-changes.json',JSON.stringify(changed));
 console.log('Changed URLs: '+changed.length);
}else if(mode==='notify'){
 const urls=JSON.parse(await readFile('indexnow-changes.json','utf8'));
 if(urls.length){const verify=await fetch(origin+'/'+key+'.txt',{signal:AbortSignal.timeout(15000)});if(!verify.ok||(await verify.text()).trim()!==key)throw Error('IndexNow key not live');for(let i=0;i<urls.length;i+=10000){const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({host:'blago-home.co.il',key,keyLocation:origin+'/'+key+'.txt',urlList:urls.slice(i,i+10000)}),signal:AbortSignal.timeout(20000)});if(![200,202].includes(r.status))throw Error('IndexNow HTTP '+r.status);console.log('IndexNow accepted HTTP '+r.status);}}else console.log('No changed URLs');
}else throw Error('Unknown mode');
