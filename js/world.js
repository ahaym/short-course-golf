// Write the same grid and triangle diagonal used by ground() directly into
// upload buffers. PlaneGeometry builds temporary JS arrays for the whole grid.
function terrainGrid(nx,nz,width,depth,sMax,height){
 const stride=nx+1,count=stride*(nz+1)
 const positions=new Float32Array(count*3),uv=new Float32Array(count*2)
 const indices=count>65535?new Uint32Array(nx*nz*6):new Uint16Array(nx*nz*6)
 for(let row=0,k=0,i=0;row<=nz;row++){
  const z=Math.fround(row*depth/nz-sMax)
  for(let col=0;col<=nx;col++,k++){
   const x=Math.fround(col*width/nx-width/2)
   positions[3*k]=x
   positions[3*k+1]=height(x,-z)
   positions[3*k+2]=z
   uv[2*k]=col/nx
   uv[2*k+1]=1-row/nz
   if(row===nz||col===nx)continue
   indices[i++]=k;indices[i++]=k+stride;indices[i++]=k+1
   indices[i++]=k+stride;indices[i++]=k+stride+1;indices[i++]=k+1
  }
 }
 const land=new THREE.BufferGeometry()
 land.setAttribute('position',new THREE.BufferAttribute(positions,3))
 land.setAttribute('uv',new THREE.BufferAttribute(uv,2))
 land.setIndex(new THREE.BufferAttribute(indices,1))
 land.computeVertexNormals()
 return land
}

// The ball still collides with the full height grid. For display,
// connect fewer of its vertices away from the ball. Whole rows
// and columns share the same spacing so adjacent cells cannot crack.
function terrainDetail(land,nx,nz,width,depth,sMax){
 const stride=nx+1
 const dx=width/nx,dz=depth/nz
 const step=4
 const columns=new Uint16Array(nx+1),rows=new Uint16Array(nz+1)
 function sample(axis,n,spacing,center){
  let count=0
  for(let i=0;i<n;){
   axis[count++]=i
   i+=Math.abs(i*spacing-center)<=28?1:step
  }
  axis[count++]=n
  return count
 }
 let lastX,lastZ
 const index=land.index
 index.setUsage(THREE.DynamicDrawUsage)
 return position=>{
  // Snap the detail window so the index buffer stays fixed on most frames.
  const x=Math.round(position.x/12)*12,z=Math.round(position.z/12)*12
  if(lastX===x&&lastZ===z)return
  lastX=x;lastZ=z
  const w=sample(columns,nx,dx,x+width/2)
  const h=sample(rows,nz,dz,z+sMax)
  const ids=index.array
  let k=0
  for(let j=1;j<h;j++){
   const top=rows[j-1]*stride,bottom=rows[j]*stride
   for(let i=1;i<w;i++){
    const a=top+columns[i-1],b=bottom+columns[i-1],c=top+columns[i],d=bottom+columns[i]
    ids[k++]=a;ids[k++]=b;ids[k++]=c
    ids[k++]=b;ids[k++]=d;ids[k++]=c
   }
  }
  land.setDrawRange(0,k)
  index.clearUpdateRanges()
  index.addUpdateRange(0,k)
  index.needsUpdate=true
 }
}

// Share one draw per cutout material. Keep camera-facing rotation and hide
// nearby obstructions without allocating a new object per plant per frame.
function foliageBatches(scene,plants){
 const T=THREE,plane=new T.PlaneGeometry(1,1)
 const batches=[]
 for(const [material,items] of plants){
  const mesh=new T.InstancedMesh(plane,material,items.length)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  scene.add(mesh)
  batches.push({mesh,items})
 }
 const inverse=new T.Quaternion(),rotation=new T.Quaternion(),angles=new T.Euler()
 const local=new T.Vector3(),matrix=new T.Matrix4()
 return (camera,yaw,pitch,distance)=>{
  inverse.copy(camera.quaternion).invert()
  rotation.setFromEuler(angles.set(-Math.max(0,pitch-.62)*.84,yaw,0))
  for(const {mesh,items} of batches){
   let count=0
   for(const {position,scale} of items){
    local.copy(position).sub(camera.position).applyQuaternion(inverse)
    if(local.z<0&&local.z>-distance*.82&&Math.abs(local.x)<scale.x*.55+2&&Math.abs(local.y)<scale.y*.55)continue
    mesh.setMatrixAt(count++,matrix.compose(position,rotation,scale))
   }
   mesh.count=count
   mesh.instanceMatrix.needsUpdate=true
  }
 }
}

