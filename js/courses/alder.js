// Alder Heath. Original Golden Age routing, measured from the front tees.
(function(){
 // Green shapes and relief use local coordinates relative to the cup.
 const driverCarry=205
 const square=[[-10,-9],[0,-10],[10,-9],[11,0],[10,9],[0,10],[-10,9],[-11,0]]
 const diagonal=[[-13,3],[-5,-5],[8,-11],[13,-6],[9,2],[-6,11],[-12,9]]
 const long=[[-7,-12],[7,-12],[8,0],[7,12],[-7,12],[-8,0]]
 const broad=[[-13,-5],[0,-7],[13,-5],[13,5],[0,8],[-13,5]]
 const bowl=(x,s)=>.004*(x*x+s*s)
 const crown=(x,s)=>-.0028*(x*x+s*s)
 const ridge=(x,s)=>.34*(Math.exp(-((x+4)**2)/10)-Math.exp(-1.6))
 const swale=(x,s)=>-.48*(Math.exp(-((s+4)**2)/9)-Math.exp(-16/9))
 const shelf=(x,s)=>.23*Math.tanh((s+.3*x)/3)
 const redan=(x,s)=>.33*Math.exp(-((x-9)**2+(s+6)**2)/24)
 // Bunkers: [right, forward, half-width, half-depth, skew]. Negative
 // forward values measure back from the green. The narrow cut-ins form noses.
 function bunker([x,s,w,d,skew=0],yards){
  const y=s<0?yards+s:s
  return [[-1,-.5],[-.54,-1],[.06,-.61],[.72,-.93],[1,-.25],[.86,.81],
   [.36,1],[.04,.45],[-.68,.92],[-1,.48]].map(([u,v])=>[x+u*w,y+v*d+u*skew])
 }
 // Fairway stations: [forward, center, half-width, elevation].
 function hole(name,par,yards,tee,green,stations,sand,shape,slope,contour,tip){
  const path=[[0,0,6,tee],...stations,[yards-21,0,14,green-.7],[yards,0,19,green]]
  const distances=path.map(p=>p[0])
  const center=d3.scaleLinear().domain(distances).range(path.map(p=>p[1])).clamp(true)
  const width=d3.scaleLinear().domain(distances).range(path.map(p=>p[2])).clamp(true)
  const level=d3.scaleLinear().domain(distances).range(path.map(p=>p[3])).clamp(true)
   .interpolate((a,b)=>t=>a+(b-a)*t*t*(3-2*t))
  const edge=side=>path.map(([s,x,w])=>[x+side*w,s])
  const fairway=[...edge(-1),[-12,yards+16],[12,yards+16],...edge(1).reverse()]
  const groves=[[-36,yards+34,6],[38,yards+28,4]]
  for(const [s,x,w] of stations){
   groves.push([x-w-21,s-6,5],[x+w+18,s+9,4])
  }
  return {name,tip,par,yards,tee,green,center,slope,contour,groves,width,
   carry:par===3?yards+green-tee-2:driverCarry,
   terrain(x,s){
    const dx=x-center(s)
    // Lift the shoulders outside the landing area into folds of heath.
    const edge=Math.max(0,Math.abs(dx)-width(s)-6)
    const shoulder=(1-Math.exp(-edge*edge/1400))*(9+5*Math.sin(s*.046+x*.02)+3*Math.cos(x*.08))
    return level(s)+shoulder+1.3*Math.sin(dx*.065)*Math.sin(s*.028)
   },
   fairways:[fairway],greens:[shape.map(([x,s])=>[x,yards+s])],
   bunkers:sand.map(b=>bunker(b,yards))}
 }

 courses.push({id:'alder',club:'Alder Heath',name:'Old Course · Front tees',
  ...alderScenery,showElevation:true,driverCarry,woodCarry:185,bunkerDepth:1.12,
  holes:[
   hole('The Avenue',4,324,32,9,[[83,8,24,22],[193,21,29,12],[262,14,19,7]],
    [[-6,181,7,5,3],[44,214,6,10],[15,-6,4,10],[-14,-12,6,3]],
    square,[.012,.019],null,'Favor the right half for a view past the front left bunker.'),
   hole('Cape',4,357,12,32,[[94,-20,22,7],[185,-44,27,16],[253,-37,22,27],[306,-13,17,30]],
    [[-13,147,8,6,-4],[-17,171,7,11],[-21,201,7,13],[-11,-12,9,4,3],[15,-3,4,9]],
    diagonal,[.018,.012],shelf,'Follow the bend left or carry the diagonal sand to shorten the approach.'),
   hole('Redan',3,146,36,10,[[57,5,16,18],[104,9,17,9]],
    [[-7,-10,12,4,-5],[-17,-1,4,7],[12,157,6,4,-2]],
    diagonal,[.035,-.024],redan,'Land on the high right shoulder and let the slope feed the ball left.'),
   hole('Great Hazard',5,465,8,36,[[105,17,24,19],[207,29,27,10],[292,6,32,14],[352,-21,23,24],[409,-11,19,32]],
    [[6,188,6,10],[49,224,7,6],[-4,289,11,6,3],[14,301,10,7,-4],[28,288,7,5],
     [2,315,8,4],[14,-9,6,8],[-15,-4,4,9]],
    square,[-.012,.023],ridge,'The second shot can skirt the bunker complex on the left or fly over it.'),
   hole('The Bottle',4,302,12,23,[[87,2,30,6],[160,-8,35,18],[216,-21,20,14],[255,-10,15,17]],
    [[-2,145,6,9],[2,169,5,8],[0,191,4,6],[-39,208,6,9],[-13,-9,5,7],[14,-5,4,9]],
    long,[-.019,.012],shelf,'Choose a side of the central bunkers. The left lane opens the green.'),
   hole('Short',3,119,31,9,[[54,-3,14,12],[82,0,13,6]],
    [[-15,-3,4,12],[15,-3,4,12],[-8,-15,6,3],[9,-15,6,3],[0,134,13,3]],
    square,[.006,.012],crown,'Aim for the middle of the raised green. Its edges shed shots into sand.'),
   hole('The Quarry',4,373,49,10,[[104,-7,24,31],[191,22,28,14],[255,39,22,9],[314,16,18,16]],
    [[-4,198,7,12,3],[6,218,6,6],[58,243,6,11],[-14,-5,4,10],[10,-13,8,4,3]],
    diagonal.map(([x,s])=>[-x,s]),[-.016,.021],null,'Drive down the right side of the hollow to see the angled green.'),
   hole('Alps',5,486,17,12,[[112,-19,24,9],[217,-31,26,19],[308,12,26,13],[384,24,25,29],[430,8,15,17]],
    [[-8,219,6,10],[-4,307,9,6,3],[42,367,7,10],[-6,-23,15,5,1],[15,-6,5,9]],
    broad,[.009,.013],bowl,'The last ridge hides a cross bunker. The right apron leaves a way around.'),
   hole('Double Plateau',4,349,7,36,[[94,12,20,14],[185,30,25,10],[249,20,21,18],[296,-6,17,27]],
    [[7,175,6,8],[51,208,7,12],[-17,286,6,11],[-15,-6,4,9],[13,-13,7,4]],
    square,[.008,.01],(x,s)=>.18*(Math.tanh(x/3)+Math.tanh(s/3)),
    'The cup sits between two shelves. Keep the approach below the hole.'),
   hole('Principal’s Nose',4,338,38,9,[[92,-4,24,26],[180,-22,32,13],[245,-17,27,18],[291,2,16,12]],
    [[-4,192,4,4],[3,200,5,4],[-5,205,4,4],[-45,227,5,9],[-14,-9,6,7],[14,-5,5,10]],
    long,[.016,.018],null,'A cluster of three pots splits the landing area. There is more room left.'),
   hole('Biarritz',3,163,22,12,[[70,3,16,9],[112,0,13,7]],
    [[-13,-3,4,15],[13,-3,4,15],[-3,180,9,3]],
    long,[.004,.009],swale,'Carry the transverse swale to reach the back shelf or run through it.'),
   hole('The Elbow',5,457,11,29,[[110,18,24,19],[207,44,26,32],[281,26,28,19],[351,-15,22,12],[412,-7,16,21]],
    [[18,194,8,13],[30,267,6,6],[-29,338,8,7,-5],[6,363,7,12],[-15,-4,4,9],[13,-13,6,4]],
    square,[-.013,.02],shelf,'Play to the high right elbow, then turn left for the uphill approach.'),
   hole('Punchbowl',4,315,25,13,[[79,-13,21,16],[171,-25,26,26],[235,-17,20,27],[267,-5,16,19]],
    [[-46,167,6,9],[-2,199,8,6,4],[-16,-6,4,9],[16,-6,4,9]],
    broad,[.004,.008],bowl,'Use the raised banks to gather a running shot toward the cup.'),
   hole('The Narrows',4,362,42,8,[[92,17,25,26],[181,23,21,19],[247,-12,18,9],[303,-22,22,6]],
    [[1,177,6,10],[38,192,6,12],[18,224,7,8],[-29,252,6,7],[7,-13,11,4,5],[-16,-1,4,9]],
    diagonal.map(([x,s])=>[-x,s]),[-.016,.012],ridge,'Stop short of the pinch or thread the drive between the staggered bunkers.'),
   hole('Reverse Redan',3,133,8,23,[[53,-4,14,6],[94,-9,16,14]],
    [[8,-10,11,4,5],[17,-1,4,8],[-12,144,6,4,2]],
    diagonal.map(([x,s])=>[-x,s]),[-.034,-.019],(x,s)=>redan(-x,s),
    'Take extra club uphill. A ball landing left can turn toward the pin.'),
   hole('Sahara',4,344,9,25,[[80,-9,23,18],[168,-27,27,24],[235,-14,24,12],[289,9,17,17]],
    [[-10,118,14,6,6],[14,129,13,7,4],[33,145,8,6],[-39,233,6,9],[-11,-14,9,4],[15,-3,4,11]],
    square,[.014,.022],crown,'The left edge of the sandy ridge leaves a clear route for a shorter drive.'),
   hole('The Spine',5,491,44,11,[[106,12,24,26],[200,25,27,13],[287,-9,29,22],[366,-36,24,26],[431,-15,20,15]],
    [[3,203,7,10],[46,223,5,7],[-25,288,9,5,-5],[-12,352,6,13],[-52,385,6,9],[15,-9,6,9],[-14,-5,5,10]],
    square,[.005,.015],ridge,'Follow the ridge left on the second shot. A spine divides the green.'),
   hole('Home',4,371,8,41,[[97,-18,24,6],[196,-33,27,17],[260,-14,23,27],[316,6,19,31]],
    [[-9,181,7,8],[-12,203,6,9],[-54,225,7,10],[5,277,8,6,-4],[-14,-13,7,5],[14,-12,7,5],[0,385,10,3]],
    broad,[-.008,.021],shelf,'A drive left opens the uphill finish. The gap between the front bunkers is wide enough to run one in.')
  ]})
})()
