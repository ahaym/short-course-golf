// Painted targets share the same level fairway and rollout along the entire range.
{
 const targets=[50,100,150,200,250,300]
 const colors=['#e57855','#eab23e','#5eadd1','#e05c52','#f4cd60','#438fbd']
 courses.push({
  id:'range',club:'Driving Range',name:'Practice grounds',practice:true,defaultHole:3,
  defaultSky:'morning',forest:false,flagColor:0xffce45,rough:'#547843',
  fairway:'#80ab53',fairwayEdge:'#639040',stripes:true,teeMarkerOffset:2.5,
  holes:targets.map(yards=>({
   yards,carry:yards,tee:5,green:5,slope:[0,0],aim:0,
   spanX:320,spanZ:500,sMin:-50,oobFront:425,oobX:156,
   fairways:[[[-85,-10],[85,-10],[90,410],[-90,410]]],
   tees:[[[-6,-4],[6,-4],[6,4],[-6,4]]],greens:[]
  })),
  paintTargets(c,hole){
   c.save()
   for(let s=25;s<=375;s+=25){
    c.fillStyle=s%50?'#ffffff55':'#fffce0ad'
    for(const side of [-1,1])c.fillRect(side*56-22,s,44,.45)
   }
   targets.forEach((s,i)=>{
    const active=s===hole.yards
    for(const [radius,color] of [[16,active?'#ffe17a':'#edf0c7'],[15,'#629049'],[10,colors[i]],[5,'#fff5d8'],[3,colors[i]]]){
     c.beginPath();c.arc(0,s,radius,0,Math.PI*2);c.fillStyle=color;c.fill()
    }
   })
   c.restore()
  },
  scenery({T,hole,canvas,tex,mesh,tree,R}){
   for(let i=0;i<340;i++){
    const side=i%2?1:-1
    tree(side*R(96,155),R(-25,430),R(12,32),i%10)
   }
   for(let i=0;i<70;i++)tree(R(-100,100),R(416,442),R(18,40),i%10)
   const sign=new T.PlaneGeometry(1,1)
   targets.forEach((s,i)=>{
    const c=canvas(256,112)
    c.fillStyle='#12362c';c.fillRect(0,0,256,112)
    c.fillStyle=colors[i];c.fillRect(0,0,256,14)
    c.fillStyle=hole.yards===s?'#ffe17a':'white';c.font='bold 94px Arial'
    c.textAlign='center';c.fillText(s,128,96)
    const mat=new T.MeshBasicMaterial({map:tex(c),side:T.DoubleSide})
    const w=6+s*.01,offset=[24,28,29,27,23,17][i]
    for(const side of [-1,1]){
     const board=mesh(sign,mat,side*offset,5+w*.22,s)
     board.scale.set(w,w*.44,1)
     board.rotation.y=-side*Math.atan2(offset,s)
    }
   })
  }
 })
}
