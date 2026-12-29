// Essex County Country Club (West Orange, NJ) — the back nine, from the Gold tees.
// Gold tees: 6,001 yards, par 71 for 18; this nine is par 35 over 3,005 yards.
// Scorecard: https://par-5.com/courses/nj/essex-county-country-club-west-orange-nj/
// Hole names and notes: the club's own course tour (essexcountycc.com/golf),
// The Fried Egg's review (thefriedegg.com/courses/essex-county-country-club),
// Golfadelphia's 2023 profile and Golf Club Atlas. Layouts are illustrative,
// drawn from aerials and those descriptions. Raynor/Banks templates throughout:
// Banks, Eden, Maiden, Barnes, Alps, Biarritz-Redan, Double Plateau, Reverse Redan.
// Stations: [forward, center, half-width, elevation, cross slope in percent].
// Elevations are feet, tee to green as reported by The Fried Egg.
// Negative bunker distances count back from the pin.
function essexHole(par,yards,tee,green,slope,stations,sand,tip){
 const path=[[0,0,6,tee,0],...stations,[yards-22,0,15,green,0],[yards,0,18,green,0]]
 const edge=side=>path.map(([s,x,w])=>[x+side*w,s])
 const fairways=[[...edge(-1),[-10,yards+15],[10,yards+15],...edge(1).reverse()]]
 const center=d3.scaleLinear().domain(path.map(p=>p[0])).range(path.map(p=>p[1])).clamp(true)
 const profile=d3.scaleLinear().domain(path.map(p=>p[0])).range(path.map(p=>[p[3],p[4]]))
  .clamp(true).interpolate((a,b)=>{
   const blend=d3.interpolateNumberArray(a,b)
   return t=>blend(t*t*(3-2*t))
  })
 function terrain(x,s){
  const [level,bank]=profile(s)
  return level+bank*Math.tanh((x-center(s))/36)*.36
 }
 const bunkers=sand.map(([x,s])=>{
  const forward=s<0?yards+s:s
  return [[-4,-3],[0,-6],[4,-4],[3,1],[4,5],[-1,6],[-5,2]].map(([u,v])=>[x+u,forward+v])
 })
 const groves=[]
 for(const side of [-1,1]){
  for(const [s,x,w] of stations)groves.push([x+side*(w+15),s,7])
  groves.push([side*33,yards-14,6],[side*22,yards+36,9])
 }
 const tilt=Math.sign(slope[0])
 const greens=[[[-11,-1],[-7,-9],[2,-10],[10,-6],[11,3],[5,10],[-5,11],[-10,7]]
  .map(([x,s])=>[tilt*x,yards+s])]
 return {par,yards,tee,green,slope,carry:par===3?yards+green-tee-2:210,
  terrain,center,fairways,greens,bunkers,water:[],groves,tip}
}