// Build one hole. Keep textures, terrain masks and scene construction local.
function buildWorld(course,hole,renderer){
 const {yards,tee:teeHeight,green:greenHeight,slope}=hole
 const longHole=yards>170||!!hole.span||!!hole.spanZ
 const defFar=Math.max(220,yards+65), defDepth=defFar+100
 const spanX=hole.spanX||hole.span||320, spanZ=hole.spanZ||hole.span||defDepth, maxSpan=Math.max(spanX,spanZ)
 const xHalf=spanX/2, sMin=hole.sMin??-100, sMax=sMin+spanZ, zCenter=(sMin+sMax)/2
 const camFar=Math.max(650,course.far||Math.max(yards*4,maxSpan*4.5))
 const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(40,1,.06,camFar)
 const reduced=renderer.pixelBudget===reducedPixelBudget
 const rand=d3.randomLcg(.385), R=(a,b)=>a+(b-a)*rand()
 const limit=reduced?1024:1792
 const scale=maxSpan>320?Math.min(6,limit/maxSpan):limit/320, texW=Math.round(spanX*scale), texH=Math.round(spanZ*scale)
 function canvas(w,h=w){let el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d',{willReadFrequently:true})}
 const c=canvas(texW,texH)
 c.translate(xHalf*scale,sMax*scale);c.scale(scale,-scale)
 // Draw the same paths twice so turf colors never determine the lie.
 // Red marks sand, green distinguishes fairway and putting surface, blue marks water.
 const surfaces={
  fairway:[course.fairway||'#83a943',course.fairwayEdge||'#608831',5,'#007800'],
  tee:[course.teeTurf||'#9bbc55',course.fairwayEdge||'#6e973c',2,'#007800'],
  surround:['#749537',null,0,'#000000'],
  green:[course.greenColor||'#afc962',course.greenEdge||'#759939',3,'#00ff00'],
  bunker:[course.bunkerColor||'#fff8e5',course.bunkerEdge||'#53662e',course.bunkerEdgeWidth||.85,'#ff0000'],
  water:['#245169','#52672e',1,'#0000ff']
 }
 const outline=d3.line().curve(d3.curveCatmullRomClosed.alpha(.5)).context(c)
 function paint(maskPass){
  function patches(shapes,[color,edge,width,code],stripes=false){
   for(const shape of shapes||[]){
    c.beginPath();outline(shape)
    if(edge){c.strokeStyle=maskPass?'#000000':edge;c.lineWidth=width;c.stroke()}
    c.fillStyle=maskPass?code:color;c.fill()
    if(!maskPass&&course.sandLip&&code===surfaces.bunker[3]){
     c.save();c.clip();c.translate(.45,-.36)
     c.beginPath();outline(shape);c.strokeStyle=course.sandLip;c.lineWidth=1.15;c.stroke();c.restore()
    }
    if(!maskPass&&stripes){
     c.save();c.clip()
     if(course.mowingAngle){
      c.translate(0,yards/2);c.rotate(course.mowingAngle)
      c.fillStyle='rgba(255,255,215,.085)'
      for(let sx=-maxSpan;sx<maxSpan;sx+=16)c.fillRect(sx,-maxSpan,8,2*maxSpan)
      c.rotate(-2*course.mowingAngle)
      c.fillStyle='rgba(17,66,35,.075)'
      for(let sx=-maxSpan;sx<maxSpan;sx+=16)c.fillRect(sx,-maxSpan,8,2*maxSpan)
      c.restore()
      continue
     }
     c.fillStyle='rgba(255,255,220,0.065)'
     for(let sx=-xHalf;sx<xHalf;sx+=14)c.fillRect(sx,sMin,7,spanZ)
     c.restore()
    }
   }
  }
  if(!maskPass&&hole.mounds&&course.moundColor){
   for(const [mx,ms,mr] of hole.mounds){
    const g=c.createRadialGradient(mx,ms,mr*.12,mx,ms,mr*1.12)
    g.addColorStop(0,course.moundColor)
    g.addColorStop(.55,course.moundMid||course.moundColor)
    g.addColorStop(1,'rgba(0,0,0,0)')
    c.fillStyle=g;c.beginPath();c.arc(mx,ms,mr*1.12,0,PI*2);c.fill()
   }
  }
  patches(hole.fairways,surfaces.fairway,!!course.stripes)
  const r=yards<=30?2:6
  patches(hole.tees||[[[-r,-r],[r,-r],[r,r],[-r,r]]],surfaces.tee)
  patches(hole.surrounds,surfaces.surround)
  patches(hole.greens,surfaces.green,!!course.stripes)
  patches(hole.bunkers,surfaces.bunker)
  patches(hole.water,surfaces.water)
 }
 // Reuse the drawing canvas. Keep only the three bytes per cell needed
 // for lies, bunker depth and shoreline height. Read back in short strips.
 const lies=new Uint8Array(texW*texH),sandMask=new Uint8Array(lies.length),lakeMask=new Uint8Array(lies.length)
 const lieNames=['Rough','Fairway','Green','Sand']
 function strips(ctx,visit){
  for(let y=0;y<texH;y+=64){
   const pixels=ctx.getImageData(0,y,texW,Math.min(64,texH-y))
   visit(pixels,y)
  }
 }
 function buildMasks(){
  c.fillStyle='#000';c.fillRect(-xHalf,sMin,spanX,spanZ)
  paint(true)
  strips(c,({data},y)=>{
   for(let i=0,j=y*texW;i<data.length;i+=4,j++)
    lies[j]=data[i]>128?3:data[i+1]===255?2:data[i+1]===120?1:0
  })
  const a=canvas(texW,texH)
  a.filter='blur('+1.25*scale+'px)'
  a.drawImage(c.canvas,0,0)
  strips(a,({data},y)=>{
   for(let i=0,j=y*texW;i<data.length;i+=4,j++){
    sandMask[j]=data[i]
    lakeMask[j]=data[i+2]
   }
  })
  a.canvas.width=0
 }
 buildMasks()
 c.fillStyle=course.rough||'#59813b';c.fillRect(-xHalf,sMin,spanX,spanZ)
 course.paintRough?.(c,hole,xHalf,sMin,sMax)
 paint(false)
 course.paintTargets?.(c,hole)
 // Keep the bank local to the shoreline. A wider blur used to lower even
 // the cup on short holes. Ignore the faint tail of the mask, then ease
 // down to the pond floor, crossing water level near the drawn edge.
 function bankDepth(coverage){
  const t=clamp((coverage-12)/(180-12))
  return t*t*(3-2*t)
 }
 const mounds=hole.mounds||[]
 function height(x,s){
  if(course.practice)return teeHeight
  const i=clamp(Math.floor((sMax-s)*scale),0,texH-1)*texW+clamp(Math.floor((x+xHalf)*scale),0,texW-1)
  const lake=bankDepth(lakeMask[i])
  const sand=clamp(sandMask[i]/195)
  // On chip holes the normal tee and green blending zones overlap.
  // Join the level tee to the sloped putting surface across the apron.
  if(yards<=30){
   const t=clamp((s-2)/(yards*.6-2))
   const surface=greenHeight+slope[0]*x+slope[1]*(s-yards)
   return (teeHeight+(surface-teeHeight)*t*t*(3-2*t))*(1-lake)-1.38*lake-.5*sand
  }
  let flat=clamp((17-hypot(s-yards,x))/6);flat=flat*flat*(3-2*flat)
  const level=hole.terrain?hole.terrain(x,s):greenHeight-.2+(teeHeight-greenHeight-.05)*clamp((yards-20-s)/(yards-27))**1.6
  const backRise=longHole&&!hole.terrain?Math.min(3.5,Math.max(0,s-yards-22)*.03):Math.max(0,s-yards-18)*.09
  const roll=longHole&&!hole.terrain?(.48*sin(x*.055+s*.02)*cos(s*.045)+.32*sin(x*.11-s*.06)):(.78*sin(x*.12+s*.03)*cos(s*.1)+.48*sin(x*.27-s*.14)+.35*cos(s*.29+x*.08))
  let hill=level+roll+backRise
  if(mounds.length){
   for(const [mx,ms,mr,mh] of mounds){
    const u=hypot(x-mx,s-ms)/mr
    if(u<1){const q=1-u*u;hill+=mh*q*q}
   }
  }
  let tee=clamp((hypot(x,s)-9)/8)
  // Blend shaped greens back into the apron on the same mesh used for ball contact.
  const relief=flat&&hole.contour?hole.contour(x,s-yards):.035*(cos(.22*x)-1)
  const surface=greenHeight+slope[0]*x+slope[1]*(s-yards)+relief
  return (teeHeight*(1-tee)+tee*(hill*(1-flat)+flat*surface))*(1-lake)-1.38*lake-(course.bunkerDepth||.81)*sand
 }
 strips(c,(pix,row)=>{
  const data=pix.data
  for(let y=row,i=0;y<row+pix.height;y++)for(let x=0;x<texW;x++,i+=4){
   let k=1+R(-.075,.075)+.026*sin(y*.062+x*.019)+.018*sin(x*.18)*cos(y*.127)+.023*sin(x*.036+y*.025)*sin(y*.008)
   for(let j=0;j<3;j++)data[i+j]*=k
  }
  c.putImageData(pix,0,row)
 })
 function tex(a){let t=new T.CanvasTexture(a.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=reduced?1:4;return t}
 function mesh(g,m,x=0,y=0,s=0){let o=new T.Mesh(g,m);o.position.set(x,y,-s);scene.add(o);return o}
 const density=useCompactGrid()||reduced?1:1.5
 const segsX=Math.min(640,Math.max(160,Math.round(spanX*density))), segsZ=Math.min(1280,Math.max(160,Math.round(spanZ*density)))
 const land=terrainGrid(segsX,segsZ,spanX,spanZ,sMax,height)
 const pos=land.attributes.position
 const updateTerrain=terrainDetail(land,segsX,segsZ,spanX,spanZ,sMax)
 const turf=tex(c)
 mesh(land,new T.MeshLambertMaterial({map:turf}))
 const hemi=new T.HemisphereLight(0xfffdf2,0x8fa665,1.73);scene.add(hemi)
 const sun=new T.DirectionalLight(0xfff4d7,2.25);sun.position.set(65,74,28);scene.add(sun)
 scene.background=new T.Color(course.sky??0xb7dcef);scene.fog=new T.FogExp2(course.fog??0xd8e7e8,Math.min(.00275,.55/yards))
 const sky=typeof createSky==='function'?createSky(scene,sun,hemi,course,camFar*.82,hole.bearing||0):null
 const water=new T.PlaneGeometry(spanX,spanZ,Math.round(segsX/4),Math.round(segsZ/4));water.rotateX(-PI/2)
 for(let i=0;i<water.attributes.position.count;i++)water.attributes.position.setY(i,R(-.055,.055))
 water.computeVertexNormals()
 const waves=canvas(512)
 for(let i=0;i<15000;i++){
  waves.fillStyle='rgba(208,238,255,'+R(.015,.18)+')';waves.fillRect(R(0,512),R(0,512),R(2,25),R(.5,2))
 }
 let ripple=tex(waves);ripple.wrapS=ripple.wrapT=T.RepeatWrapping;ripple.repeat.set(Math.max(4,Math.round(11*spanX/320)),Math.max(4,Math.round(11*spanZ/320)))
 const waterMat=new T.MeshPhongMaterial({bumpMap:ripple,bumpScale:.33,color:course.sea??0x184353,specular:0xc6e5ff,shininess:course.waterShine||32})
 // Dry holes above sea level never expose the water plane.
 land.computeBoundingBox()
 if(land.boundingBox.min.y<=.055||course.reflectiveWater)mesh(water,waterMat,0,0,zCenter)
 if(sky&&course.reflectiveWater){
  sky.onChange(p=>{
   if(p.waterColor)waterMat.color.setHex(p.waterColor)
   if(p.waterSpec)waterMat.specular.setHex(p.waterSpec)
   waterMat.shininess=p.sunEl<18?95:42
  })
 }
 // Procedural tree cutouts, turned about the vertical axis with the camera.
 function treeArt(n){
  const k=reduced?.375:.75
  let a=canvas(512*k,768*k),pine=n<6,floral=n>9
  a.scale(k,k)
  function line(x,y,X,Y,w,col){a.strokeStyle=col;a.lineWidth=w;a.beginPath();a.moveTo(x,y);a.lineTo(X,Y);a.stroke()}
  let lean=R(-32,32)
  line(256,768,256+lean,78,pine?12:22,'#48392d');line(260,768,261+lean,78,4,'#896c4d')
  let clusters=[]
  for(let i=0;i<55;i++){
   let t=rand(),y=75+t*(pine?340:535),x=256+lean+R(-1,1)*(pine?50+130*t:183*Math.sqrt(1-(2*t-1)**2))
   line(256+lean*(1-y/768),y+R(55,144),x,y,4,'#473c2d')
   clusters.push([x,y,R(30,69)])
  }
  for(let [x,y,r] of clusters.sort((a,b)=>b[1]-a[1])){
   let hue=floral?(n==10?341:358):R(75,108),light=floral?(n==10?45:79):R(17,31)
   for(let i=0;i<65;i++){
    let u=R(-1,1),v=R(-1,1)*Math.sqrt(1-u*u)
    a.fillStyle='hsl('+hue+','+(floral?72:37)+'%,'+(light+u*6-v*9+R(-7,7))+'%)'
    for(let j=0;j<10;j++)a.fillRect(x+u*r+R(-14,14),y+v*r*.8+R(-13,13),R(2,10),R(2,8))
   }
  }
  return new T.MeshBasicMaterial({map:tex(a),alphaTest:.48,side:T.DoubleSide})
 }
 function fescueArt(n){
  let a=canvas(256,256),reed=n>=4,flower=n===5
  // Natural olive-green base blending into warm golden-straw tips (lit via MeshLambertMaterial).
  for(let i=0;i<(reed?95:135);i++){
   let bx=128+R(-84,84),lean=R(-56,56),top=R(reed?42:96,184)
   const g=a.createLinearGradient(bx,256,bx+lean,top)
   g.addColorStop(0,'hsl('+R(82,102)+','+R(32,44)+'%,'+R(18,26)+'%)')
   g.addColorStop(0.58,'hsl('+R(64,82)+','+R(34,46)+'%,'+R(28,38)+'%)')
   g.addColorStop(1,'hsl('+R(42,54)+','+R(38,54)+'%,'+R(40,52)+'%)')
   a.strokeStyle=g;a.lineWidth=R(2.0,4.0)
   a.beginPath();a.moveTo(bx,256);a.quadraticCurveTo(bx+lean*.4,(256+top)*.54,bx+lean,top);a.stroke()
   if(flower&&i%8===0){
    a.fillStyle=rand()<.5?'#f2d16b':rand()<.5?'#f5efe0':'#e69cb3'
    a.beginPath();a.arc(bx+lean,top+R(0,12),R(2.4,4.5),0,PI*2);a.fill()
   } else if(reed&&!flower&&i%4===0){
    a.fillStyle='hsl(38,32%,'+R(46,58)+'%)';a.beginPath();a.ellipse(bx+lean,top,3.6,9,lean*.008,0,PI*2);a.fill()
   }
  }
  return new T.MeshLambertMaterial({map:tex(a),alphaTest:.32,side:T.DoubleSide})
 }
 const links=course.foliage==='links'
 const mats=d3.range(12).map(treeArt),fescueMats=links?d3.range(6).map(fescueArt):[],plants=new Map()
 function plant(material,x,y,s,w,h){
  if(!plants.has(material))plants.set(material,[])
  plants.get(material).push({position:new V(x,y,-s),scale:new V(w,h,1)})
 }
 function tree(x,s,h,n,shadow=true){
  let w=h*(n<6?.49:n<10?.88:1.35),y=height(x,s)
  if(y<.5)return
  plant(mats[n],x,y+h*.49-.16,s,w,h)
  if(shadow){
   c.save();c.translate(x,s);c.rotate(-.36);c.scale(h*.7,w*.47)
   let g=c.createRadialGradient(-.75,0,0,-.75,0,1);g.addColorStop(0,'#0b2118a6');g.addColorStop(.72,'#11271d67');g.addColorStop(1,'#19281300');c.fillStyle=g;c.fillRect(-1.75,-1,2,2);c.restore()
  }
 }
 function fescue(x,s,h,n){
  let y=height(x,s)
  if(y<.45)return
  plant(fescueMats[n%fescueMats.length],x,y+h*.44-.2,s,h*2.15,h)
 }
 if(course.forest!==false&&!links)for(let i=0;i<880;i++){
  let x=R(-xHalf+15,xHalf-15),s=R(sMin+8,sMax-8)
  if(s>sMax-52||x< -88||x>95||s< -55)tree(x,s,R(13,34),Math.floor(R(0,10)))
 }
 for(let [x,s,count] of hole.groves||[]){
  if(links){
   for(let i=0;i<count*4;i++)fescue(x+R(-16,16),s+R(-16,16),R(1.0,2.2),Math.floor(R(0,6)))
  } else {
   for(let i=0;i<count;i++)tree(x+R(-6,6),s+R(-6,6),R(18,30),Math.floor(R(0,6)))
   if(course.forest!==false)for(let i=0;i<count*3;i++)tree(x+R(-9,9),s+R(-7,7),R(1.3,2.5),rand()<.4?10:rand()<.5?11:7)
  }
 }
 if(typeof course.scenery==='function'){
  course.scenery({scene,T,course,hole,height,span:maxSpan,spanX,spanZ,xHalf,sMin,sMax,zCenter,sky,canvas,tex,mesh,tree,fescue,waterMat,ripple,R})
 }
 const orientPlants=foliageBatches(scene,plants)
 turf.needsUpdate=true
 const base=height(0,yards),basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
 const pole=mesh(new T.CylinderGeometry(.014,.014,2.55),basic(0x32362a),0,base+1.27,yards)
 let flag=new T.PlaneGeometry(1.05,.62,24,2)
 for(let i=0;i<flag.attributes.position.count;i++){let a=flag.attributes.position,x=a.getX(i)+.525;a.setXYZ(i,-x,a.getY(i)-x*.09,.11*sin(x*8))}
 const pennant=mesh(flag,basic(course.flagColor??0xffcf00),0,base+2.25,yards)
 const markerOffset=course.teeMarkerOffset??(yards<=30?1.6:4)
 for(let x of [-markerOffset,markerOffset])mesh(new T.SphereGeometry(.16),new T.MeshLambertMaterial({color:course.teeColor??0xffffff}),x,teeHeight+.14,0)
 const ball=mesh(new T.SphereGeometry(.029),basic(0xffffff),0,teeHeight+.04,0)
 const cup=mesh(new T.CircleGeometry(.059,48),basic(0x162317),0,base+.006,yards)
 cup.rotation.x=-PI/2
 const labels=[]
 const routeCenter=hole.center||(()=>0)
 function guidePoint(s,lift){
  const x=routeCenter(s)
  return new T.Vector3(x,height(x,s)+lift,-s)
 }
 let route
 if(hole.route&&hole.route.length>=2){
  const sampledRoute=[]
  for(let r=0;r<hole.route.length-1;r++){
   const [x0,s0]=hole.route[r],[x1,s1]=hole.route[r+1],segLen=Math.max(1,Math.round(hypot(x1-x0,s1-s0)))
   for(let k=0;k<segLen;k++){const t=k/segLen;sampledRoute.push([x0+(x1-x0)*t,s0+(s1-s0)*t])}
  }
  sampledRoute.push(hole.route[hole.route.length-1])
  const step=yards<=30?5:yards>200?50:25
  let cum=0,nextMark=step
  for(let k=1;k<sampledRoute.length;k++){
   const [x0,s0]=sampledRoute[k-1],[x1,s1]=sampledRoute[k]
   cum+=hypot(x1-x0,s1-s0)
   if(cum>=nextMark&&cum<yards-(step===5?3:step*.5)){
    let a=canvas(256,96);a.fillStyle='#0d3328ef';a.beginPath();a.roundRect(3,3,250,90,45);a.fill();a.fillStyle='#fff5cc';a.font='bold 46px Arial';a.textAlign='center';a.fillText(nextMark+' yd',128,64)
    let sp=new T.Sprite(new T.SpriteMaterial({map:tex(a),depthTest:false}));sp.position.set(x1,height(x1,s1)+(yards<=30?1.4:3.9),-s1);sp.visible=false;sp.renderOrder=10;labels.push(sp);scene.add(sp)
    nextMark+=step
   }
  }
  {
   let a=canvas(256,96);a.fillStyle='#0d3328ef';a.beginPath();a.roundRect(3,3,250,90,45);a.fill();a.fillStyle='#fff5cc';a.font='bold 46px Arial';a.textAlign='center';a.fillText(yards+' yd',128,64)
   let sp=new T.Sprite(new T.SpriteMaterial({map:tex(a),depthTest:false}));sp.position.set(0,height(0,yards)+(yards<=30?1.4:3.9),-yards);sp.visible=false;sp.renderOrder=10;labels.push(sp);scene.add(sp)
  }
  route=new T.Line(new T.BufferGeometry().setFromPoints(sampledRoute.map(([x,s])=>new T.Vector3(x,height(x,s)+.32,-s))),new T.LineDashedMaterial({color:0xffefb3,dashSize:longHole?2.2:1,gapSize:longHole?1.5:.8}))
 } else {
  for(let s of [...(yards<=30?d3.range(5,yards-3,5):yards>200?d3.range(50,yards-24,50):d3.range(25,yards-9,25)),yards]){
   let a=canvas(256,96);a.fillStyle='#0d3328ef';a.beginPath();a.roundRect(3,3,250,90,45);a.fill();a.fillStyle='#fff5cc';a.font='bold 46px Arial';a.textAlign='center';a.fillText(Math.round(hypot(routeCenter(s),s))+' yd',128,64)
   let sp=new T.Sprite(new T.SpriteMaterial({map:tex(a),depthTest:false}));sp.position.copy(guidePoint(s,yards<=30?1.4:3.9));sp.visible=false;sp.renderOrder=10;labels.push(sp);scene.add(sp)
  }
  route=new T.Line(new T.BufferGeometry().setFromPoints(d3.range(yards+1).map(s=>guidePoint(s,.32))),new T.LineDashedMaterial({color:0xffefb3,dashSize:1,gapSize:.8}))
 }
 route.computeLineDistances();route.visible=false;scene.add(route)
 // Sample the same triangles used by the renderer.
 const gridRateX=segsX/spanX, gridRateZ=segsZ/spanZ, stride=segsX+1
 function ground(x,z){
  const i=clamp((x/M+xHalf)*gridRateX,0,segsX-.001),j=clamp((sMax+z/M)*gridRateZ,0,segsZ-.001)
  let k=Math.floor(j)*stride+Math.floor(i),u=i%1,v=j%1
  return M*(u+v<=1?pos.getY(k)*(1-u-v)+pos.getY(k+1)*u+pos.getY(k+stride)*v:
  pos.getY(k+stride+1)*(u+v-1)+pos.getY(k+stride)*(1-u)+pos.getY(k+1)*(1-v))
 }
 function normal(p){
  let d=.18,x=p.x,z=p.z
  return new V(ground(x-d,z)-ground(x+d,z),2*d,ground(x,z-d)-ground(x,z+d)).normalize()
 }
 const oobX=hole.oobX||(longHole?Math.min(xHalf-18,165):85)
 const oobBack=hole.oobBack??(longHole?Math.max(sMin+12,-55):-35)
 const oobFront=hole.oobFront??Math.min(sMax-12,Math.max(185,yards+65))
 function lieAt(p){
  let x=p.x/M,s=-p.z/M
  if(Math.abs(x)>oobX||s<oobBack||s>oobFront)return 'Out'
  if(ground(p.x,p.z)<=0)return 'Water'
  const i=clamp(Math.floor((sMax-s)*scale),0,texH-1)*texW+clamp(Math.floor((x+xHalf)*scale),0,texW-1)
  return lieNames[lies[i]]
 }
 const view=d3.select(renderer.domElement)
 if(renderer.mapView)renderer.setCourse({terrain:c.canvas,scale,xHalf,sMax,ball,cup,labels,pennant})
 return {scene,camera,view,orientPlants,updateTerrain,base,pole,pennant,ball,cup,labels,route,height,ground,normal,lieAt,sky,longHole}
}
