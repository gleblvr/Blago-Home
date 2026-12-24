// LA 1, stage 1. Local axes: kitchen window at -Z, entrance at +X.
// All dimensions are estimates from the listing, in metres.
export default {
  name:'LA 1',
  size:[6.75,5.95], center:[0,.65,0],
  rooms:[
    {names:['Гостиная','Living room','סלון'],pin:[1.6,1.67],
     camera:[2.77,.52,-2.22,.24],photos:['2.jpg','4.jpg']},
    {names:['Кухня','Kitchen','מטבח'],pin:[1.75,-1.62],
     camera:[.58,-.74,.46,.26],photos:['1.jpg','6.jpg']},
    {names:['Спальня','Bedroom','חדר שינה'],pin:[-1.73,-1.29],
     camera:[-.39,-2.15,-2.03,.26],photos:['7.jpg','3.jpg','8.jpg']},
    {names:['Санузел','Bathroom','חדר רחצה'],pin:[-1.04,1.92],
     camera:[-.31,1.34,-1.84,.28],photos:['5.jpg']}
  ],
  contains:(x,z)=>x> -3.24 && x<3.14 && z> -2.78 && z<2.78 && (z<.75||x> -2.06),
  locate:(x,z)=>x<0?(z<.75?2:3):(z<-.65?1:0),
  build({H,L,box,finish,W}){
    // Independent slabs keep the cutaway clear around the bathroom.
    box(1.65,0,3.3,5.86,-.12,.12,'dcc5a8')
    box(-1.7,-1.09,3.4,3.68,-.12,.12,'d9bfa1')
    box(-1.11,1.84,2.22,2.18,-.12,.12,'cba784')
    H(-3.4,-2.34,-2.93);H(-2.34,-.78,-2.93,true)
    H(-.78,.88,-2.93);H(.88,2.81,-2.93,true);H(2.81,3.3,-2.93)
    L(-2.93,.75,-3.4);H(-3.4,0,.75)
    L(.75,2.93,-2.22);H(-2.22,3.3,2.93)
    L(-2.93,-.93,3.3);L(.01,2.93,3.3)
    L(-2.93,-2.62,0);L(-1.73,.93,0);L(1.75,2.93,0)
    // The shower is recessed behind a short tiled return.
    L(2.08,2.93,-.98)
    const cut=finish(2.65)
    const timber='b88252',trim='f5eee4'
    function door(x,a,b,closed=false){
      box(x,(a+b)/2,.13,b-a,2.09,.56,W)
      for(const z of [a,b])box(x,z,.17,.055,0,2.12,trim)
      box(x,(a+b)/2,.17,b-a,2.08,.055,trim)
      if(closed){
        box(x,(a+b)/2,.06,b-a,0,2.08,timber,0,true)
        box(x-.062,a+.12,.08,.2,.98,.035,'99958e')
      }
    }
    door(3.3,-.93,.01,true);door(0,-2.62,-1.73);door(0,.93,1.75)
    for(const [x,w] of [[-1.56,1.56],[1.845,1.93]]){
      box(x,-2.93,w,.04,1,1.2,'bcd2da')
      box(x,-2.93,.055,.14,1,1.2,trim)
      box(x,-2.93,w,.18,.98,.045,trim)
      for(let i=0;i<14;i++)box(x,-2.967,w,.018,1.04+i*.083,.021,'889ea7')
    }
    box(1.65,0,3.3,5.86,2.65,.09,W)
    box(-1.7,-1.09,3.4,3.68,2.65,.09,W)
    box(-1.11,1.84,2.22,2.18,2.65,.09,W)
    return cut
  }
}
