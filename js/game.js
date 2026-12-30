// Classic scripts keep manual play available over file://.
const {sin,cos,exp,hypot,PI}=Math
const M=.9144, radius=.02135, V=THREE.Vector3
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
function startHole(renderer,releasePrograms){
const courseSelect=document.getElementById('course'),holeSelect=document.getElementById('hole')
const [slug,index]=location.hash.slice(1).split('/')
const course=courses.find(c=>c.id===slug||c.legacyId===slug)||courses[0]
const practice=course.practice===true
const requestedHole=Number(index)
const number=Number.isInteger(requestedHole)&&course.holes[requestedHole-1]?requestedHole:(course.defaultHole??1)
const hole=course.holes[number-1],{yards,tee:teeHeight,par=3}=hole
const holeLabel=i=>'Hole '+String(i).padStart(2,'0')
for(const c of courses)courseSelect.add(new Option(c.club,c.id))
course.holes.forEach((h,i)=>{
 const p=h.par??3
 holeSelect.add(new Option(practice?h.yards+' yd target':holeLabel(i+1)+(p!==3?' · Par '+p:'')+' · '+h.yards+' yd',i+1))
})
courseSelect.value=course.id
holeSelect.value=number
document.body.dataset.course=course.id
document.getElementById('club').textContent=hole.name?course.club+'  /  '+course.name:course.club.toUpperCase()
document.getElementById('courseName').textContent=hole.name||course.name
if(hole.tip){
 const tip=document.getElementById('holeTip')
 tip.textContent=hole.tip
 tip.hidden=false
}
if(course.attribution){
 const credit=document.getElementById('mapCredit')
 credit.textContent=course.attribution
 credit.hidden=false
}
document.getElementById('holeInfo').textContent=holeLabel(number)+' · Par '+par+' · '+yards+' yd'
if(practice){
 holeSelect.setAttribute('aria-label','Range target')
 document.getElementById('club').textContent='PRACTICE GROUNDS'
 document.getElementById('courseName').textContent=course.club
 document.getElementById('holeInfo').textContent='Level fairway · '+yards+' yd target'
}
document.title=practice?course.club+' · '+yards+' yd':course.club+' · '+course.name+' · '+holeLabel(number)
function selectHole(id,n){location.hash=id+'/'+n}
courseSelect.onchange=()=>selectHole(courseSelect.value,courses[courseSelect.selectedIndex].defaultHole??1)
holeSelect.onchange=()=>selectHole(course.id,holeSelect.value)
const round=practice?null:createRound(course,number,startTurn,selectHole)
const range=practice?rangeSession(yards):null

const {scene,camera,view,orientPlants,updateTerrain,base,pole,pennant,ball,cup,labels,route,height,ground,normal,lieAt,sky,longHole}=buildWorld(course,hole,renderer)
const {pin,flatDist,direction,reference,solve,simulate}=createPhysics({ground,normal,lieAt,base},yards)
const T=THREE
const chip=yards<=30
const maxZoom=Math.max(practice?700:260,yards*3)
const framing=chip?yards+9:yards
// Use the mapped tee bearing when supplied, otherwise aim at the stock landing area.
const teeAim=hole.aim??layupAim(hole.carry,new V())
const teeAimRad=teeAim*PI/180
const teeLook=Math.min(yards*.72,185)
const overDist=longHole?framing*.96:framing*1.25
const presets={
 Overview:[longHole?yards*.45:yards/2,overDist,chip?.60:longHole?.31:.46,longHole?.23:.52,longHole?44:40],
 Tee:[teeLook*cos(teeAimRad),teeLook+11,Math.atan2(teeHeight-height(teeLook*sin(teeAimRad),teeLook*cos(teeAimRad))+2.4,teeLook),-teeAimRad,longHole?36:29,teeLook*sin(teeAimRad)],
 Green:[yards-1,chip?19:33,.32,.64,44],
 Aerial:[yards/2,framing*1.55,1.48,.20,51]
}
if(practice){
 presets.Tee=[60,80,.067,0,44]
 presets.Overview=[145,340,.77,0,54]
 presets.Aerial=[170,425,1.55,0,54]
 presets.Target=[yards,47,.91,.2,44]
 delete presets.Green
}
if(renderer.mapView){
 const details=document.createElement('details')
 const summary=document.createElement('summary')
 summary.textContent='2D view · Reload in browser to retry 3D'
 details.append(summary,renderer.failure)
 document.getElementById('sky').parentElement.replaceWith(details)
 const span=practice?450:Math.max(25,yards*1.5)
 presets.Overview=[practice?165:yards/2,span,0,0,40]
 presets.Tee=[yards*.12,span*.4,0,0,40]
 if(!practice)presets.Green=[yards,Math.min(60,span),0,0,40]
 presets.Aerial=[practice?170:yards/2,span*1.4,0,0,40]
 document.querySelector('aside').textContent='2D course · Drag to pan · Scroll or pinch to zoom'
}
const initialView=practice&&!renderer.mapView?'Tee':'Overview'
let state=presets[initialView].slice(),timer,active=initialView
const buttons=d3.select('nav').selectAll('button').data(Object.keys(presets)).join('button').text(d=>d).on('click',(e,d)=>go(d))
const draw=paceRendering(renderer,renderFrame)
function renderFrame(){
 let [s,r,p,a,f,x=0,cy]=state
 if(renderer.mapView){
  buttons.classed('active',d=>d===active)
  renderer.drawMap(scene,x,s,r)
  return
 }
 camera.fov=f;camera.updateProjectionMatrix()
 let y=cy??height(x,s)+.7
 camera.position.set(x+r*cos(p)*sin(a),y+r*sin(p),r*cos(p)*cos(a)-s)
 camera.position.y=Math.max(camera.position.y,height(camera.position.x,-camera.position.z)+1.7)
 camera.lookAt(x,y,-s)
 if(sky)sky.dome.position.set(camera.position.x,0,camera.position.z)
 updateTerrain(ball.position)
 orientPlants(camera,a,p,r)
 for(let l of labels){let k=l.position.distanceTo(camera.position)*Math.tan(f*PI/360)*.072;l.scale.set(k*2.67,k,1)}
 buttons.classed('active',d=>d===active)
 pole.scale.x=pole.scale.z=clamp(camera.position.distanceTo(cup.position)/25,1,3);ball.scale.setScalar(Math.max(.82,camera.position.distanceTo(ball.position)*Math.tan(f*PI/360)*.31));renderer.render(scene,camera)
 releasePrograms?.()
 releasePrograms=null
}
function go(d){
 if(busy)return;timer?.stop();active=d
 const interp=d3.interpolateArray(state,full(presets[d]))
 timer=d3.timer(ms=>{state=interp(d3.easeCubicInOut(Math.min(ms/720,1))).slice();draw();if(ms>=720)timer.stop()})
}
d3.select('#range').on('click',function(){route.visible=!route.visible;labels.forEach(l=>l.visible=route.visible);d3.select(this).classed('active',route.visible);draw()})
let last=d3.zoomIdentity
view.call(d3.zoom().scaleExtent([.0001,10000]).on('zoom',e=>{
 if(busy)return;timer?.stop();active=''
 let t=e.transform
 if(renderer.mapView){
  state[5]=(state[5]??0)-(t.x-last.x)/renderer.pixelsPerYard
  state[0]+=(t.y-last.y)/renderer.pixelsPerYard
 }else if(t.k===last.k){state[3]-=(t.x-last.x)*.006;state[2]=clamp(state[2]+(t.y-last.y)*.005,.035,1.55)}
 state[1]=clamp(state[1]*last.k/t.k,9,maxZoom);last=t;draw()
})).on('dblclick.zoom',()=>go('Overview'))
const el=id=>document.getElementById(id),fmt=x=>x.toFixed(1)
const skySelect=el('sky')
if(sky&&skySelect){
 skySelect.add(new Option('Sky · Course default','auto'))
 for(const [id,p] of Object.entries(SKY_PRESETS))skySelect.add(new Option('Sky · '+p.label,id))
 try{
  const saved=localStorage.getItem('golf.sky')
  if(saved&&(saved==='auto'||SKY_PRESETS[saved]))skySelect.value=saved
 }catch{}
 sky.apply(skySelect.value,!longHole)
 skySelect.onchange=()=>{
  try{localStorage.setItem('golf.sky',skySelect.value)}catch{}
  sky.apply(skySelect.value,!longHole)
  draw()
 }
}
const defs={carry:['Carry · yd',.5,350],speed:['Ball speed · mph',2,200],launch:['Launch · °',2,65],aim:['Aim · °',-90,90],spin:['Spin · rpm',0,15000],axis:['Spin axis · °',-60,60],pace:['Flat pace · ft',.1,200]}
let q={},spot,strokes=0,busy=false,done=false,previous=null,trace=null,clock,aimLine
const full=a=>[...a.slice(0,5),a[5]??0,a[6]??height(a[5]??0,a[0])+.7]
function place(p){ball.position.copy(p).divideScalar(M)}
function line(points,color,dash=false){
 let mat=dash?new T.LineDashedMaterial({color,dashSize:.28,gapSize:.16}):new T.LineBasicMaterial({color})
 let obj=new T.Line(new T.BufferGeometry().setFromPoints(points),mat)
 if(dash)obj.computeLineDistances()
 scene.add(obj);return obj
}
function remove(o){if(o){scene.remove(o);o.geometry.dispose();o.material.dispose()}}
let live=false,connected=false,server=false
function monitor(){
 el('live').hidden=!live
 el('toggle').textContent=live?'Use manual':'Use R10'
 courseSelect.disabled=holeSelect.disabled=el('toggle').disabled=busy
 el('next').disabled=el('pause').disabled=el('players').disabled=el('card').disabled=busy
 el('controls').hidden=live||done||round?.waiting
 el('hit').hidden=!done&&(live||round?.waiting)
 el('target').disabled=busy||done||round?.waiting
 el('axisMode').disabled=busy
 el('autoFinish').disabled=el('foam').disabled=el('strength').disabled=el('spinBlend').disabled=busy
 el('connection').textContent=!server?'Reconnecting to server…':!connected?'Waiting for Garmin Golf':busy?'Shot in progress':done?'Hole complete':round?.waiting?'Waiting for next player':'Ready for shot'
 el('setup').hidden=connected
}
function target(){return el('target').valueAsNumber||0}
function aim(){
 remove(aimLine);aimLine=null
 if(!done&&!busy&&!round?.waiting){
 let d=direction(spot,live?target():q.aim),len=Math.min(flatDist(spot,pin)*1.15,!live&&q.mode==='Putt'?12:24)
 aimLine=line(d3.range(61).map(i=>{let p=spot.clone().addScaledVector(d,i*len*M/60);p.y=ground(p.x,p.z)+.07;return p.divideScalar(M)}),0xffe089,true)
 }
 draw()
}
// Manual and R10 targets use the same fairway line, in degrees from the pin.
function layupAim(carry,position=spot){
 const dist=flatDist(position,pin)
 if(!hole.center||par===3||dist<=carry+30)return 0
 const x=position.x/M,s=-position.z/M
 const forward=(yards-s)*carry/dist
 if(forward<=0)return 0
 const angle=Math.atan2(hole.center(s+forward)-x,forward)-Math.atan2(-x,yards-s)
 return Number(clamp(angle*180/PI,-90,90).toFixed(1))
}
// Select the club from the remaining distance on multi-shot holes.
function stockShot(dist){
 if(dist>230)return [hole.carry,14,2800]
 if(dist>155)return [Math.round(dist*.95),19,4500]
 if(dist>80)return [Math.round(dist*.98),30,8000]
 return [Math.max(.5,+fmt(dist*.87)),40,4500]
}
if(par>3){
 el('preset').querySelector('[value=wedge]').textContent='Stock shot'
 el('preset').querySelector('[value=check]').textContent='High approach'
}
function preset(name,carryOverride){
 const [targetCarry,angle,rpm]=stockShot(flatDist(spot,pin))
 const driver=course.driverCarry??Math.max(230,Math.min(265,hole.carry))
 const wood=course.woodCarry??215
 const shots=practice?{
  driver:[245,12,2600,0,0],wood:[215,14,3500,0,0],iron:[155,19,5800,0,0],
  wedge:[100,32,8500,0,0],check:[80,39,10000,0,0],
  low:[90,14,2200,0,0],fade:[150,19,5400,8,-3]
 }:par>3?{
  driver:[driver,11,2400,0,0],
  wood:[wood,13.5,3400,0,0],
  iron:[175,18.5,5800,0,0],
  wedge:[targetCarry,angle,rpm,0,0],
  check:[Math.min(targetCarry,155),32,8500,0,0],
  low:[Math.max(.5,targetCarry*.85),15,2800,0,0],
  fade:[targetCarry,angle,rpm,8,-3]
 }:chip?{
  driver:[245,11,2400,0,0],
  wood:[215,13,3400,0,0],
  iron:[170,18,5800,0,0],
  wedge:[hole.carry,hole.chipLaunch??35,2600,0,0],
  check:[yards-1,48,4200,0,0],
  low:[yards*.52,20,1400,0,0],
  fade:[hole.carry,36,3000,8,-3]
 }:{
  driver:[driver,11,2400,0,0],
  wood:[wood,13.5,3400,0,0],
  iron:[Math.min(200,Math.max(155,hole.carry)),18.5,5800,0,0],
  wedge:[hole.carry,32,8500,0,0],
  check:hole.carry>125?[hole.carry+2,35,10000,0,0]:[hole.carry+2,39,12000,0,0],
  low:[hole.carry*.9,22,3400,0,0],
  fade:[hole.carry,31,7900,8,-3]
 }
 const [carry,launch,spin,axis,aim]=shots[name]||shots.wedge
 const lineAim=strokes===0&&hole.aim!=null?teeAim:layupAim(carry)
 q={mode:'Carry',carry:carryOverride??carry,launch,spin,axis,aim:aim+lineAim,speed:81,pace:10}
 el('preset').value=carryOverride==null?name:'custom'
 form()
}
function form(){
 let putt=q.mode==='Putt'
 d3.selectAll('.tabs button').classed('selected',function(){return this.textContent===q.mode})
 let keys=putt?['pace','aim']:[q.mode==='Carry'?'carry':'speed','launch','spin','axis','aim']
 const fields=d3.select('#fields').selectAll('label').data(keys,d=>d).join('label').text(d=>defs[d][0])
 fields.append('input').attr('type','number').attr('name',d=>d).attr('min',d=>defs[d][1]).attr('max',d=>defs[d][2]).attr('step','any').attr('required',true).property('value',d=>q[d]).on('input',function(e,k){
  if(this.validity.valid){q[k]=this.valueAsNumber;el('preset').value='custom';el('error').textContent='';if(k==='aim')aim()}
 })
 let n=normal(spot),d=direction(spot,0),rise=(base*M-ground(spot.x,spot.z))*39.37
 let tilt=100*(-d.z*n.x+d.x*n.z)
 let readGreen=(Math.abs(rise)<.1?'Level':Math.abs(rise).toFixed(1)+' in '+(rise>0?'uphill':'downhill'))+' · '+(Math.abs(tilt)<.05?'straight':Math.abs(tilt).toFixed(1)+'% breaks '+(tilt>0?'right':'left'))
 el('help').textContent=putt?readGreen+'. '+'Pace is distance on a flat green. Aim relative to the cup. Positive angles go right.':(q.mode==='Carry'?'Level carry sets ball speed. ':'Speed sets carry. ')+'Positive aim and axis go right.'
 pole.visible=pennant.visible=(live||!putt||done)
 monitor()
 el('hit').textContent=done?'Play again':putt?'Putt':'Hit shot'
 el('controls').disabled=done;aim()
}
el('preset').onchange=e=>{if(e.target.value!=='custom')preset(e.target.value)}
d3.selectAll('.tabs button').on('click',function(){
 if(this.textContent==='Ball speed'&&q.mode==='Carry'){try{q.speed=Math.min(defs.speed[2],+fmt(solve(spot,q)/.44704))}catch{}}
 if(this.textContent==='Carry'&&q.mode==='Ball speed')q.carry=clamp(+fmt(reference(spot,q,q.speed*.44704)),.5,defs.carry[2])
 q.mode=this.textContent;el('preset').value='custom';form()
})
let automatic=null,regulation={}
const autoFinish=el('autoFinish')
try{autoFinish.checked=localStorage.getItem('golf.autoFinish')==='true'}catch{}
autoFinish.onchange=()=>{
 try{localStorage.setItem('golf.autoFinish',String(autoFinish.checked))}catch{}
 // Allow a player to opt in after seeing where a shot stopped.
 if(practice||!autoFinish.checked||busy||done||!previous||previous.penalty)return
 automatic=expectedFinish(lieAt(spot),flatDist(spot,pin),true)
 if(automatic){
  done=true
  round.afterShot(null,strokes+automatic.expected,regulation)
  score();form()
  document.querySelector('main').scrollTop=0
 }
}
function holedLabel(strokes,par){
 if(strokes===1)return 'Hole in one!'
 const diff=strokes-par
 return ['Albatross','Eagle','Birdie','Par','Bogey','Double bogey'][diff+3]||'+'+diff+' over par'
}
function score(){
 el('controls').hidden=done
 el('putts').hidden=!automatic
 const elevation=el('elevation')
 elevation.hidden=done||!course.showElevation
 if(!elevation.hidden){
  const rise=base-ground(spot.x,spot.z)/M
  elevation.textContent=Math.abs(rise)<.5?'Level with pin':
   (rise>0?'↗  ':'↘  ')+fmt(Math.abs(rise))+' yd '+(rise>0?'uphill':'downhill')
 }
 if(automatic){
  const {expected,feet,odds,lie,dist}=automatic,total=strokes+expected,delta=total-par
  const putting=feet!==undefined
  el('score').textContent='HOLE COMPLETE  ·  PAR '+par
  el('distance').textContent=total.toFixed(2)+' strokes'
  el('finishTitle').textContent=putting?'PGA TOUR · AUTO PUTT':lie==='Sand'?'AUTO FINISH · SAND SAVE':'AUTO FINISH · SCRAMBLE'
  el('expected').textContent=expected.toFixed(2)+(putting?' putts':' strokes')
  el('leave').textContent=putting?'from '+fmt(feet)+' ft':lie+' · '+fmt(dist)+' yd'
  el('finishInfo').textContent=putting?'Interpolated from 2003–2012 PGA Tour putting percentages.':'Estimated from lie and distance. A save adds two strokes and a miss adds three. Your score uses the weighted average.'
  const colors=['#ffdf80','#85cdb3','#ff967d']
  d3.select('#odds').selectAll('i').data(odds).join('i').style('width',d=>d*100+'%').style('background',(_,i)=>colors[i])
  const labels=putting?['1 putt','2 putts','3 putts']:['Save','Miss']
  d3.select('#percent').selectAll('span').data(odds).join('span').style('color',(_,i)=>colors[i]).text((d,i)=>labels[i]+' · '+fmt(100*d)+'%')
  el('equation').textContent=strokes+' + '+expected.toFixed(2)+' = '+total.toFixed(2)+' strokes · '+(Math.abs(delta)<.005?'Even par':Math.abs(delta).toFixed(2)+(delta<0?' under':' over')+' par')
  return
 }

 let dist=flatDist(spot,pin),lie=strokes?lieAt(spot):'Tee'
 el('score').textContent=done?'HOLED IN '+strokes:'SHOT '+(strokes+1)+'  ·  '+lie.toUpperCase()
 el('distance').textContent=done?holedLabel(strokes,par):(dist<15?fmt(dist*3)+' ft':fmt(dist)+' yd')+' to pin'
}
function startTurn(saved){
 reset()
 if(!saved)return
 ;({spot,strokes,previous,q,regulation}=saved)
 el('target').value=saved.target
 el('preset').value=saved.preset
 el('reading').textContent=saved.reading
 // Restore the result and camera without counting the shot again.
 active=''
 finish(previous,true)
}
function reset(){
 round?.reset()
 range?.reset()
 el('shotMetrics').hidden=true
 regulation={}
 el('target').value=teeAim
 el('reading').textContent=el('warning').textContent=''
 document.querySelector("main").scrollTop=0
 clock?.stop();timer?.stop();busy=done=false;previous=null;strokes=0;automatic=null
 ball.visible=true;spot=new V(0,teeHeight*M+radius,0);place(spot);remove(trace);trace=null
 el('phase').textContent=el('message').textContent=el('results').textContent=el('error').textContent=''
 el('last').textContent='SHOT DATA';el('note').textContent='Greens use expected PGA Tour putts. Enable auto-finish to also score shots that stop off the green inside 20 yards using scramble or sand save odds.'
 el('hit').disabled=false;el('replay').disabled=true
 active=initialView;state=full(presets[active])
 if(practice){
  el('note').textContent='Offline measures the final distance left or right of the center line. Changing targets starts a new practice set.'
  preset(yards>=250?'driver':yards>=200?'wood':yards>=150?'iron':'wedge',yards)
 }else{
  score();preset(par>=4&&yards>=280?'driver':yards>170?'iron':'wedge')
 }
}
function results(r){
 let d=flatDist(r.end,pin)
 showShotMetrics(r,practice)
 el('last').textContent='LAST SHOT'
 el('message').textContent=r.penalty?r.penalty+' · +1 penalty':r.holed?'In the cup!':lieAt(r.end)+' · '+fmt(d*3)+' ft away'
 let stats=r.putt?[['Putt',fmt(r.total*3)+' ft'],['Speed',fmt(r.speed)+' mph'],['Left',fmt(d*3)+' ft']]:
 [['Carry',fmt(r.carry)+' yd'],['Total',fmt(r.total)+' yd'],['Net run',(r.run>.05?'+':'')+fmt(r.run)+' yd'],[r.rawSpeed===undefined?'Ball speed':'Adjusted',fmt(r.speed)+' mph'],['Apex',fmt(r.apex)+' yd'],['Back roll',fmt(Math.max(0,r.back))+' yd']]
 if(!r.putt&&!practice)stats.splice(1,0,['Flat carry',fmt(r.flatCarry)+' yd'])
 if(practice){
  el('message').textContent=r.penalty?'Outside range':fmt(d)+' yd from target'
  stats.push(['Offline',fmt(Math.abs(r.end.x/M))+' yd'+(Math.abs(r.end.x/M)<.05?'':r.end.x<0?' L':' R')])
 }
 if(r.rawSpeed!==undefined){
  stats.splice(practice?3:4,0,['Original speed',fmt(r.rawSpeed)+' mph'])
  stats.push(['Original spin',Math.round(r.rawSpin)+' rpm'],['Adjusted spin',Math.round(r.adjustedSpin)+' rpm'])
 }
 d3.select('#results').selectAll('div').data(stats).join('div').text(d=>d[0]).append('b').text(d=>d[1])
 if(practice)return
 el('note').textContent=r.penalty?'Replay from the same spot with one penalty stroke.':r.putt?'Pace includes the effects of slope and rolling resistance.':'Net run is signed travel along the launch line after landing. Back roll measures retreat from the farthest point.'
}
function finish(r,replay){
 busy=false;el('phase').textContent=''
 if(practice){
  if(!replay)range.record(r)
  el('replay').disabled=el('hit').disabled=false
  results(r);place(spot)
  active=initialView;state=full(presets[active])
  form()
  return
 }
 if(!replay){
  strokes+=r.penalty?2:1
  if(!r.penalty)spot=r.end.clone()
  let dist=flatDist(spot,pin)
  const lie=r.penalty?null:lieAt(spot)
  // Some layouts also draw neighboring greens. Only the target green counts.
  const onGreen=lie==='Green'&&(hole.greens.length===1||dist<20)
  recordRegulation(regulation,par,strokes,lie,onGreen||r.holed)
  automatic=r.penalty||r.holed?null:expectedFinish(lie,dist,autoFinish.checked)
  done=r.holed||!!automatic
  if(!r.penalty&&!done){
   const [carry,launch,spin]=par>3?stockShot(dist):[clamp(+fmt(dist*.87),.5,200),40,4500]
   q={mode:'Carry',pace:Math.max(.1,+fmt(dist*3)),aim:layupAim(carry),carry,launch,spin,axis:0,speed:32}
   el('target').value=q.aim
   el('preset').value='custom'
  }
  if(done)round.afterShot(null,strokes+(automatic?.expected??0),regulation)
  else round.afterShot({
   distance:dist,spot,strokes,previous,q,regulation,target:el('target').value,
   preset:el('preset').value,reading:el('reading').textContent
  })
 }
 el('replay').disabled=el('hit').disabled=false;score();results(r);place(spot);ball.visible=!r.holed
 if(r.penalty)state=full(presets.Overview)
 else {
 let d=direction(spot,0),dist=flatDist(spot,pin),mid=spot.clone().lerp(pin,.5).divideScalar(M)
 state=full([-mid.z,Math.max(3.5,dist*1.6+2),.53,done?.3:Math.atan2(-d.x,-d.z),44,mid.x])
 }
 form()
 if(done||round?.waiting)document.querySelector("main").scrollTop=0
}
function animate(r,replay=false){
 el('shotMetrics').hidden=true
 if(replay)round?.pause()
 el('phase').textContent=r.putt?'Putting…':'Launching…';ball.visible=true;busy=true;pole.visible=pennant.visible=!r.putt;timer?.stop();active='';el('controls').disabled=el('hit').disabled=el('replay').disabled=true
 monitor()
 if(aimLine)aimLine.visible=false
 if(renderer.mapView)state=full(presets.Overview)
 remove(trace);let frames=r.frames,origin=frames[0].p,d=r.end.clone().sub(origin).setY(0).normalize()
 trace=line(frames.map(f=>f.p.clone().divideScalar(M).add(new V(0,.035,0))),0xffe16c)
 const angle=Math.atan2(-d.x,-d.z),at=d3.bisector(f=>f.time).right
 clock=d3.timer(ms=>{
 let t=Math.min(r.time,ms*.00135),i=Math.max(0,at(frames,t)-1),f=frames[i],next=frames[i+1]||f
 let p=f.p.clone().lerp(next.p,(t-f.time)/Math.max(.00001,next.time-f.time));place(p)
 trace.geometry.setDrawRange(0,i+1)
 let rem=flatDist(p,r.end),cam=clamp(rem*.42+5,r.putt?3:7,25)
 if(!renderer.mapView)state=[-p.z/M,cam,.28+.38*exp(-rem/10),angle+.24,47,p.x/M,p.y/M+.35]
 el('phase').textContent=f.phase+' · '+fmt(flatDist(p,origin)*(r.putt?3:1))+(r.putt?' ft':' yd')
 draw()
 if(ms*.00135>=r.time+.5){clock.stop();finish(r,replay)}
 })
}
// Launch locally even inside a preview that disallows HTML form submission.
function playShot(input){
 const adjusted=el('foam').checked && input.mode==='Ball speed'
 const launch=adjusted?compensateFoam(input,el('strength').valueAsNumber,el('spinBlend').valueAsNumber):input
 const shot=simulate(spot,launch)
 shot.launch=launch.launch
 shot.spin=launch.spin
 if(!practice&&!shot.putt)shot.flatCarry=reference(spot,launch,shot.speed*.44704)
 if(adjusted){
  shot.rawSpeed=input.speed
  shot.rawSpin=input.spin
  shot.adjustedSpin=launch.spin
 }
 previous=shot
 animate(shot)
}
function hitShot(){
 if(busy||round?.waiting&&!done)return
 if(done)return reset()
 el('error').textContent=''
 for(const field of el('fields').querySelectorAll('input')){
  if(!field.checkValidity()){
   const [name,min,max]=defs[field.name]
   el('error').textContent=name+' must be between '+min+' and '+max+'.'
   field.focus()
   return
  }
  q[field.name]=field.valueAsNumber
 }
 try{
  playShot(q)
 }catch(err){
  clock?.stop();busy=false
  el('controls').disabled=el('hit').disabled=false
  el('phase').textContent=''
  el('error').textContent=err.message||'Unable to start the shot.'
 }
}
setupFoamControls()
const axisMode=el('axisMode')
try{
 const saved=localStorage.getItem('golf.axisMode')
 if(['garmin','face','zero'].includes(saved))axisMode.value=saved
 else if(localStorage.getItem('golf.neutralPath')==='true')axisMode.value='face'
}catch{}
function showAxisHelp(){
 const help=el('axisHelp')
 help.hidden=axisMode.value==='garmin'
 help.textContent=axisMode.value==='zero'
  ?'Keeps the starting direction and spin rate. The ball flies without side curve.'
  :'The ball curves toward the clubface direction from its starting line. Uses a 0° axis when face data is missing.'
}
showAxisHelp()
axisMode.onchange=()=>{
 showAxisHelp()
 try{localStorage.setItem('golf.axisMode',axisMode.value)}catch{}
}
const receiver={
 onStatus(data){
  if(!data){server=connected=false;monitor();return}
   if(el('monitor').hidden){
    el('monitor').hidden=false
    live=true
    try{live=sessionStorage.getItem('golf.input')!=='manual'}catch{}
    form()
   }
   server=true;connected=data.connected
   el('setup').textContent='Garmin Golf → E6 Connect → Play on PC · Host '+data.host+' · Port '+data.port
  monitor()
 },
 onError(message){if(live)el('warning').textContent=message},
 onShot(reading){
  if(!live)return
  const warn=el('warning')
  if(busy||done||round?.open||round?.waiting){warn.textContent='Shot ignored. Wait for Ready for shot.';return}
  if(!el('target').checkValidity()){warn.textContent='Shot ignored. Set target between −90° and 90°.';return}
  const {speed,launch,aim,spin,axis,face}=reading
  const mode=axisMode.value
  const estimated=mode==='zero'?0:mode==='face'?faceLaunchAxis(face,aim,launch):null
  warn.textContent=''
  try{
   playShot({mode:'Ball speed',speed,launch,aim:aim+target(),spin,axis:estimated??axis})
   const boost=previous.rawSpeed===undefined?'':' → '+fmt(previous.speed)+' mph adjusted'
   const spinChange=previous.rawSpin===undefined?'':' → '+Math.round(previous.adjustedSpin)+' rpm adjusted'
   const axisChange=mode==='zero'?' → 0° (zero sidespin)':mode==='garmin'?'':!Number.isFinite(face)?' → 0° (no face data)':' → '+fmt(estimated)+'° estimated'
   el('reading').textContent='R10 · '+fmt(speed)+' mph'+boost+' · '+fmt(launch)+'° launch · '+fmt(aim)+'° start · '+Math.round(spin)+' rpm'+spinChange+' · '+fmt(axis)+'° axis'+axisChange+' · '+target()+'° target'
  }catch(err){warn.textContent=err.message}
 }
}
el('toggle').onclick=()=>{
 live=!live
 try{sessionStorage.setItem('golf.input',live?'r10':'manual')}catch{}
 form()
}
el('target').oninput=aim
el('hit').addEventListener('click',hitShot)
el('fields').addEventListener('keydown',e=>{
 if(e.key==='Enter'&&!e.repeat){e.preventDefault();hitShot()}
})
el('reset').onclick=reset;el('replay').onclick=()=>animate(previous,true)
function resize(redraw=true){
 const w=innerWidth<=780?innerWidth:innerWidth-326,h=innerWidth<=780?innerHeight*.54:innerHeight
 if(!w||!h)return
 // Limit physical pixels even in fullscreen on a high-DPI display. Updating
 // size and ratio together avoids allocating an intermediate drawing buffer.
 const ratio=Math.min(devicePixelRatio,1.6,Math.sqrt(renderer.pixelBudget/(w*h)))
 const canvas=renderer.domElement
 if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
  renderer.setDrawingBufferSize(w,h,ratio)
 }
 canvas.style.width=w+'px';canvas.style.height=h+'px'
 camera.aspect=w/h
 if(!renderer.mapView&&!practice)presets.Overview[1]=longHole?Math.min(maxZoom,overDist*Math.max(1,1.15/camera.aspect)):Math.min(maxZoom,framing*Math.max(1.25,1.29/camera.aspect))
 if(active==='Overview')state=full(presets.Overview)
 if(redraw)draw()
}
let pendingResize
function scheduleResize(){
 cancelAnimationFrame(pendingResize)
 pendingResize=requestAnimationFrame(()=>resize())
}
resize(false);reset();d3.select('#status').remove()
return {receiver,scheduleResize,dispose(){
 timer?.stop()
 clock?.stop()
 cancelAnimationFrame(pendingResize)
 draw.dispose()
 round?.dispose()
 view.on('.zoom',null)
 view.property('__zoom',d3.zoomIdentity)
 releasePrograms?.()
 return disposeCourse(scene,renderer)
}}
}

