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
 // Midpoint flight integration. Smooth empirical approximations to dimpled-ball coefficients.
 function accel(v,w){
  let speed=v.length(), S=radius*w.length()/Math.max(speed,.001)
  let k=.5*1.205*PI*radius**2/.04593
  let a=v.clone().multiplyScalar(-k*speed*(.226+.105*Math.min(S,.8)+.06*exp(-speed/12)))
  a.addScaledVector(new V().crossVectors(w,v).normalize(),k*speed**2*.34*(1-exp(-4*S)))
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
  if(reference(p,q,hi)<q.carry)throw Error('Carry is too long for this launch and spin. Reduce carry or change launch.')
  for(let i=0;i<23;i++){let m=(lo+hi)/2;if(reference(p,q,m)<q.carry)lo=m;else hi=m}
  return (lo+hi)/2
 }
 function simulate(start,q){
  const p=start.clone(),dt=1/180,putt=q.mode==='Putt',speed=putt?Math.sqrt(2*.56*q.pace*.3048):q.mode==='Carry'?solve(p,q):q.speed*.44704
  let [v,w]=putt?[direction(p,q.aim).multiplyScalar(speed),new V()]:launch(p,q,speed)
  let axis=v.clone().setY(0).normalize(),rolling=putt,landed=putt?start.clone():null,high=p.y,maxRun=0,penalty='',holed=false,phase=putt?'Putting':'Flight',frames=[],time=0,bounces=0
  function record(){frames.push({p:p.clone(),time,phase})}
  record()
  for(let i=1;i<=5400;i++){
   time=i*dt
   if(!rolling)step(p,v,w,dt)
   else p.addScaledVector(v,dt)
   let floor=ground(p.x,p.z),lie=lieAt(p)
   high=Math.max(high,p.y)
   if(lie==='Out'||(lie==='Water'&&p.y<=radius)){penalty=lie;break}
   if(rolling||p.y<=floor+radius){
    p.y=floor+radius
    let n=normal(p),vn=v.dot(n)
    if(!rolling&&vn<0){
     if(!landed){landed=p.clone();record()}
     bounces++;phase='Bounce'
     // Energy loss from turf deformation, then a friction impulse on a solid sphere.
     const green=lie==='Green',sand=lie==='Sand',rough=lie==='Rough'
     // A steeper impact sinks farther into a soft green. Keep the existing
     // response for shallow chips and small hops, preserving backspin as
     // the turf absorbs more of the incoming speed on full approaches.
     const softness=green?clamp((-vn-7)/15):0
     const e=sand?.055:green?.17-.05*softness:rough?.085:.155
     v.addScaledVector(n,-vn)
     let crush=1-exp(vn/12)
     v.multiplyScalar(1-crush*(sand?.98:green?.64+.16*softness:rough?.88:.69))
     w.multiplyScalar(1-crush*(green?.12:sand?.94:rough?.71:.43))
     let slip=new V().crossVectors(n,w).multiplyScalar(radius).add(v)
     let J=slip.clone().multiplyScalar(-Math.min(2/7,(1+e)*-vn*.39/Math.max(.00001,slip.length())))
     v.add(J);w.addScaledVector(new V().crossVectors(n,J),-2.5/radius)
     if(-vn*e>.4&&bounces<5){v.addScaledVector(n,-vn*e);p.y+=.0001}
     else {rolling=true;phase='Roll'}
    }
    if(rolling){
     v.addScaledVector(n,-v.dot(n))
     // Static friction enforces pure rolling, with 5/7 of tangential gravity.
     const a=new V(0,-gravity,0);a.addScaledVector(n,-a.dot(n))
     v.addScaledVector(a,dt*5/7)
     const sp=v.length()
     // Grass resists a fast ball more strongly. Keep a base resistance
     // at low speed so a downhill fairway still takes pace off the ball.
     const loss=lie==='Green'?.56:lie==='Sand'?5.8:
      lie==='Rough'?3.6+.055*sp*sp:1.85+.025*sp*sp
     if(flatDist(p,pin)*M<.054&&sp<1.55){p.copy(pin);p.y=base*M;holed=true;break}
     if(sp<=loss*dt)break
     v.multiplyScalar(1-loss*dt/sp)
     if(v.dot(axis)<-.05)phase='Spin back'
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
