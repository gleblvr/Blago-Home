// LA 1. All positions in metres, looking toward the yard along -Z.
export function furnish({box,base,table,chair,sofa,bed,V,solid,A,M,O,D,T}){
  const milk='f6f4ed', enamel='e8ebea', steel='a6b0b5', glass='23323c', oak='85573f'
  // Rotational solids for fittings, front loader, cookware and bathroom ceramics.
  function round(x,z,y,rx,rz,height,color,axis='y',top=1){
    const rgb=color.match(/../g).map(v=>parseInt(v,16)/255)
    const vertex=(a,t,n,cap=0)=>{
      const c=Math.cos(a),s=Math.sin(a),r=t?top:1
      const u=n?r*rx*c:0,v=n?r*rz*s:0,h=t*height
      const nx=cap?0:c,nz=cap?0:s
      if(axis==='z')return [x+u,y+v,z+h,nx,nz,cap,...rgb]
      if(axis==='x')return [x+h,y+v,z+u,cap,nz,nx,...rgb]
      return [x+u,y+h,z+v,nx,cap,nz,...rgb]
    }
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12,b=(i+1)*Math.PI/12
      const p=vertex(a,0,1),q=vertex(b,0,1),r=vertex(b,1,1),s=vertex(a,1,1)
      V.push(...p,...q,...r,...p,...r,...s)
      for(const t of [0,1]){
        const normal=t?1:-1
        V.push(...vertex(0,t,0,normal),...vertex(a,t,1,normal),...vertex(b,t,1,normal))
      }
    }
  }
  // Kitchen: hotplate, sink, front loader below the microwave, small oven on fridge.
  base(1.39,-2.55,1.34,.59,.86,'d5cbb9')
  for(const [x,y,h] of [[1.06,.09,.36],[1.06,.46,.39],[1.73,.09,.76]]){
    box(x,-2.24,.655,.038,y,h,milk,.009)
    box(x,-2.197,.175,.05,y+h-.075,.028,steel,.012)
  }
  box(1.965,-2.55,2.54,.64,.86,.046,'ede5d9',.009)
  box(1.06,-2.54,.585,.455,.91,.058,milk,.014)
  for(const x of [.918,1.2]){
    round(x,-2.56,.969,.119,.119,.012,M)
    round(x,-2.56,.982,.091,.091,.005,'414448')
    round(x,-2.306,.941,.026,.026,.022,M,'z')
  }
  box(1.737,-2.53,.502,.39,.906,.014,steel,.007)
  box(1.737,-2.53,.432,.326,.92,.007,'627580',.003)
  round(1.74,-2.77,.907,.018,.018,.24,steel)
  box(1.74,-2.696,.033,.17,1.12,.032,steel,.012)
  base(2.386,-2.55,.62,.59,.852,enamel)
  box(2.386,-2.241,.61,.035,.704,.13,milk)
  for(const [z,r,c] of [[-2.255,.231,'c8cbd0'],[-2.228,.206,milk],[-2.199,.166,glass],[-2.172,.135,'40505d']])
    round(2.386,z,.411,r,r,.03,c,'z')
  round(2.533,-2.22,.77,.043,.043,.026,'b0b3b4','z')
  box(2.248,-2.219,.15,.02,.76,.037,M)
  // Fixed opaque right sash. The left half stays open to the yard.
  box(2.3275,-2.93,.965,.054,.99,1.24,'bbced4')
  for(const z of [-2.966,-2.894]){
    for(const x of [1.891,2.75])box(x,z,.036,.024,1.02,1.17,'f5eee4')
    for(const y of [1.037,2.134])box(2.32,z,.86,.024,y,.036,'f5eee4')
  }
  for(const x of [2.062,2.62]){
    box(x,-2.876,.042,.056,1.19,.26,steel)
    box(x,-2.705,.042,.36,1.366,.031,steel)
  }
  box(2.34,-2.67,.74,.43,1.397,.042,O)
  function oven(x,z,y,w,d,h,c){
    box(x,z,w,d,y,h,c,.021)
    box(x-w*.072,z+d/2,w*.778,.016,y+.028,h-.056,'161b21')
    box(x-w*.072,z+d/2+.01,w*.644,.014,y+.056,h-.112,'314050')
    for(const f of [.32,.68])round(x+w*.402,z+d/2,y+h*f,.026,.026,.021,T,'z')
    box(x-.035,z+d/2+.026,w*.59,.034,y+h-.042,.024,steel,.009)
  }
  oven(2.398,-2.656,1.439,.55,.37,.308,'17191e')
  round(2.45,-2.615,.91,.093,.093,.204,steel,'y',.07/.093)
  round(2.45,-2.615,1.112,.071,.071,.022,M)
  box(2.56,-2.615,.026,.024,.95,.142,M,.01)
  base(2.91,-1.335,.619,.64,1.465,'d4d6d5',.024)
  for(const [y,h] of [[.05,1.018],[1.083,.375]]){
    box(2.579,-1.335,.07,.637,y,h,milk,.016)
    box(2.531,-1.574,.036,.035,y+h-.255,.19,steel,.012)
  }
  // Local oven front (+Z) turns toward the fridge handles (-X).
  const ovenStart=V.length
  oven(0,0,1.468,.522,.424,.336,'76736e')
  for(let i=ovenStart;i<V.length;i+=9){
    const x=V[i],nx=V[i+3]
    V[i]=2.89-V[i+2]; V[i+2]=-1.342+x
    V[i+3]=-V[i+5]; V[i+5]=nx
  }
  // Dining area against the partition, red sofa and wall-mounted TV.
  table(.659,-.48,.77,1.33,.765,'eff4ef')
  for(const z of [-.8,-.17]){
    chair(1.252,z,1,0,'242424');chair(.295,z,-1,0,milk)
    box(1.451,z,.054,.44,.706,.053,milk)
    for(const r of [.068,.042])round(.91,z,.767,r,r,.003+(r<.06?.003:0),r<.06?milk:M)
  }
  chair(.67,-1.365,0,-1,'262525')
  sofa(2.762,1.64,2.017,1,'a61933')
  box(1.529,2.02,2.134,1.42,.001,.009,'756461')
  for(let i=0;i<7;i++)box(.63+i*.3,2.01,.29,1.408,.011,.002,['4b4041','806d64','554748'][i%3])
  box(.246,2.284,.36,1.014,.69,.21,milk,.012,true)
  box(.139,2.285,.091,.979,1.086,.575,'161719',.02)
  box(.189,2.285,.012,.929,1.111,.525,'27303a')
  box(.308,2.357,.163,.304,.904,.03,M)
  box(.804,2.727,.576,.265,.023,.424,milk,.014,true)
  box(.806,2.588,.47,.016,.114,.213,'74675c')
  box(.806,2.815,.575,.055,.447,.31,milk)
  for(const x of [.547,1.064])box(x,2.703,.039,.238,.462,.299,milk)
  box(.806,2.7,.567,.26,.754,.035,milk)
  for(let i=0;i<4;i++)box(1.22+i*.116,2.644,.105,.119,.013,.12,['db4586','edbe36','368396','454f9e'][i],.013)
  // Entering from +X, the wall on the left is at +Z.
  box(-1.67,-.99,2.95,2.657,.001,.012,'514440')
  bed(-.665,-.36,.925,1,'f3a088')
  bed(-2.6,-.36,1.245,1,'efebe6')
  base(-1.55,.425,.48,.489,.431,oak)
  box(-1.55,.178,.414,.018,.088,.246,'49322b')
  box(-1.55,.66,.495,.039,.79,.91,M)
  box(-1.55,.634,.425,.012,.834,.826,'bbcdd2')
  base(-2.995,-2.49,.615,.714,1.933,'724832')
  for(const z of [-2.665,-2.315]){
    box(-2.672,z,.031,.34,.4,1.49,'956549')
    box(-2.647,z+(z< -2.5?.15:-.15),.032,.019,1.017,.183,T)
  }
  for(const y of [.065,.226]){
    box(-2.672,-2.49,.034,.707,y,.155,oak)
    box(-2.635,-2.49,.041,.173,y+.075,.021,T)
  }
  // Bathroom: shower to the left on entry, WC ahead, basin and shelf to the right.
  box(-1.132,1.841,2.008,2.01,.001,.009,'c79f81')
  box(-.523,2.47,.766,.754,.011,.024,'d9b699')
  round(-.52,2.477,.035,.054,.054,.006,steel)
  box(-.52,2.826,.036,.04,.876,1.129,steel,.014)
  box(-.52,2.773,.311,.098,1.03,.046,steel,.02)
  round(-.52,2.694,1.852,.096,.096,.076,steel,'z')
  box(-.52,2.817,.04,.242,1.859,.034,steel)
  for(const x of [-.886,-.101])box(x,2.09,.03,.03,.035,1.94,steel)
  box(-.494,2.09,.812,.03,1.96,.035,steel)
  box(-.494,2.09,.812,.03,.028,.03,steel)
  base(-1.81,1.84,.455,.369,.317,enamel,.084)
  round(-1.801,1.84,.274,.253,.162,.14,milk,'y',1.21)
  round(-1.801,1.84,.417,.305,.196,.036,milk)
  round(-1.801,1.84,.454,.226,.129,.009,'b8c8cc')
  box(-2.049,1.84,.191,.432,.578,.384,milk,.042)
  box(-2.06,1.84,.069,.065,.375,.25,enamel)
  box(-.688,1.018,.522,.369,.653,.132,enamel,.06,true)
  round(-.688,1.062,.771,.312,.223,.078,milk)
  round(-.688,1.062,.85,.254,.168,.006,'b6d0d2')
  round(-.688,.883,.845,.019,.019,.152,T)
  box(-.688,.94,.027,.139,.97,.023,steel)
  round(-.688,.824,1.426,.311,.378,.032,'bdd0d3','z')
  for(const y of [.055,.377,.69,1.046])box(-1.774,.987,.44,.3,y,.033,O)
  for(const x of [-1.981,-1.573])for(const z of [.856,1.114])box(x,z,.029,.031,0,1.213,O)
  solid.push([-1.996,.83,-1.55,1.14])
  for(const y of [.092,.413,.727])box(-1.774,.987,.334,.257,y,.139,milk,.035)
}
