// Speeds enter as mph or a carry target. Integration uses SI units.
function createPhysics({ground,normal,lieAt,base},yards){
 const gravity=9.80665, rad=PI/180
 const pin=new V(0,0,-yards*M), flatDist=(a,b)=>hypot(a.x-b.x,a.z-b.z)/M
 function direction(p,angle){
  let h=Math.atan2(-p.x,p.z-pin.z)+angle*rad
  return new V(sin(h),0,-cos(h))
 }
 function launch(p,q,speed){
  let d=direction(p,q.aim),a=q.launch*rad,b=q.axis*rad
  let v=d.clone().multiplyScalar(cos(a));v.y=sin(a)
  let w=new V(-d.z,0,d.x).applyAxisAngle(v,b).multiplyScalar(q.spin*PI/30)
  return [v.multiplyScalar(speed),w]
 }
 // Dynamic pressure times ball area divided by mass, excluding speed squared.
 const aero=.5*1.205*PI*radius**2/.04593
 // Joint fit to PGA/LPGA flight data and lower-speed R10 carry estimates.
 // Spin ratio is the speed of the ball's surface relative to airspeed.
 function accel(v,w){
  const speed=v.length(),rimSpeed=radius*w.length(),spinRatio=rimSpeed/Math.max(speed,.001)
  // Slower-spinning balls enter the higher-drag regime later in flight.
  // The transition speed ranges from 25.5 to 31 m/s as surface speed rises.
  const transition=31-5.5/(1+(rimSpeed/12)**8)
  const spinDrag=(spinRatio/.111)**4
  const cd=.18+.104*spinDrag/(1+spinDrag)+.214/(1+(speed/transition)**6)
  const cl=.51*(1-exp(-4.27*spinRatio))/(1+.6*spinRatio)
  const a=v.clone().multiplyScalar(-aero*speed*cd)
  a.addScaledVector(new V().crossVectors(w,v).normalize(),aero*speed**2*cl)
  a.y-=gravity;return a
 }
 function step(p,v,w,dt){
  let vm=v.clone().addScaledVector(accel(v,w),dt*.5)
  p.addScaledVector(vm,dt);v.addScaledVector(accel(vm,w),dt)
  w.multiplyScalar(exp(-.0006*dt*vm.length()))
 }
 function reference(p,q,speed){
  let [v,w]=launch(p,q,speed),r=new V()
  for(let i=0;i<1800;i++){
   let y=r.y;step(r,v,w,.01)
   if(r.y<=0){r.addScaledVector(v,-.01*r.y/(r.y-y));break}
  }
  return hypot(r.x,r.z)/M
 }
 function solve(p,q){
  let lo=0,hi=115
  // A high, spinning shot can lose carry at extreme speeds. Look for
  // the peak before rejecting a target, then solve on the rising side.
  if(reference(p,q,hi)<q.carry){
   let left=lo,right=hi
   hi=0
   for(let i=0;i<18;i++){
    const third=(right-left)/3,a=left+third,b=right-third
    const da=reference(p,q,a),db=reference(p,q,b)
    if(da>=q.carry||db>=q.carry){hi=da>=q.carry?a:b;break}
    if(da<db)left=a;else right=b
   }
   if(!hi)throw Error('Carry is too long for this launch and spin. Reduce carry or change launch.')
  }
  for(let i=0;i<23;i++){let m=(lo+hi)/2;if(reference(p,q,m)<q.carry)lo=m;else hi=m}
  return (lo+hi)/2
 }
 // Contact and rolling resistance are independent. Speeds in m/s, drag in
 // m/s². A deep strike loses more rebound and forward speed than a glancing one.
 const turf={
  Green:  {rebound:.18, give:.81, crushSpeed:8.5, spinLoss:.14, grip:.52, drag:.56, grass:0},
  Fairway:{rebound:.22, give:.52, crushSpeed:11, spinLoss:.55, grip:.45, drag:1.6, grass:.025},
  Rough:  {rebound:.10, give:.89, crushSpeed:11, spinLoss:.71, grip:.52, drag:3.6, grass:.055},
  Sand:   {rebound:.06, give:.98, crushSpeed:9, spinLoss:.94, grip:.62, drag:5.8, grass:0}
 }
 // Speed of the contact point relative to the turf. For a solid sphere
 // (I = 2mr²/5), a tangential impulse of 2/7 of slip cancels it exactly.
 function grip(v,w,n,limit){
  const slip=new V().crossVectors(n,w).multiplyScalar(radius).add(v)
  const needed=slip.length()*2/7
  if(!needed)return true
  const impulse=slip.multiplyScalar(-Math.min(1,limit/needed)*2/7)
  v.add(impulse)
  w.addScaledVector(new V().crossVectors(n,impulse),-2.5/radius)
  return needed<=limit
 }
 function simulate(start,q){
  const p=start.clone(),dt=1/180,putt=q.mode==='Putt',speed=putt?Math.sqrt(2*turf.Green.drag*q.pace*.3048):q.mode==='Carry'?solve(p,q):q.speed*.44704
  let [v,w]=putt?[direction(p,q.aim).multiplyScalar(speed),new V()]:launch(p,q,speed)
  let axis=v.clone().setY(0).normalize(),rolling=putt,skidding=false,landed=putt?start.clone():null,high=p.y,maxRun=0,penalty='',holed=false,phase=putt?'Putting':'Flight',frames=[],time=0,bounces=0
  function record(){frames.push({p:p.clone(),time,phase})}
  record()
  for(let i=1;i<=5400;i++){
   time=i*dt
   if(!rolling&&!skidding)step(p,v,w,dt)
   else p.addScaledVector(v,dt)
   let floor=ground(p.x,p.z),lie=lieAt(p)
   high=Math.max(high,p.y)
   if(lie==='Out'||(lie==='Water'&&p.y<=radius)){penalty=lie;break}
   if(rolling||skidding||p.y<=floor+radius){
    p.y=floor+radius
    const n=normal(p),vn=v.dot(n),surface=turf[lie]||turf.Rough
    if(!rolling&&!skidding&&vn<0){
     if(!landed){landed=p.clone();record()}
     bounces++;phase='Bounce'
     const steepness=-vn/v.length()
     const crush=1-exp(vn/surface.crushSpeed)
     const rebound=-vn*surface.rebound*(1-.55*steepness)
     v.addScaledVector(n,-vn)
     v.multiplyScalar(1-crush*surface.give)
     w.multiplyScalar(1-crush*surface.spinLoss)
     const sticks=grip(v,w,n,surface.grip*(rebound-vn))
     if(rebound>.4&&bounces<5){v.addScaledVector(n,rebound);p.y+=.0001}
     else {rolling=sticks;skidding=!sticks;phase=rolling?'Roll':'Skid'}
    }
    if(skidding||rolling){
     v.addScaledVector(n,-v.dot(n))
     const a=new V(0,-gravity,0);a.addScaledVector(n,-a.dot(n))
     if(skidding){
      // Grass slows a low runner even before it stops skidding.
      v.addScaledVector(a,dt)
      v.multiplyScalar(1/(1+surface.grass*v.length()*dt))
      if(grip(v,w,n,surface.grip*gravity*n.y*dt)){
       skidding=false;rolling=true;phase='Roll'
      }
     }else{
      // Static friction enforces pure rolling on the local slope.
      v.addScaledVector(a,dt*5/7)
     }
    }
    if(rolling){
     const sp=v.length()
     const loss=surface.drag+surface.grass*sp*sp
     if(flatDist(p,pin)*M<.054&&sp<1.55){p.copy(pin);p.y=base*M;holed=true;break}
     if(sp<=loss*dt)break
     v.multiplyScalar(1-loss*dt/sp)
     phase=putt?'Putting':v.dot(axis)<-.05?'Spin back':'Roll'
    }
   }
   if(landed)maxRun=Math.max(maxRun,p.clone().sub(landed).dot(axis)/M)
   if(i%3===0)record()
  }
  record()
  let run=landed?p.clone().sub(landed).dot(axis)/M:0
  return {frames,end:p.clone(),landed,penalty,holed,speed:speed/.44704,carry:landed?flatDist(landed,start):flatDist(start,p),run,back:maxRun-run,apex:(high-start.y)/M,total:flatDist(start,p),time,bounces,putt}
 }
 return {pin,flatDist,direction,reference,solve,simulate}
}
