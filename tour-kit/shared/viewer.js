import {createModels} from './models.js'
import {materials} from './materials.js'
const {sin,cos,min,max,hypot,abs,PI:pi}=Math
const words=[["План 3D", "Пройтись", "Фото", "Выберите комнату · Размеры примерные", "Поворот пальцем или мышью · Шаги стрелками"], ["3D plan", "Walk", "Photos", "Choose a room · Approximate layout", "Drag to look around · Arrows to move"], ["תכנית 3D", "סיור", "תמונות", "בחרו חדר · המידות משוערות", "גררו כדי להסתכל · חצים לתנועה"]]
function software(canvas){
const ctx=canvas.getContext('2d'),uniforms={}
let UV,atlas,side;let v,W,H,img,buf,depth
const {min,max,floor,ceil,round}=Math
function triangle(a,b,c,col,i,ortho){
let ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1]
let l=max(0,ceil(min(ax,bx,cx))),r=min(W-1,floor(max(ax,bx,cx))),t=max(0,ceil(min(ay,by,cy))),d=min(H-1,floor(max(ay,by,cy)))
if(l>r||t>d)return
let det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
if(Math.abs(det)<.00001)return
let ux=(by-cy)/det,uy=(cx-bx)/det,vx=(cy-ay)/det,vy=(ax-cx)/det
for(let j=t;j<=d;j++){
let u=(l-cx)*ux+(j-cy)*uy,f=(l-cx)*vx+(j-cy)*vy
for(let i=l,p=j*W+l;i<=r;i++,p++,u+=ux,f+=vx){
if(u<-.00001||f<-.00001||u+f>1.00001)continue
let z=u*a[2]+f*b[2]+(1-u-f)*c[2]
if(z>depth[p]){depth[p]=z;
let iz=ortho?1:1/z,tx=((u*a[3]+f*b[3]+(1-u-f)*c[3])*iz)|0,ty=((u*a[4]+f*b[4]+(1-u-f)*c[4])*iz)|0
let pix=atlas[ty*side+tx]
buf[p]=0xff000000|min(255,(pix&255)*col)|(min(255,((pix>>>8)&255)*col)<<8)|(min(255,((pix>>>16)&255)*col)<<16)}
}}}
function render(mode,start,count){
let {eye,R,U,F,S}=uniforms,ortho=S[2]>0,scale=min(1,930/Math.max(canvas.width,canvas.height))
let w=round(canvas.width*scale),h=round(canvas.height*scale)
if(W!==w||H!==h){W=w;H=h;img=ctx.createImageData(w,h);buf=new Uint32Array(img.data.buffer);depth=new Float32Array(w*h)}
buf.fill(0);depth.fill(-Infinity)
let sx=W*S[0]/2,sy=H*S[1]/2
function project(p){let z=ortho?1:1/p[2];p[3]*=z;p[4]*=z;p[0]=W/2+p[0]*sx*z;p[1]=H/2-p[1]*sy*z;p[2]=ortho?-p[2]:z}
function clip(a,b){let u=(.03-a[2])/(b[2]-a[2]);return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,.03,a[3]+(b[3]-a[3])*u,a[4]+(b[4]-a[4])*u]}
for(let i=0;i<count*9;i+=27){
let tri=[],nx=0,ny=0,nz=0,behind=0
for(let j=i;j<i+27;j+=9){
let x=v[j]-eye[0],y=v[j+1]-eye[1],z=v[j+2]-eye[2],q=x*F[0]+y*F[1]+z*F[2]
tri.push([x*R[0]+y*R[1]+z*R[2],x*U[0]+y*U[1]+z*U[2],q,UV[j/3]*side,UV[j/3+1]*side])
if(q<.03)behind++
nx+=v[j+3];ny+=v[j+4];nz+=v[j+5]}
if(behind===3)continue
if(behind){let list=[];for(let j=0;j<3;j++){let a=tri[j],b=tri[(j+1)%3];if(a[2]>=.03)list.push(a);if((a[2]<.03)!==(b[2]<.03))list.push(clip(a,b))}tri=list}
for(let p of tri)project(p)
let col=.965+.018*ny+.009*nz+.016*max(0,.6*nx+.7*ny+.5*nz)
triangle(tri[0],tri[1],tri[2],col,i,ortho);if(tri.length===4)triangle(tri[0],tri[2],tri[3],col,i,ortho)
}
if(W===canvas.width&&H===canvas.height)ctx.putImageData(img,0,0)
else{let off=document.createElement('canvas');off.width=W;off.height=H;off.getContext('2d').putImageData(img,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(off,0,0,canvas.width,canvas.height)}
}
return new Proxy({isCPU:true,setMaps:(uv,tex)=>{UV=uv;side=tex.width;if(tex.raw){atlas=tex.raw;return}
let tmp=document.createElement('canvas');tmp.width=tmp.height=side;let ct=tmp.getContext('2d');ct.drawImage(tex,0,0);atlas=new Uint32Array(ct.getImageData(0,0,side,side).data.buffer);tmp.width=tmp.height=1},bufferData:(_,data)=>v=data,getUniformLocation:(_,k)=>k,uniform3fv:(k,a)=>uniforms[k]=a,drawArrays:render,getShaderParameter:()=>true},{get:(o,k)=>o[k]||(()=>{})})
}



