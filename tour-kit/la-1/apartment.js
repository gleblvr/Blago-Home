import uv from './uv.js'
import {furnish} from './furnishings.js'
import {patio} from './patio.js'
// LA 1, stage 3. Local axes: kitchen window at -Z, entrance at +X.
// All dimensions are estimates from the listing, in metres.
export default {
  name:'LA 1', atlas:'atlas.webp', uv,
  planView:[0,1.51], size:[7.9,7.9], center:[.43,.65,-.95],
  rooms:[
    {names:['Гостиная','Living room','סלון'],pin:[1.6,1.67],
     camera:[2.12,-.29,3.06,.29],photos:['2.jpg','4.jpg']},
    {names:['Кухня','Kitchen','מטבח'],pin:[1.75,-1.62],
     camera:[1.66,-.69,.43,.25],photos:['1.jpg','6.jpg']},
    {names:['Спальня','Bedroom','חדר שינה'],pin:[-1.73,-1.29],
     camera:[-.34,-2.21,-2.57,.38],photos:['7.jpg','3.jpg','8.jpg']},
    {names:['Санузел','Bathroom','חדר רחצה'],pin:[-1.04,1.92],
     camera:[-.212,1.32,-2.30,.49],photos:['5.jpg']},
    {names:['Двор','Yard','חצר'],pin:[-.8,-3.94],
     camera:[2.968,-3.375,-1.26,.25],photos:[]}
  ],
  contains:(x,z)=>
    (x> -3.23 && x<3.32 && z> -4.64 && z< -2.77) ||
    (x>3.1 && x<4.19 && z> -3.68 && z<.055) ||
    (x> -3.24 && x<3.14 && z> -2.78 && z<2.78 && (z<.75||x> -2.06)),
  locate:(x,z)=>z< -2.93||x>3.3?4:x<0?(z<.75?2:3):(z<-.65?1:0),
  build(models){
    const {H,L,box,finish,W}=models
    // Independent slabs keep the cutaway clear around the bathroom.
    box(1.65,0,3.3,5.86,-.12,.12,'dcc5a8')
    box(-1.7,-1.09,3.4,3.68,-.12,.12,'d9bfa1')
    box(-1.11,1.84,2.22,2.18,-.12,.12,'cba784')
    H(-3.4,-2.34,-2.93);H(-2.34,-.78,-2.93,true)
    H(-.78,.88,-2.93);H(.88,2.81,-2.93,true);H(2.81,3.3,-2.93)
    L(-2.93,.75,-3.4);H(-3.4,-2.22,.75);H(-2.22,0,.75)
    L(.75,2.93,-2.22);H(-2.22,0,2.93);H(0,3.3,2.93)
    const entry=[3.3,-.93,.01]
    L(-2.93,entry[1],entry[0]);L(entry[2],2.93,entry[0])
    box(entry[0],(entry[1]+entry[2])/2,.22,entry[2]-entry[1],0,.014,'a67e55')
    L(-2.93,-2.62,0);L(-1.73,.93,0);L(1.75,2.93,0)
    // The shower is recessed behind a short tiled return.
    L(2.08,2.93,-.98)
    patio(models)
    furnish(models)
    // Open leaf on the landing, with the same threshold in both views.
    box(3.76,.006,.851,.055,0,2.068,'b88252',0,true)
    box(4.1,-.04,.126,.065,.994,.035,'99958e')
    const cut=finish(2.65)
    const trim='f5eee4'
    function door(x,a,b){
      box(x,(a+b)/2,.13,b-a,2.09,.56,W)
      for(const z of [a,b])box(x,z,.17,.055,0,2.12,trim)
      box(x,(a+b)/2,.17,b-a,2.08,.055,trim)

    }
    door(...entry);door(0,-2.62,-1.73);door(0,.93,1.75)
    for(const [x,w] of [[-1.56,1.56],[1.845,1.93]]){
      box(x,-2.93,w,.15,2.18,.05,trim)
      box(x,-2.93,.055,.14,1,1.2,trim)
      box(x,-2.93,w,.18,.98,.045,trim)

    }
    box(1.65,0,3.3,5.86,2.65,.09,W)
    box(-1.7,-1.09,3.4,3.68,2.65,.09,W)
    box(-1.11,1.84,2.22,2.18,2.65,.09,W)
    return cut
  }
}
