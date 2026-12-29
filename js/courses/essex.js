// Essex County Country Club (West Orange, NJ) — all 18 holes, from the Gold tees.
// Gold tees: 6,001 yards, par 71 (rating 69.2, slope 126). Front 36 / 2,996, back 35 / 3,005.
// Scorecard: https://par-5.com/courses/nj/essex-county-country-club-west-orange-nj/
// Hole names and notes: the club's own course tour (essexcountycc.com/golf),
// The Fried Egg's review (thefriedegg.com/courses/essex-county-country-club),
// Golfadelphia's 2023 profile and Golf Club Atlas. Layouts refined against
// frames from The DROP Podcast's "Playing Essex County CC" video (YouTube
// _Os2JXqCFjo) — notably the Turtle Pond's position on No. 8 and the big
// bunker hugging the left of the No. 6 green. Tillinghast on the front
// (1 is a Gil Hanse rebuild), Raynor/Banks templates on the back.
// Stations: [forward, center, half-width, elevation, cross slope in percent].
// Elevations are feet; back-nine tee-to-green changes as reported by The Fried Egg.
// Negative bunker distances count back from the pin.
function essexHole(par,yards,tee,green,slope,stations,sand,tip,pond){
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
  terrain,center,fairways,greens,bunkers,water:pond||[],groves,tip}
}

