const reducedPixelBudget=560000
const sharpPixelBudget=1800000
// Keep the smaller collision grid on Macs that were already using it.
// Texture resolution and frame pacing are independent of grid density.
function useCompactGrid(){
 return /Macintosh/.test(navigator.userAgent)&&/Chrome\//.test(navigator.userAgent)
}
function useReducedGraphics(){
 try{return sessionStorage.getItem('golf.contextLost')==='adaptive'}catch{return false}
}
function rememberContextLoss(){
 try{sessionStorage.setItem('golf.contextLost','adaptive')}catch{}
}

// Chromium can briefly lose its GPU process. Give it time to reconnect
// instead of immediately probing every WebGL alias on the same canvas.
async function createCourseRenderer(reduced){
 const failures=new Set()
 for(const [type,delay] of [['webgl2',0],['webgl2',600],['webgl',1500]]){
  if(delay){
   document.getElementById('status').textContent='Reconnecting to 3D graphics…'
   await new Promise(resolve=>setTimeout(resolve,delay))
  }
  const canvas=document.createElement('canvas')
  canvas.addEventListener('webglcontextcreationerror',event=>{
   if(event.statusMessage)failures.add(event.statusMessage)
  })
  try{
   const context=canvas.getContext(type,{alpha:true,antialias:false,powerPreference:'low-power'})
   if(context&&!context.isContextLost()){
    const renderer=new THREE.WebGLRenderer({canvas,context,antialias:false})
    renderer.pixelBudget=reduced||delay?reducedPixelBudget:sharpPixelBudget
    return renderer
   }
  }catch(error){failures.add(error.message)}
  if([...failures].some(reason=>/was blocked/i.test(reason)))break
 }
 rememberContextLoss()
 const renderer=createCourseMap()
 renderer.failure=[...failures].join(' ')||'Unable to initialize WebGL.'
 return renderer
}

// Keep at most one submitted frame on WebGL 2. If the GPU falls behind,
// sample the latest camera and ball state instead of queueing stale frames.
function paceRendering(renderer,render){
 const gl=renderer.getContext?.()
 let fence=null,pending=0,lastFrame=-Infinity
 function draw(){
  if(pending||gl?.isContextLost())return
  // High refresh displays otherwise redraw the entire hole at 120 Hz.
  const now=performance.now()
  if(now-lastFrame<1000/30-1){
   pending=requestAnimationFrame(()=>{pending=0;draw()})
   return
  }
  if(fence){
   if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
    pending=requestAnimationFrame(()=>{pending=0;draw()})
    return
   }
   gl.deleteSync(fence)
   fence=null
  }
  lastFrame=now
  render()
  if(gl?.fenceSync&&!gl.isContextLost())fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
 }
 function clear(){
  cancelAnimationFrame(pending)
  pending=0
  if(fence&&!gl.isContextLost())gl.deleteSync(fence)
  fence=null
 }
 renderer.domElement.addEventListener('webglcontextlost',clear)
 draw.dispose=()=>{
  clear()
  renderer.domElement.removeEventListener('webglcontextlost',clear)
 }
 return draw
}

// Three.js keeps the context and shader cache across holes. Release each
// shared resource once, including the large canvas-backed course textures.
// Dispose geometry and texture storage immediately. Hold only the old
// materials until the next scene has acquired its shader programs, so
// shared shaders need not be recompiled on every hole.
function disposeCourse(scene,renderer){
 const materials=new Set()
 const resources=new Set()
 scene.traverse(obj=>{
  if(obj.isInstancedMesh)resources.add(obj)
  if(obj.geometry)resources.add(obj.geometry)
  if(!obj.material)return
  for(const material of Array.isArray(obj.material)?obj.material:[obj.material]){
   materials.add(material)
   for(const value of Object.values(material))if(value?.isTexture)resources.add(value)
  }
 })
 for(const resource of resources)resource.dispose()
 renderer.renderLists?.dispose()
 scene.clear()
 return ()=>{
  for(const material of materials)material.dispose()
 }
}

// Reuse the terrain and shot geometry so gameplay is identical without WebGL.
function createCourseMap(){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 let width,height,ratio=1,course
 return {
  mapView:true,domElement:canvas,pixelBudget:1800000,
  setCourse(data){course=data},
  setDrawingBufferSize(w,h,value){
   ratio=value
   width=w;height=h
   canvas.width=w*ratio;canvas.height=h*ratio
  },
  drawMap(scene,x,s,span){
   const {terrain,scale,xHalf,sMax,ball,cup,labels,pennant}=course
   const k=this.pixelsPerYard=Math.min(width,height)/span
   const left=width/2-x*k,top=height/2+s*k
   ctx.setTransform(ratio,0,0,ratio,0,0)
   ctx.fillStyle='#214639';ctx.fillRect(0,0,width,height)
   ctx.translate(left,top)
   ctx.drawImage(terrain,-xHalf*k,-sMax*k,terrain.width*k/scale,terrain.height*k/scale)
   for(const line of scene.children){
    if(!line.isLine||!line.visible)continue
    const {attributes,drawRange}=line.geometry,p=attributes.position
    const end=Math.min(p.count,drawRange.start+drawRange.count)
    ctx.beginPath()
    for(let i=drawRange.start;i<end;i++)ctx.lineTo(p.getX(i)*k,p.getZ(i)*k)
    ctx.setLineDash(line.material.isLineDashedMaterial?[6,5]:[])
    ctx.lineWidth=2;ctx.strokeStyle=line.material.color.getStyle();ctx.stroke()
   }
   ctx.setLineDash([])
   for(const label of labels)if(label.visible){
    ctx.drawImage(label.material.map.image,label.position.x*k-34,label.position.z*k-12,68,25)
   }
   function dot(obj,color,size){
    ctx.beginPath();ctx.arc(obj.position.x*k,obj.position.z*k,size,0,2*Math.PI)
    ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#11291f';ctx.stroke()
   }
   dot(cup,'#142b21',4)
   if(pennant.visible){
    ctx.save();ctx.translate(cup.position.x*k,cup.position.z*k)
    ctx.fillStyle='#fff';ctx.fillRect(-1,-24,2,24)
    ctx.fillStyle='#ffcb43';ctx.beginPath();ctx.moveTo(1,-24);ctx.lineTo(16,-19);ctx.lineTo(1,-14);ctx.fill()
    ctx.restore()
   }
   if(ball.visible)dot(ball,'white',5)
  }
 }
}
