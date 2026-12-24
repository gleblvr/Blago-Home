const {sin,cos,min,max,hypot}=Math
export function createModels(){
const V=[],walls=[],solid=[]
const W='fffaf0',O='c28a4c',D='52372b',M='24272b',T='a9adae',B='752e31',F='eae2ce',A='fdfdf9'
function box(x,z,w,d,y,h,c,r=0,block=false){
if(block)solid.push([x-w/2,z-d/2,x+w/2,z+d/2])
let rgb=c.match(/../g).map(n=>parseInt(n,16)/255),s=[w/2,h/2,d/2],p=[x,y+h/2,z]
r=min(r,...s)
for(let a=0;a<3;a++)for(let sign of [-1,1]){
let b=(a+1)%3,l=(a+2)%3,steps=r?[-1,-.999,.999,1]:[-1,1]
function pt(i,j){
let v=[0,0,0];v[a]=sign*s[a];v[b]=steps[i]*s[b];v[l]=steps[j]*s[l]
if(r&&abs(steps[i])<1)v[b]=Math.sign(v[b])*(s[b]-r)
if(r&&abs(steps[j])<1)v[l]=Math.sign(v[l])*(s[l]-r)
let q=v.map((u,k)=>Math.sign(u)*min(abs(u),s[k]-r)),n=v.map((u,k)=>u-q[k]),len=hypot(...n)
if(!r)n[a]=sign;else n=n.map(u=>u/len)
return [...p.map((u,k)=>u+q[k]+r*n[k]),...n,...rgb]}
for(let i=0;i<steps.length-1;i++)for(let j=0;j<steps.length-1;j++){let u=pt(i,j),v=pt(i+1,j),m=pt(i+1,j+1),n=pt(i,j+1);V.push(...u,...v,...m,...u,...m,...n)}
}}
const abs=Math.abs,base=(x,z,w,d,h,c,r=.01)=>box(x,z,w,d,0,h,c,r,true)
function wall(x,z,w,d,win=false){
walls.push([x,z,w,d,win]);base(x,z,w,d,win?.99:.82,W,0);box(x,z,w+.018,d+.018,.01,.09,'dad0bf')}
function H(a,b,z,win){wall((a+b)/2,z,b-a,.13,win)}
function L(a,b,x,win=false){wall(x,(a+b)/2,.13,b-a,win)}
function legs(x,z,w,d,h,c=D){for(let u of [-1,1])for(let v of [-1,1])box(x+u*(w/2-.07),z+v*(d/2-.07),.065,.065,0,h,c)}
function table(x,z,w,d,h,c){legs(x,z,w,d,h,c);box(x,z,w,d,h-.08,.08,c,.025,true)}
function chair(x,z,dx,dz,c){table(x,z,.44,.44,.46,c);box(x+dx*.19,z+dz*.19,dx?.055:.44,dx?.44:.055,.42,.48,c,.02)}
function sofa(x,z,w,dir,c){let side=dir===1
let part=(a,b,u,v,y,h,r)=>box(x+(side?b:a),z+(side?a:b),side?v:u,side?u:v,y,h,c,r)
solid.push([x-(side?.44:w/2),z-(side?w/2:.44),x+(side?.44:w/2),z+(side?w/2:.44)])
part(0,0,w,.88,.09,.29,.08);part(0,dir===2?.32:side?.32:-.32,w,.25,.25,.67,.12)
for(let u of [-1,1]){part(u*(w/2-.096),0,.19,.86,.23,.41,.09);part(u*(w-.36)/4,dir===2?-.08:side?-.08:.08,(w-.38)/2,.65,.34,.15,.07)}}
function counter(x,z,w,d){base(x,z,w,d,.86,O);box(x,z,w+.05,d+.04,.86,.055,'767372',.016)}
function bed(x,z,w,s,c){
base(x,z,w,2,.31,'b5a99a',.045);box(x,z,w,2,.31,.21,A,.08);box(x,z+s*.97,w,.13,.04,.99,'dacfbf',.06)
for(let i=0;i<(w>1?2:1);i++){let a=w>1?w/2:w,b=x+(w>1?(i-.5)*a:0)
box(b,z+s*.65,a-.09,.48,.52,.15,A,.073);box(b,z-s*.29,a-.01,1.4,.5,.094,i?A:c,.045);box(b,z+s*.29,a-.02,.18,.58,.05,W,.024)
for(let k=0;k<2;k++)box(b,z+s*.48,.37,.22,.59+k*.06,.067,'eae3d9',.032)}}

function finish(height=2.72){
  const cut=V.length/9
  for(const [x,z,w,d,window] of walls){
    const bottom=window?2.23:.82
    if(window){
      for(const sign of [-1,1]) box(x+(w>d?sign*(w-.05)/2:0),z+(w>d?0:sign*(d-.05)/2),w>d?.05:w,w>d?d:.05,.99,1.24,A)
    }
    box(x,z,w,d,bottom,height-bottom,W)
  }
  return cut
}
return {V,walls,solid,W,O,D,M,T,B,F,A,box,base,wall,H,L,legs,table,chair,sofa,counter,bed,finish}
}