courses.push({id:'essex',club:'Essex County CC',name:'West Orange · Gold tees',
 teeColor:0xc9a227,roundId:'essex.gold',
 rough:'#476b2e',fairway:'#7cab45',fairwayEdge:'#59832f',holes:[
  // No. 1 "Away" — The Hanse opener. Driver or 3-wood up the right center
  // ~240 to avoid the cross bunkers; cutting the corner is not worth it.
  // Short iron downhill to a large dustpan green, front to back, right to left.
  essexHole(4,369,26,8,[-.012,.014],
   [[95,-8,20,21,3],[195,-24,22,14,2],[285,-38,19,9,-2]],
   [[-20,238],[18,244],[-13,-8],[14,-11]],
   'No. 1 · Away. Up the right center about 240 to avoid the cross bunkers — cutting the corner is not worth the risk. Short iron downhill to a big dustpan green that moves front to back and right to left.'),
  // No. 2 "Mt. Pleasant" — Tillinghast. Short uphill par 4: a blind tee shot
  // of ~200 aimed left-center, a left fairway bunker 40 yards from the green,
  // and a severe back-to-front green. Driver is not the play.
  essexHole(4,277,6,22,[.014,.018],
   [[90,2,19,13,2],[180,4,18,18,-2]],
   [[-20,237],[13,-9],[-14,-13]],
   'No. 2 · Mt. Pleasant. Blind uphill tee shot of about 200, aimed left-center — driver is not the play. A left fairway bunker sits 40 yards from a green that slopes severely back to front. Stay below the hole.'),
  // No. 3 "Leven" — Fairway bunkers pinch at ~270 left and 240–270 right
  // (scaled down from the back tees here); a slightly uphill second is
  // blocked by the mound that gives the hole its name, to a convex green.
  essexHole(4,358,10,16,[.008,.012],
   [[110,3,21,13,2],[220,5,20,14,-2],[295,2,18,15,2]],
   [[-23,248],[22,232],[24,255],[-14,-10],[15,-8]],
   'No. 3 · Leven. Aim at the left chimney: fairway bunkers pinch on both sides in the landing zone. The slightly uphill second is blocked by the mound that names the hole — trust the number to a convex green.'),
  // No. 4 "Edison" — Named for longtime member Thomas Edison. A lengthy
  // par 4: drive left-center, avoiding the left fairway bunker; the green
  // runs front to back with a spine down its center.
  essexHole(4,410,12,10,[.006,.014],
   [[120,-3,22,13,2],[240,-5,22,11,-2],[330,-3,19,10,2]],
   [[-25,248],[16,-9],[-15,-13]],
   'No. 4 · Edison. The course toughens up. Drive left-center, avoiding the left fairway bunker, and play the approach to the correct side of the spine that bisects the front-to-back green.'),
  // No. 5 "Cross" — The toughest hole on the front. Tee shot right-center;
  // a classic Tillinghast cross bunker (a triplet) bisects the fairway
  // ~100 yards out and the ground falls 10+ feet to a fallaway green with
  // a severe front-to-back slope. Land it short and run it on.
  essexHole(4,410,14,6,[-.012,.016],
   [[105,4,21,19,2],[215,9,23,24,-2],[305,3,20,16,3]],
   [[-15,318],[0,322],[15,318],[17,-9],[-18,-15]],
   'No. 5 · Cross. The toughest hole on the front nine. Right-center off the tee, then the cross bunkers bisect the fairway 100 yards out and the ground falls away to the green. Play the second to the front and let it run.'),
  // No. 6 "Tillie" — A mid-length uphill par 3. Take an extra club to a
  // difficult back-to-front green; misses left are better than right.
  essexHole(3,164,8,20,[.016,.012],
   [[80,0,12,13,2]],
   [[-14,-8],[-16,0],[14,-6]],
   'No. 6 · Tillie. Uphill par 3 — take an extra club to a difficult back-to-front green. Miss left if you miss; trouble surrounds the right side. Par is good anytime.'),
  // No. 7 "Long" — The first Raynor/Banks hole, a monster three-shot par 5
  // (650 from the tips). Avoid the left bunker off the tee and the fairway
  // bunker on the right ~90 yards from the green; uphill third to a green
  // with a false front and a spine bisecting the surface.
  essexHole(5,455,24,16,[.008,-.012],
   [[115,3,23,19,2],[225,-7,24,10,-3],[325,-17,21,8,2],[395,-21,18,13,0]],
   [[-23,195],[20,365],[16,-28],[-16,-7],[17,-5]],
   'No. 7 · Long. A monster three-shot par 5. Avoid the left bunker off the tee and the right fairway bunker 90 yards from the green; the uphill third plays to a false front and a spine through the putting surface.'),
  // No. 8 "Turtle Pond" — Short par 5, downhill off the tee, left-center,
  // with the pond ~280 yards away (from the back tees). Reachable with an
  // uphill 200-yard second to a false-fronted green: deep bunker right,
  // tight bunker left. A birdie chance.
  essexHole(5,416,30,18,[-.008,.012],
   [[120,-3,23,20,2],[230,-6,22,10,-2],[330,-4,19,13,2]],
   [[18,-10],[-15,-12],[24,300]],
   'No. 8 · Turtle Pond. Downhill off the tee, left-center, with the pond waiting at driving distance. It is reachable with an uphill 200-yard second — but the green has a false front, a deep bunker right and a tight one left.',
   [[-16,196],[16,190],[38,212],[36,250],[8,262],[-14,244]]),
  // No. 9 "Short" — The Short template, Raynor-styled: the smallest green
  // on the course, straight uphill with a huge fronting bunker, two-tiered
  // and back to front. Add club. No room for bailout.
  essexHole(3,137,4,26,[.018,.014],
   [[65,0,11,14,0]],
   [[-8,-13],[8,-13],[-14,-4],[14,-5]],
   'No. 9 · Short. The smallest green on the course, straight uphill behind a huge fronting bunker, two-tiered and back to front. Add club — there is no bailout anywhere.'),
  // No. 10 "Banks" — Straightaway downhill par 4, down 68 feet. Left-center
  // tee shot; a hidden bunker guards the left of the fairway. The approach
  // drops severely to a back-to-front green — one less club, never long.
  essexHole(4,427,74,6,[.012,.016],
   [[120,-4,23,52,2],[240,-8,24,30,-2],[340,-5,20,14,2]],
   [[-27,255],[-13,-8],[14,-10],[2,436]],
   'No. 10 · Banks. Straightaway but down 68 feet — the start of what many call the best back nine in NJ. Left-center off the tee (a hidden bunker guards the left), then a severely downhill approach. One less club, and never long: a back bunker waits.'),
  // No. 11 "Eden" — The signature hole. Eden, Strath and Hill bunkers guard
  // a shallow green bisected by a spine, up 13 feet over the chasm; short
  // shots roll all the way back down the hill, and Eden bunkers wait behind.
  essexHole(3,174,10,23,[.016,.010],
   [[70,0,11,-16,0],[120,0,13,8,2]],
   [[-13,-4],[14,-5],[-2,-17],[0,190]],
   'No. 11 · Eden. The signature hole — Eden, Strath and Hill bunkers around a shallow green bisected by a spine. Short rolls all the way back down the hill; the Eden bunkers behind are trouble too. Par is very good here.'),
  // No. 12 "Maiden" — The No. 1 handicap hole. A long uphill par 4 to a
  // hogsbacked fairway, a ravine and three bunkers down the right, then a
  // long approach to a road-hole green complex and a maiden green —
  // two plateaus and a gully. Up 52 feet.
  essexHole(4,359,6,58,[.014,-.018],
   [[75,2,16,-12,2],[175,7,21,14,-3],[265,11,19,34,2]],
   [[24,190],[26,240],[19,150],[-14,-12],[15,-15]],
   'No. 12 · Maiden. The No. 1 handicap hole. Center-left off the tee to a hogsbacked fairway — a ravine and three bunkers line the right — then a long approach, 52 feet uphill in all, to a road-hole green complex: two plateaus and a gully.'),
  // No. 13 "Barnes" — Three-shot par 5, down 33 feet. Drive left-center
  // between pinching bunkers, a long second to clear the cross bunkers
  // (the carry is shorter on the left), then a short approach over a
  // severe false front to a convex green.
  essexHole(5,477,40,7,[-.010,.014],
   [[130,-3,23,30,2],[260,-8,22,18,-2],[370,-6,20,10,2]],
   [[-24,240],[24,243],[-10,355],[12,358],[-13,-10],[14,-8]],
   'No. 13 · Barnes. A three-shot par 5. Drive left-center between the pinching bunkers, then a 180–200 yard second to clear the cross bunkers — the carry is shorter on the left. The convex green has a severe false front.'),
  // No. 14 "Alps" — Short Alps par 4 climbing 48 feet. Long hitters can
  // clear the right-side bunker with a 265 carry; otherwise lay back. The
  // blind second is severely uphill to a punchbowl, kidney-shaped green
  // protected by a Lion's Mouth bunker.
  essexHole(4,301,8,56,[-.010,.020],
   [[100,3,20,24,2],[200,6,19,40,-2]],
   [[22,235],[0,-16],[-15,-6],[15,-6]],
   'No. 14 · Alps. Only 301 yards but the blind second is severely uphill — 48 feet in all — to a kidney-shaped punchbowl green fronted by a Lion\u2019s Mouth bunker. Lay back, note the pin, and attack.'),
  // No. 15 "Raynor" — Biarritz-Redan. A long downhill par 3 (down 39 feet)
  // played at a 45-degree angle: a Biarritz swale short of the green, a
  // Redan kicking slope that bounces balls toward the center, a square
  // back-to-front green with a spine, deep bunkers left and behind.
  essexHole(3,185,46,7,[.018,-.012],
   [[70,4,12,28,2],[150,8,13,2,0]],
   [[-16,120],[-17,150],[-15,-8],[0,196]],
   'No. 15 · Raynor. A Biarritz-Redan played at 45 degrees: swale short of the green, a kicking slope that bounces balls toward the center, deep bunkers left and behind. Downhill 39 feet — check the wind, and a draw helps shorter hitters.'),
  // No. 16 "Double Plateau" — Sharp uphill dogleg right (up 32 feet).
  // Drive right-center past two left fairway bunkers; the Principal's Nose
  // sits ~70 yards short, a false front guards the green, and the double
  // plateau surface — front right and back left tiers — decides the putt.
  essexHole(4,346,10,42,[.012,.018],
   [[110,14,20,22,-2],[210,30,21,32,2],[290,26,18,38,-2]],
   [[-24,180],[-26,215],[0,276],[-14,-9]],
   'No. 16 · Double Plateau. A sharp uphill dogleg right — challenge the right side for the better line, avoid the Principal\u2019s Nose 70 yards short, and find the right tier: front right or back left. The wrong plateau is a three-putt.'),
  // No. 17 "Reverse Redan" — Dogleg left early (up 10 feet). The tee shot
  // of 220–230 must cover the right-side bunker at 175; the uphill second
  // plays to a reverse Redan green — false front, moving front to back and
  // left to right. The deepest bunker on the course is right of the green;
  // the club calls the left greenside bunker the toughest spot on the course.
  essexHole(4,367,20,30,[-.016,.014],
   [[100,-12,20,24,2],[200,-26,21,26,-2],[290,-18,19,28,2]],
   [[22,175],[17,-6],[-15,-12]],
   'No. 17 · Reverse Redan. Dogleg left: 220–230 off the tee, covering the right bunker at 175, then uphill to a green that runs away front to back and left to right. The deepest bunker on the course guards the right — and the left greenside bunker is the toughest spot out here. Be happy with a par.'),
  // No. 18 "Home" — "Strongest finish in NJ." Downhill drive, then a long
  // second climbing 40+ feet; the false front sends anything short back
  // down the hill. Two-tiered green, back to front, below the clubhouse.
  essexHole(4,369,44,36,[.010,-.016],
   [[130,-2,22,22,2],[230,-4,21,14,-2],[315,-2,19,28,2]],
   [[-24,215],[25,240],[-14,-10],[15,-12]],
   'No. 18 · Home. Downhill drive, then a long second climbing 40+ feet — add at least one club. The false front sends anything short back down the hill. Two-tiered green below the clubhouse.'),
 ]})
