// Compare both angles in the monitor's frame, before applying target aim.
function faceLaunchAxis(face,start,launch){
 if(!Number.isFinite(face))return 0
 const rad=Math.PI/180
 // Use the gap directly as a curvature proxy. Inferring club path from
 // this small difference would amplify errors in the reported face.
 const gap=(face-start)*rad
 const loft=Math.max(10,Math.min(85,launch/.8))*rad
 const tilt=Math.atan2(Math.sin(gap)*Math.cos(loft),Math.sin(loft))/rad
 return .85*tilt
}

// Keep the Garmin feed independent of shot simulation and score state.
function connectR10({onStatus,onShot,onError}){
 if(location.protocol!=='http:')return
 const feed=new EventSource('/events')
 feed.onerror=()=>onStatus(null)
 feed.onmessage=event=>{
  const message=JSON.parse(event.data)
  if('connected' in message)onStatus(message)
  else if(message.error)onError(message.error)
  else if(message.shot)onShot(message.shot)
 }
}
