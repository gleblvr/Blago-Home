export async function materials(apt,V){
const uvData=new Float32Array(V.length/3)
if(!apt.atlas){
  // One padded swatch per paint colour for new layouts without baked textures.
  const tex=document.createElement('canvas')
  tex.width=tex.height=256
  const ctx=tex.getContext('2d'), colors=new Map()
  for(let i=0;i<V.length;i+=9){
    const rgb=V.slice(i+6,i+9).map(n=>Math.round(n*255)).join(',')
    if(!colors.has(rgb)){
      const k=colors.size
      if(k>=1024)throw Error('Too many paint colors')
      ctx.fillStyle='rgb('+rgb+')'
      ctx.fillRect(k%32*8,Math.floor(k/32)*8,8,8)
      colors.set(rgb,[(k%32*8+4)/256,(Math.floor(k/32)*8+4)/256,0])
    }
    uvData.set(colors.get(rgb),i/3)
  }
  return {tex,uvData}
}
const {min,max}=Math
const tex=new Image()
tex.src=apt.atlas
await tex.decode()
if(tex.width!==4096||tex.height!==4096)throw Error('Expected 4096 × 4096 atlas')
const mapBytes=Uint8Array.from(atob(apt.uv),c=>c.charCodeAt(0)),maps=new Uint16Array(mapBytes.buffer)
let vertices=0
for(let j=0;j<maps.length;j+=8)vertices+=maps[j]
if(vertices!==V.length/9)throw Error('Atlas does not match geometry')
for(let j=0,p=0;j<maps.length;j+=8){
 let [n,x,y,w,h,u,v,m]=maps.subarray(j,j+8),x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
 for(let k=p;k<p+n;k++){let a=V[k*9+u],b=V[k*9+v];x0=min(x0,a);x1=max(x1,a);y0=min(y0,b);y1=max(y1,b)}
 for(let k=p;k<p+n;k++){uvData[k*3]=(x+.5+(w-1)*(V[k*9+u]-x0)/(x1-x0||1))/4096;uvData[k*3+1]=(y+.5+(h-1)*(V[k*9+v]-y0)/(y1-y0||1))/4096;uvData[k*3+2]=m}p+=n
}
return {tex,uvData}
}
