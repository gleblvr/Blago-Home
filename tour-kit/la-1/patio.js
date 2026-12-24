export function patio({box,table,chair,D,O,M,T}){
  // A short landing joins the gate to the existing entrance without moving it.
  box(-.05,-3.89,6.7,1.92,-.13,.13,'cfbda4')
  box(3.84,-1.795,1.08,3.99,-.13,.13,'bcae99')
  for(let i=0;i<17;i++)for(let j=0;j<5;j++)
    box(-3.203+i*.394,-3.123-j*.384,.388,.378,0,.008,['dfd2bd','d7c6ae','d9cbb6'][(i+j*j)%3])
  // Mango-style timber pickets over a low plinth.
  function fence(x,z,n,across){
    const w=across?n*.1:.11,d=across?.11:n*.1
    box(x,z,w,d,0,.54,'af9b80',0,true)
    for(let i=0;i<n;i++){
      const offset=(i-(n-1)/2)*.1
      box(x+(across?offset:0),z+(across?0:offset),across?.096:.09,across?.09:.096,.54,1.04,i%2?O:'ad7747')
    }
    box(x,z,w,d,1.58,.046,D)
  }
  fence(-.05,-4.83,67,true);fence(-3.38,-3.89,19,false);fence(3.3,-4.33,10,false)
  for(const z of [-3.79,-2.95])box(3.3,z,.105,.095,0,1.94,D,0,true)
  // Open gate, hinged at the rear post. The walkway stays clear.
  for(let i=0;i<12;i++)box(2.899,-3.793,.784,.066,.04+i*.15,.144,['845540','744733','80513b'][i%3])
  for(const x of [2.56,3.23])box(x,-3.833,.052,.046,.04,1.8,M)
  box(2.588,-3.746,.063,.047,.92,.212,M)
  box(2.669,-3.705,.19,.036,1.052,.031,T)
  box(2.9,-3.793,.8,.06,.01,.031,D,0,true)
  // Exactly three chairs, with an uninterrupted path along the window wall.
  table(1.192,-4.104,1.155,.622,.748,'946141')
  for(const [x,z,dx,dz] of [[.326,-4.15,-1,0],[2.052,-4.15,1,0],[1.19,-4.553,0,-1]])
    chair(x,z,dx,dz,'70412c')
  for(const y of [.12,.65,1])box(4.345,-1.79,.046,3.98,y,.05,M)
  for(let i=0;i<=8;i++)box(4.345,.185-i*.49,.039,.04,0,1.04,M)
}
