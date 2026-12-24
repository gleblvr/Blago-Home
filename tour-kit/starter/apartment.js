// Example only. Distances in metres, angles in radians. +X east, +Z south.
export default {
  name: 'Demo',
  size: [7,5],
  center: [0,.65,0],
  rooms: [
    { names:['Гостиная','Living room','סלון'], pin:[-1.75,0],
      camera:[-1.5,1.8,0,.22], photos:[] },
    { names:['Спальня','Bedroom','חדר שינה'], pin:[1.75,0],
      camera:[.6,1.65,.38,.27], photos:[] }
  ],
  contains: (x,z) => Math.abs(x)<3.3 && Math.abs(z)<2.3,
  locate: (x,z) => x<0 ? 0 : 1,
  build({box,H,L,sofa,table,bed,counter,finish}){
    box(0,0,7,5,-.12,.12,'decfb4')
    H(-3.5,-2.5,-2.5)
    H(-2.5,-1,-2.5,true)
    H(-1,3.5,-2.5)
    H(-3.5,3.5,2.5)
    L(-2.5,2.5,-3.5)
    L(-2.5,2.5,3.5)
    // Door in partition at Z=0.5 … 1.5.
    L(-2.5,.5,0)
    L(1.5,2.5,0)
    sofa(-1.8,-1.88,2,0,'3b7273')
    table(-1.8,-.65,1,.58,.42,'ad754f')
    counter(-3.1,1,.62,2)
    bed(2,-1.3,1.6,-1,'7faabb')
    const cut=finish()
    box(0,1,.13,1,2.15,.57,'fffaf0')
    box(0,0,7,5,2.72,.08,'fffaf0')
    return cut
  }
}