courses.push({id:'essex',club:'Essex County CC',name:'West Orange · Back Nine · Gold tees',
 teeColor:0xc9a227,roundId:'essex.gold',
 rough:'#476b2e',fairway:'#7cab45',fairwayEdge:'#59832f',holes:[
  // No. 10 "Banks" — Straightaway downhill par 4, down 68 feet. Left-center
  // tee shot; a hidden bunker guards the left of the fairway. The approach
  // drops severely to a back-to-front green — one less club, never long.
  essexHole(4,427,74,6,[.012,.016],
   [[120,-4,23,52,2],[240,-8,24,30,-2],[340,-5,20,14,2]],
   [[-27,255],[-13,-8],[14,-10],[2,436]],
   'No. 10 · Banks. Straightaway but down 68 feet. Left-center off the tee — a hidden bunker guards the left — then a severely downhill approach to a back-to-front green. One less club, and never long: a back bunker waits.'),
  // No. 11 "Eden" — Over a deep chasm, up 13 feet, false front,
  // bunkers on three sides. All carry.
  essexHole(3,174,10,23,[.016,.010],
   [[70,0,11,-16,0],[120,0,13,8,2]],
   [[-13,-4],[14,-5],[-2,-17]],
   'No. 11 · Eden. Over a deep chasm to a green bunkered on three sides with a false front. All carry, and a long iron to hold it.'),
  // No. 12 "Maiden" — The No. 1 handicap hole. Back over the same ravine,
  // then a blind 52-foot climb to a sharply angled green.
  essexHole(4,359,6,58,[.014,-.018],
   [[75,2,16,-12,2],[175,7,21,14,-3],[265,11,19,34,2]],
   [[19,150],[-14,-12],[15,-15]],
   'No. 12 · Maiden. Back over the ravine the 11th crossed, then a blind climb — 52 feet uphill to a sharply angled green. The No. 1 handicap hole; a left pin behind the bunker is a sucker pin.'),
  // No. 13 "Barnes" — Three-shot par 5, down 33 feet. Drive left-center
  // between pinching bunkers, a long second to clear the cross bunkers
  // (the carry is shorter on the left), then a short approach over a
  // severe false front to a convex green.
  essexHole(5,477,40,7,[-.010,.014],
   [[130,-3,23,30,2],[260,-8,22,18,-2],[370,-6,20,10,2]],
   [[-24,240],[24,243],[-10,355],[12,358],[-13,-10],[14,-8]],
   'No. 13 · Barnes. A three-shot par 5. Drive left-center between the pinching bunkers, then a 180–200 yard second to clear the cross bunkers — the carry is shorter on the left. The convex green has a severe false front.'),
  // No. 14 "Alps" — Short par 4 climbing 48 feet to a kidney-shaped
  // punchbowl green fronted by a Lion's Mouth bunker, mounds all around.
  essexHole(4,301,8,56,[-.010,.020],
   [[100,3,20,24,2],[200,6,19,40,-2]],
   [[0,-16],[-15,-6],[15,-6]],
   'No. 14 · Alps. Only 301 yards but 48 feet straight uphill to a kidney-shaped punchbowl green, fronted by a Lion\u2019s Mouth bunker. Miss in the bowl and the mounds will feed it back.'),
  // No. 15 "Raynor" — Biarritz-Redan. A long downhill par 3 (down 39 feet)
  // played at a 45-degree angle: a Biarritz swale short of the green, a
  // Redan kicking slope that bounces balls toward the center, a square
  // back-to-front green with a spine, deep bunkers left and behind.
  essexHole(3,185,46,7,[.018,-.012],
   [[70,4,12,28,2],[150,8,13,2,0]],
   [[-16,120],[-17,150],[-15,-8],[0,196]],
   'No. 15 · Raynor. A Biarritz-Redan played at 45 degrees: swale short of the green, a kicking slope that bounces balls toward the center, deep bunkers left and behind. Downhill 39 feet — check the wind.'),
  // No. 16 "Double Plateau" — Sharp uphill dogleg right (up 32 feet).
  // Drive right-center past two left fairway bunkers; the Principal's Nose
  // sits ~70 yards short, a false front guards the green, and the double
  // plateau surface — front right and back left tiers — decides the putt.
  essexHole(4,346,10,42,[.012,.018],
   [[110,14,20,22,-2],[210,30,21,32,2],[290,26,18,38,-2]],
   [[-24,180],[-26,215],[0,276],[-14,-9]],
   'No. 16 · Double Plateau. A sharp uphill dogleg right — drive right-center, avoid the Principal\u2019s Nose 70 yards short, and find the right tier: front right or back left. The wrong plateau is a three-putt.'),
  // No. 17 "Reverse Redan" — Dogleg left early (up 10 feet). The tee shot
  // of 220–230 must cover the right-side bunker at 175; the uphill second
  // plays to a reverse Redan green — false front, moving front to back and
  // left to right — with the deepest bunker on the course to its right.
  essexHole(4,367,20,30,[-.016,.014],
   [[100,-12,20,24,2],[200,-26,21,26,-2],[290,-18,19,28,2]],
   [[22,175],[17,-6],[-15,-12]],
   'No. 17 · Reverse Redan. Dogleg left: 220–230 off the tee, covering the right bunker at 175, then uphill to a green that runs away left to right. The deepest bunker on the course guards the right. Be happy with a par.'),
  // No. 18 "Home" — "Strongest finish in NJ." Downhill drive, then a long
  // second climbing 40+ feet; the false front sends anything short back
  // down the hill. Two-tiered green, back to front, below the clubhouse.
  essexHole(4,369,44,36,[.010,-.016],
   [[130,-2,22,22,2],[230,-4,21,14,-2],[315,-2,19,28,2]],
   [[-24,215],[25,240],[-14,-10],[15,-12]],
   'No. 18 · Home. Downhill drive, then a long second climbing 40+ feet — add at least one club. The false front sends anything short back down the hill. Two-tiered green below the clubhouse.'),
 ]})
