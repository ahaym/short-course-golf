// Alder Heath's landscape is decorative. The course file owns the playing surfaces.
const alderScenery={
 defaultSky:'morning',forest:false,foliage:'links',far:2400,
 teeColor:0xc93735,flagColor:0xca2736,rough:'#6e803d',fairway:'#82ab56',
 fairwayEdge:'#679348',teeTurf:'#92b35a',greenColor:'#acc96e',greenEdge:'#79a348',
 bunkerColor:'#f5e5c1',bunkerEdge:'#505627',bunkerEdgeWidth:1.35,sandLip:'#8968418c',
 stripes:true,mowingAngle:.57,
 paintRough(c,hole,xHalf,sMin,sMax){
  // Broken drifts of straw and flowering heather, painted before the cut grass.
  const random=d3.randomLcg(hole.yards)
  c.save()
  for(let i=0;i<1500;i++){
   const x=(random()*2-1)*xHalf,s=sMin+random()*(sMax-sMin)
   c.fillStyle=random()<.5?'#deb86222':'#334e2725'
   c.beginPath();c.ellipse(x,s,3+random()*10,5+random()*19,x*.01,0,Math.PI*2);c.fill()
  }
  const tones=['#69405d88','#96618899','#b985a488','#c89b5388','#4b5939aa']
  for(const side of [-1,1]){
   for(let s=-18;s<hole.yards+38;s+=3+random()*9){
    const x=hole.center(s)+side*(hole.width(s)+8+random()*21)
    const bloom=random()<.65
    for(let i=0;i<110;i++){
     const u=random()+random()-1,v=random()+random()-1
     c.fillStyle=tones[bloom?Math.floor(random()*3):3+Math.floor(random()*2)]
     c.beginPath();c.ellipse(x+u*7,s+v*13,.3+random()*1.5,.4+random()*2,.35,0,Math.PI*2);c.fill()
    }
   }
  }
  c.restore()
 },
 scenery({T,scene,hole,xHalf,sMin,sMax,height,tree,fescue,R}){
  // Connect the perimeter of the playable mesh to successively hazier ridges.
  const boundary=[]
  for(let i=0;i<4;i++)for(let j=0;j<160;j++){
   const u=j/160,x=xHalf*(2*u-1),s=sMin+u*(sMax-sMin)
   boundary.push([[x,sMin],[xHalf,s],[-x,sMax],[-xHalf,sMin+sMax-s]][i])
  }
  const vertices=[],colors=[],faces=[],count=boundary.length
  const middle=(sMax+sMin)/2
  const bands=[0,26,75,140,230,360,520,750,1020]
  const palette=[0x657937,0x566d32,0x485e32,0x536f41,0x415f47,0x536f60,0x55746e,0x627e81,0x799198]
  bands.forEach((distance,row)=>{
   const color=new T.Color(palette[row])
   boundary.forEach(([x,s],i)=>{
    const angle=Math.atan2(s-middle,x)
    const ridge=Math.sin(7*angle+row)+.45*Math.sin(17*angle-row)+.19*Math.sin(45*angle)
    const y=row===0?height(x,s)-.15:12+distance*.12+(7+distance*.03)*ridge
    vertices.push(x+distance*Math.cos(angle),y,-s-distance*Math.sin(angle))
    colors.push(color.r,color.g,color.b)
    if(row){
     const a=(row-1)*count+i,b=(row-1)*count+(i+1)%count
     faces.push(a,a+count,b,b,a+count,b+count)
    }
   })
  })
  const land=new T.BufferGeometry()
  land.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  land.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  land.setIndex(faces);land.computeVertexNormals()
  scene.add(new T.Mesh(land,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))

  // Mixed woodland on the skyline, with gaps for views into the valleys.
  const home=hole.name==='Home'||hole.name==='Double Plateau'
  for(let i=0;i<560;i++){
   const s=R(sMin+4,sMax-4),x=R(-xHalf+4,xHalf-4)
   if(s>hole.yards+55||s< -45||Math.abs(x)>94)
    tree(x,s,R(12,30),Math.floor(R(0,10)))
  }
  for(const side of [-1,1]){
   for(let s=-5;s<hole.yards+16;s+=R(12,24)){
    const edge=hole.center(s)+side*(hole.width(s)+12)
    for(let i=0;i<8;i++)fescue(edge+side*R(-4,8),s+R(-6,6),R(.8,1.8),i%6)
    if(R(0,1)<.72){
     const x=edge+side*R(8,22)
     for(let i=0;i<4;i++)tree(x+R(-7,7),s+R(-6,6),R(12,23),Math.floor(R(6,10)))
    }
   }
  }
  if(home)alderClubhouse(T,scene,hole.yards+39,height)
 }
}

// White clapboard pavilion overlooking the ninth and eighteenth greens.
function alderClubhouse(T,scene,s,height){
 const house=new T.Group()
 house.position.set(0,height(0,s),-s)
 scene.add(house)
 const material=color=>new T.MeshLambertMaterial({color})
 const ivory=material(0xffefce),slate=material(0x38444a),glass=material(0x264341)
 const brick=material(0x924e38),copper=material(0x517d70)
 const cube=new T.BoxGeometry()
 function block(x,y,z,w,h,d,mat){
  const part=new T.Mesh(cube,mat)
  part.position.set(x,y,z);part.scale.set(w,h,d);house.add(part)
  return part
 }
 function roof(x,y,w,d,h,mat){
  const cap=new T.Mesh(new T.ConeGeometry(1,h,4),mat)
  cap.geometry.rotateY(Math.PI/4)
  cap.scale.set(w/Math.SQRT2,1,d/Math.SQRT2)
  cap.position.set(x,y+h/2,0);house.add(cap)
 }
 block(0,0,0,43,9,14,brick)
 block(0,6,0,42,7,13,ivory)
 roof(0,9.5,45,16,6,slate)
 block(0,6.5,8,44,.5,5,slate)
 block(0,2.6,8,44,.5,5,ivory)
 for(let i=-8;i<=8;i++){
  const x=i*2.45
  block(x,4.5,6.55,1.45,2.8,.2,glass)
  block(x,8,6.55,1.25,1.8,.2,glass)
  block(x,4.5,10,.28,3.6,.28,ivory)
 }
 for(const x of [-14,14])block(x,12,0,1.5,6,1.7,brick)
 block(0,15,0,4,4,4,ivory)
 block(0,16,0,3,1.5,4.1,glass)
 roof(0,17,5.6,5.6,4,copper)
 block(0,22,0,.13,4,.13,slate)
 block(1.4,23,0,2.8,1.4,.08,material(0xb32f38))
}
