// Pars and shortest tee yardages from
// https://thegrint.com/golf-courses/rest-of-world/japan/kawana-hotel-golf-course/fuji
// Stations: [forward, center, half-width, elevation, cross slope in percent].
// Negative bunker distances count back from the pin. Coast is -1 left, 1 right.
function headlandHole(par,yards,tee,green,slope,stations,sand,coast=0){
 const path=[[0,0,6,tee,0],...stations,[yards-22,0,15,green,0],[yards,0,18,green,0]]
 const edge=side=>path.map(([s,x,w])=>[x+side*w,s])
 const fairways=[[...edge(-1),[-10,yards+15],[10,yards+15],...edge(1).reverse()]]
 // Ease between elevation stations so ridges and hollows have rounded crests.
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
 // The cliff follows the outside of the fairway. Cutting across a bay
 // shortens the approach but brings the water into play.
 const water=[]
 if(coast){
  const shore=path.map(([s,x,w])=>[x+coast*(w+9),s])
  water.push([[180*coast,-120],[42*coast,-75],...shore,[39*coast,yards+85],[180*coast,yards+85]])
 }
 const groves=[]
 for(const side of [-1,1]){
  if(side===coast)continue
  for(const [s,x,w] of stations)groves.push([x+side*(w+14),s,6])
  groves.push([side*31,yards-12,5],[side*20,yards+35,8])
 }
 const tilt=Math.sign(slope[0])
 const greens=[[[-11,-1],[-7,-9],[2,-10],[10,-6],[11,3],[5,10],[-5,11],[-10,7]]
  .map(([x,s])=>[tilt*x,yards+s])]
 return {par,yards,tee,green,slope,carry:par===3?yards+green-tee-2:210,
  terrain,center,fairways,greens,bunkers,water,groves}
}

courses.push({id:'headland',legacyId:'kawana',club:'Headland Bay',name:'Cliff Course · Red tees',
 teeColor:0xcf2928,sea:0x176282,rough:'#547838',fairway:'#90ac50',holes:[
  // 1. High tee to a shelf left of the inlet.
  headlandHole(4,370,33,9,[.013,.019],[[95,-19,19,21,4],[210,-42,23,12,3],[284,-27,18,7,-3]],
   [[-20,198],[-23,216],[-15,-9],[14,-2]],1),
  // 2. Climb right, then cross the ridge to a tucked green.
  headlandHole(4,355,6,26,[-.018,.012],[[88,15,16,11,-4],[175,40,22,19,-5],[240,34,19,23,2],[290,12,14,20,3]],
   [[18,184],[52,238],[11,-13],[-14,-4]]),
  // 3. Two bends around a low saddle.
  headlandHole(5,390,19,15,[.011,-.013],[[96,20,20,24,-3],[190,31,24,14,4],[275,-22,20,7,5],[325,-18,14,11,2]],
   [[8,182],[13,205],[-39,282],[-12,-14],[15,-1]]),
  // 4. Carry the corner or follow the rising right bank.
  headlandHole(5,395,9,29,[-.012,.021],[[85,8,16,7,-2],[170,29,20,12,4],[233,48,24,17,5],[312,32,18,26,-3]],
   [[22,217],[66,242],[51,305],[-14,-6],[9,-15]],-1),
  // 5. Short drop over a notch in the cliff.
  headlandHole(3,96,23,7,[.021,.008],[[45,-23,10,6,4]],
   [[-14,-5],[9,-13],[16,-2]],1),
  // 6. A blind crest gives way to a left-hand valley.
  headlandHole(4,380,12,22,[.008,.024],[[96,8,17,21,3],[188,-24,19,13,5],[258,-43,22,10,-4],[310,-23,17,16,-3]],
   [[2,174],[-5,195],[-61,250],[-12,-12],[15,-3]]),
  // 7. Sharp right with a downhill pitch back across the slope.
  headlandHole(4,280,20,6,[-.016,-.009],[[85,17,17,13,-4],[155,44,21,18,-3],[211,39,16,12,5]],
   [[25,161],[27,190],[51,218],[-15,-2],[12,-11]]),
  // 8. Elevated target beyond a low stretch of shore.
  headlandHole(3,137,6,18,[-.022,.016],[[52,13,13,5,-2],[86,19,11,10,4]],
   [[-10,-13],[15,-6],[-14,-1]],-1),
  // 9. The left landing area looks down on the green.
  headlandHole(4,285,9,11,[.015,.015],[[90,-12,18,16,4],[157,-36,21,23,-3],[218,-28,17,17,-5]],
   [[-14,148],[-17,166],[-43,221],[-13,-10],[15,-4]]),
  // 10. Raised green surrounded by five bunkers.
  headlandHole(3,127,14,21,[.012,.023],[[62,4,15,7,-5]],
   [[-15,-3],[-8,-15],[8,-15],[16,-2],[0,143]]),
  // 11. Two headlands separated by a high central spine.
  headlandHole(5,500,28,8,[-.014,.013],[[95,-24,18,17,3],[198,-49,25,10,4],[278,-14,24,17,-3],[362,9,20,21,-5],[420,-17,18,13,3]],
   [[-25,210],[-35,273],[25,355],[-32,411],[-12,-12],[15,-3]],1),
  // 12. Right off the tee, left across a creek bed, uphill finish.
  headlandHole(4,335,18,24,[.019,-.007],[[84,18,17,11,-4],[156,38,20,7,3],[218,17,18,13,5],[268,-15,16,18,-3]],
   [[18,160],[38,213],[-15,-4],[9,-15]]),
  // 13. A sweeping bay protects the direct line.
  headlandHole(4,280,11,7,[-.019,.018],[[80,-26,16,15,3],[150,-50,20,17,4],[210,-37,19,10,-5]],
   [[-29,140],[-56,202],[-16,215],[15,-5],[-10,-14]],1),
  // 14. A steep second climb above a right-sloping shelf.
  headlandHole(4,335,7,32,[.014,.022],[[95,-11,17,14,-3],[162,9,18,12,-5],[216,34,22,18,-4],[270,24,15,26,4]],
   [[9,207],[54,226],[39,266],[-14,-7],[14,-5]]),
  // 15. The biggest drop on the course, left along the cliff.
  headlandHole(5,360,43,6,[-.021,.009],[[80,-9,15,29,3],[157,-28,20,20,5],[218,-44,22,12,3],[280,-31,17,8,-3]],
   [[-16,196],[-24,217],[-50,274],[-15,-4],[12,-11]],1),
  // 16. A bowl below the tee and a perched green.
  headlandHole(3,144,25,16,[.018,.025],[[65,-23,13,7,5],[95,-16,10,9,3]],
   [[-15,-3],[0,-17],[15,-8],[-9,159]],1),
  // 17. Over the crest and down through a reverse bend.
  headlandHole(4,332,22,7,[-.013,-.012],[[90,23,16,27,3],[167,16,21,20,-4],[227,-29,20,12,-5],[274,-22,15,7,3]],
   [[-5,165],[2,211],[-46,242],[-12,-12],[14,-3]]),
  // 18. One last climb between staggered banks of sand.
  headlandHole(4,310,8,23,[.017,.018],[[80,9,16,6,-3],[147,28,21,11,4],[205,39,17,18,5],[246,23,15,16,2]],
   [[12,164],[53,183],[21,205],[52,220],[14,-8],[-13,321]])
 ]})
