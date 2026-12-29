// Centered strike with a horizontal club path along the target line.
// Estimate dynamic loft from vertical launch. A floor avoids extreme
// tilt on very low strikes where launch is a poor proxy for loft.
function neutralPathAxis(start,launch){
 const rad=Math.PI/180
 // Use launch relative to the monitor, before adding the in-game target.
 const face=start/.86
 const loft=Math.max(10,Math.min(85,launch/.8))*rad
 // Tilt of the normal to the plane containing the path and face normal.
 return Math.atan2(Math.sin(face*rad)*Math.cos(loft),Math.sin(loft))/rad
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
