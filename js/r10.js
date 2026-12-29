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