export async function start(apt){
const $=s=>document.querySelector(s)
const [scene,pins,pad,strip,hint,plan,walk,photo,gallery,shot,prev,caption,next,closePic,msg]='scene,pins,pad,strip,hint,plan,walk,photo,gallery,shot,prev,caption,next,closePic,msg'.split(',').map(id=>$('#'+id))
$('#name').textContent=apt.name
document.title=apt.name+' · BLAGO home'
const g=scene.getContext('webgl2',{antialias:true,alpha:true})||software(scene)
const models=createModels()
const {V,solid}=models
const cut=apt.build(models)
const {tex,uvData}=await materials(apt,V)
const imgs=[],labels=apt.rooms.map(r=>r.pin)
const rooms=apt.rooms.map(r=>[...r.camera,r.photos.map(src=>imgs.push(src)-1)])
const [planYaw,planPitch]=apt.planView??[.38,.91]
let langEl=$('#lang'),room=0,overview=true,x,z,yaw=planYaw,pitch=planPitch,zoom=1,slide=0,txt,dirty=true
const navEl=$('nav'),foot=$('footer'),buttons=[...rooms.map((r,i)=>{let b=document.createElement('button'),p=document.createElement('button');strip.append(b);pins.append(p);b.onclick=p.onclick=()=>go(i);return b})]
function ui(){
const controls=words[langEl.selectedIndex];txt=apt.rooms.map(r=>r.names[langEl.selectedIndex]);document.documentElement.lang=['ru','en','he'][langEl.selectedIndex]
buttons.forEach((b,i)=>{b.replaceChildren();if(rooms[i][4].length){const thumb=new Image();thumb.src=rooms[i][4][0];b.append(thumb)}b.append(txt[i]);b.className=!overview&&i===room?'active':'';pins.children[i].textContent=txt[i]})
photo.hidden=!rooms[room][4].length;plan.textContent=controls[0];walk.textContent=controls[1];photo.textContent=controls[2];hint.textContent=controls[overview?3:4]
plan.className=overview?'active':'';walk.className=overview?'':'active';pins.hidden=!overview;pad.hidden=overview||!g;foot.classList.toggle('walking',!pad.hidden);navEl.hidden=!overview||!g;dirty=true}
function go(i){room=i;if(!g){show(0);return}overview=false;[x,z,yaw,pitch]=rooms[i];ui();buttons[i].scrollIntoView({block:'nearest',inline:'center'})}
function show(n){let list=rooms[room][4];if(!list.length)return;slide=(n+list.length)%list.length;shot.src=imgs[list[slide]];caption.textContent=txt[room]+'   '+(slide+1)+' / '+list.length;prev.hidden=next.hidden=list.length===1;if(!gallery.open)gallery.showModal()}
photo.onclick=()=>show(0);next.onclick=()=>show(slide+1);prev.onclick=()=>show(slide-1);closePic.onclick=()=>gallery.close()
langEl.selectedIndex=max(0,['ru','en','he'].indexOf(new URLSearchParams(location.search).get('lang')||navigator.language.slice(0,2)));langEl.onchange=ui
plan.onclick=()=>{overview=true;yaw=planYaw;pitch=planPitch;zoom=1;ui()};walk.onclick=()=>go(room)
foot.hidden=false;msg.hidden=true;ui()
if(!g){msg.hidden=false;msg.textContent='WebGL 2 unavailable · '+words[langEl.selectedIndex][2];walk.hidden=plan.hidden=pins.hidden=true;return}
let program=g.createProgram()
function shader(type,src){let s=g.createShader(type);g.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(program,s)}
shader(g.VERTEX_SHADER,`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;
layout(location=3)in vec3 uv;
uniform vec3 eye,R,U,F,S;out vec3 N,P,UV;
void main(){vec3 a=p-eye;float d=dot(a,F);gl_Position=vec4(dot(a,R)*S.x,dot(a,U)*S.y,S.z>0.?d/20.-1.:d*1.002-.052,S.z>0.?1.:d);N=n;P=p;UV=uv;}`)
shader(g.FRAGMENT_SHADER,`in vec3 N,P,UV;out vec4 color;uniform sampler2D shade;uniform vec3 eye,S,F;
void main(){
 vec3 n=normalize(N),view=S.z>0.?-F:normalize(eye-P),r=reflect(-view,n);
 float m=floor(UV.z+.5);
 vec3 c=texture(shade,UV.xy).rgb;
 vec2 grad=vec2(dot(dFdx(c),vec3(.299,.587,.114)),dot(dFdy(c),vec3(.299,.587,.114)));
 vec3 tx=dFdx(P),ty=dFdy(P);
 vec3 bump=grad.x*tx/max(length(tx),.0001)+grad.y*ty/max(length(ty),.0001);
 vec3 ns=normalize(n-(m==4.?.36:m==1.?.46:.18)*bump);
 r=reflect(-view,ns);
 float f=pow(1.-clamp(abs(dot(n,view)),0.,1.),4.);
 float gloss=m==5.?.42:m==4.?.22:m==3.?.19:m==1.?.105:m==2.?.037:.017;
 vec3 L=normalize(vec3(.35,.87,.5));
 float lobe=pow(max(dot(r,L),0.),m==5.?36.:12.);
 float rim=pow(max(dot(r,normalize(vec3(-.92,.3,.24))),0.),12.);
 float shadeEdge=clamp(.82+.18*max(max(abs(n.x),abs(n.y)),abs(n.z))+.075*(n.y+n.z*.36-abs(n.y)*.42),.68,1.05);
 vec3 lit=c*shadeEdge+gloss*(.34*f+.66*lobe+.43*rim)*vec3(.95,.98,1.);
 if(S.z<.5 && m==4. && n.y>.95 && P.y<.02 && P.z<4. && P.x>-5.){
  vec2 reflected=P.xz+r.xz*(2.55-P.y)/max(.12,r.y);
  vec2 delta=abs(abs(reflected)-vec2(2.,2.));
  float sheen=exp(-dot(delta*vec2(1.5,4.),delta*vec2(1.5,4.)));
  lit+=vec3(.09,.085,.075)*sheen;
 }
 color=vec4(lit,1.);}`)
g.linkProgram(program);g.useProgram(program);g.enable(g.DEPTH_TEST)
g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array(V),g.STATIC_DRAW)
for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,36,i*12)}
if(g.isCPU===true)g.setMaps(uvData,tex)
else{
g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,uvData,g.STATIC_DRAW)
g.enableVertexAttribArray(3);g.vertexAttribPointer(3,3,g.FLOAT,false,12,0)
g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,tex)
g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAX_LEVEL,2)
g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
g.generateMipmap(g.TEXTURE_2D)
const aniso=g.getExtension('EXT_texture_filter_anisotropic')
if(aniso)g.texParameterf(g.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,min(4,g.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
}
function draw(){
let w=innerWidth,h=innerHeight,ratio=min(2,devicePixelRatio),cx=cos(yaw),sx=sin(yaw),cp=cos(pitch),sp=sin(pitch)
if(scene.width!==Math.floor(w*ratio)||scene.height!==Math.floor(h*ratio)){scene.width=w*ratio;scene.height=h*ratio}
g.viewport(0,0,scene.width,scene.height);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
let r=[cx,0,sx],u=[sx*sp,cp,-cx*sp],f=[sx*cp,-sp,-cx*cp],dot=(a,b)=>a.reduce((s,t,i)=>s+t*b[i],0)
let sz=min(w/(apt.size[0]*abs(cx)+apt.size[1]*abs(sx)+.65),max(180,h-(h<550?104:186))/((apt.size[1]*abs(cx)+apt.size[0]*abs(sx))*sp+2.6*cp))*zoom
let focal=max(.47*h,.32*w),scale=overview?sz:focal
let eye=overview?apt.center.map((v,i)=>v-f[i]*20+u[i]*(h<550?14:34)/sz):[x,1.53,z]
for(let [k,v] of Object.entries({eye,R:r,U:u,F:f,S:[2*scale/w,2*scale/h,overview?1:0]}))g.uniform3fv(g.getUniformLocation(program,k),v)
g.drawArrays(g.TRIANGLES,0,overview?cut:V.length/9)
if(overview)labels.forEach(([a,b],i)=>{let v=[a,.75,b].map((t,j)=>t-eye[j]);Object.assign(pins.children[i].style,{left:w/2+dot(v,r)*sz+'px',top:h/2-dot(v,u)*sz+'px'})})
scene.style.background=overview?'':'linear-gradient(#83b7db,#e8f4fa 52%,#efe6cb)';dirty=false}
let keys={},last=0
function free(a,b){return apt.contains(a,b)&&!solid.some(([l,t,r,d])=>a>l-.115&&a<r+.115&&b>t-.115&&b<d+.115)}
function tick(now){
let dt=min(.04,(now-last)/1000);last=now
if(!overview&&!gallery.open){
let a=(keys.ArrowUp||keys.KeyW?1:0)-(keys.ArrowDown||keys.KeyS?1:0),b=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0)
if(a||b){let nx=x+dt*1.65*(a*sin(yaw)+b*cos(yaw)),nz=z+dt*1.65*(b*sin(yaw)-a*cos(yaw))
if(free(nx,z))x=nx;if(free(x,nz))z=nz
let i=apt.locate(x,z,room)
if(i!==room){room=i;ui()}dirty=true}}
if(dirty)draw();requestAnimationFrame(tick)}
window.onkeydown=e=>{if(gallery.open){if(e.key==='ArrowRight')next.click();if(e.key==='ArrowLeft')prev.click();return}keys[e.code]=true}
window.onkeyup=e=>keys[e.code]=false;window.onblur=()=>keys={}
;[...pad.children].forEach((b,i)=>{let key=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'][i];b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[key]=true};b.onlostpointercapture=()=>keys[key]=false})
let drag
scene.onpointerdown=e=>{scene.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId]}
scene.onlostpointercapture=()=>drag=null
scene.onpointermove=e=>{if(!drag||drag[2]!==e.pointerId)return;yaw-=(e.clientX-drag[0])*.006;pitch=max(overview?.45:-1.28,min(1.52,pitch-(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY,e.pointerId];dirty=true}
function magnify(i){zoom=min(1.85,max(.72,zoom*i));dirty=true}
navEl.children[0].onclick=()=>magnify(1.13);navEl.children[1].onclick=()=>magnify(.88);scene.onwheel=e=>{if(overview)magnify(e.deltaY>0?.93:1.07)}
window.onresize=()=>dirty=true;requestAnimationFrame(tick)

}