let currentHole
function scheduleResize(){currentHole?.scheduleResize()}
let wakeLock=null,wakePending=false,wantWake=false
const fullEl=()=>document.fullscreenElement||document.webkitFullscreenElement
async function syncWakeLock(){
 wantWake=Boolean(fullEl())
 if(!wantWake){
  const lock=wakeLock;wakeLock=null
  try{await lock?.release()}catch{}
  return
 }
 if(wakeLock||wakePending||!navigator.wakeLock||document.visibilityState!=='visible')return
 wakePending=true
 try{
  const lock=await navigator.wakeLock.request('screen')
  if(!wantWake){try{await lock.release()}catch{};return}
  wakeLock=lock
  lock.addEventListener('release',()=>{if(wakeLock===lock)wakeLock=null})
 }catch{}finally{wakePending=false}
}
async function toggleFullscreen(){
 try{
  if(fullEl()){
   await (document.exitFullscreen?.()||document.webkitExitFullscreen?.())
  }else{
   const root=document.documentElement
   await (root.requestFullscreen?.()||root.webkitRequestFullscreen?.())
  }
 }catch{}
 syncWakeLock()
}
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.key.toLowerCase()!=='f')return
 const t=e.target
 if(t&&(t.isContentEditable||t.matches?.('input,textarea,select')))return
 e.preventDefault()
 toggleFullscreen()
})
document.addEventListener('fullscreenchange',()=>{syncWakeLock();scheduleResize()})
document.addEventListener('webkitfullscreenchange',()=>{syncWakeLock();scheduleResize()})
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncWakeLock()})

async function startGame(){
 const ui=document.getElementById('gameUI').cloneNode(true)
 const renderer=await createCourseRenderer(useReducedGraphics())
 const canvas=renderer.domElement
 document.body.append(canvas)
 let status
 function loadHole(){
  let releasePrograms
  if(currentHole){
   releasePrograms=currentHole.dispose()
   currentHole=null
   document.getElementById('gameUI').replaceWith(ui.cloneNode(true))
  }
  currentHole=startHole(renderer,releasePrograms)
  if(status)currentHole.receiver.onStatus(status)
 }
 canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault()
  rememberContextLoss()
  renderer.pixelBudget=reducedPixelBudget
  document.getElementById('phase').textContent='Waiting for 3D graphics to recover…'
 })
 canvas.addEventListener('webglcontextrestored',()=>{
  document.getElementById('phase').textContent=''
  scheduleResize()
 })
 loadHole()
 addEventListener('hashchange',loadHole)
 addEventListener('resize',scheduleResize)
 connectR10({
  onStatus(data){status=data;currentHole.receiver.onStatus(data)},
  onShot(shot){currentHole.receiver.onShot(shot)},
  onError(message){currentHole.receiver.onError(message)}
 })
}
startGame()
