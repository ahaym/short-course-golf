// Illustrative terrain. Pars and shortest tee yardages from
// https://thegrint.com/golf-courses/rest-of-world/japan/kawana-hotel-golf-course/fuji
// Fairway stations are [forward, center, half-width]. Negative bunker
// distances count back from the pin. Coast is -1 left, 1 right.
function headlandHole(par,yards,tee,green,slope,stations,sand,coast=0){
 const approach=[[yards-30,0,13],[yards-5,0,18],[yards+15,0,12]]
 const path=[[22,0,7],...stations,...approach]
 const edge=side=>path.map(([s,x,w])=>[x+side*w,s])
 const fairways=[[...edge(-1),...edge(1).reverse()]]
 const bunkers=sand.map(([x,s])=>{
  const center=s<0?yards+s:s
  return [[-4,-3],[0,-6],[4,-4],[3,1],[4,5],[-1,6],[-5,2]].map(([u,v])=>[x+u,center+v])
 })
 const water=coast?[[[180,-120],[48,-90],[34,0],[42,yards*.28],[26,yards*.6],
  [36,yards-45],[24,yards],[39,yards+85],[180,yards+85]].map(([x,s])=>[coast*x,s])]:[]
 const groves=[]
 for(const side of [-1,1]){
  if(side===coast)continue
  for(const [s,x,w] of path)groves.push([x+side*(w+19),s,6])
  groves.push([side*20,yards+35,8])
 }
 const tilt=Math.sign(slope[0])
 const greens=[[[-11,-1],[-7,-9],[2,-10],[10,-6],[11,3],[5,10],[-5,11],[-10,7]]
  .map(([x,s])=>[tilt*x,yards+s])]
 return {par,yards,tee,green,slope,carry:par===3?yards+green-tee-2:210,
  fairways,greens,bunkers,water,groves}
}

courses.push({id:'headland',legacyId:'kawana',club:'Headland Bay',name:'Cliff Course · Red tees',
 teeColor:0xcf2928,sea:0x176282,rough:'#547838',fairway:'#90ac50',holes:[
  headlandHole(4,370,15,5,[.013,.019],[[95,-6,19],[210,-12,23],[284,5,18]],
   [[11,198],[14,216],[-15,-9],[14,-2]],1),
  headlandHole(4,355,5,11,[-.018,.012],[[88,6,16],[175,14,22],[240,8,19],[290,-5,14]],
   [[-9,184],[27,238],[11,-13],[-14,-4]]),
  headlandHole(5,390,10,6,[.011,-.013],[[96,2,20],[190,-10,24],[275,-18,20],[325,-5,14]],
   [[13,182],[7,205],[-33,282],[-12,-14],[15,-1]]),
  headlandHole(5,395,6,10,[-.012,.021],[[85,-8,16],[170,-4,20],[233,12,24],[312,9,18]],
   [[-13,217],[27,242],[22,305],[-14,-6],[9,-15]],-1),
  headlandHole(3,96,9,5,[.021,.008],[[45,-6,10]],
   [[-14,-5],[9,-13],[16,-2]],1),
  headlandHole(4,380,6,13,[.008,.024],[[96,4,17],[188,-6,19],[258,-15,22],[310,0,17]],
   [[11,174],[9,195],[-29,250],[-12,-12],[15,-3]]),
  headlandHole(4,280,11,6,[-.016,-.009],[[85,-4,17],[155,9,21],[217,14,16]],
   [[-8,161],[-5,190],[26,218],[-15,-2],[12,-11]]),
  headlandHole(3,137,5,8,[-.022,.016],[[60,7,13],[90,5,12]],
   [[-10,-13],[15,-6],[-14,-1]],-1),
  headlandHole(4,285,6,9,[.015,.015],[[90,4,18],[157,-13,21],[218,-9,17]],
   [[8,148],[12,166],[-25,221],[-13,-10],[15,-4]]),
  // Raised green surrounded by five bunkers.
  headlandHole(3,127,5,9,[.012,.023],[[62,0,15]],
   [[-15,-3],[-8,-15],[8,-15],[16,-2],[0,143]]),
  headlandHole(5,500,12,6,[-.014,.013],[[95,-7,18],[198,-8,27],[278,4,24],[362,6,20],[420,-6,18]],
   [[17,210],[-19,273],[21,355],[-20,411],[-12,-12],[15,-3]],1),
  headlandHole(4,335,7,11,[.019,-.007],[[84,8,17],[156,16,20],[218,6,18],[268,-6,16]],
   [[-5,160],[24,213],[-15,-4],[9,-15]]),
  headlandHole(4,280,8,5,[-.019,.018],[[80,-6,16],[150,-15,20],[210,-4,19]],
   [[6,140],[-24,202],[12,215],[15,-5],[-10,-14]],1),
  headlandHole(4,335,5,10,[.014,.022],[[95,-2,17],[162,-5,18],[216,11,22],[270,10,15]],
   [[-12,207],[30,226],[22,266],[-14,-7],[14,-5]]),
  // Downhill along the cliff, with room left of the driving bunker.
  headlandHole(5,360,22,6,[-.021,.009],[[80,-2,15],[157,-8,20],[218,-12,22],[280,-6,17]],
   [[10,196],[6,217],[-22,274],[-15,-4],[12,-11]],1),
  headlandHole(3,144,6,11,[.018,.025],[[65,-5,13],[95,-2,10]],
   [[-15,-3],[0,-17],[15,-8],[-9,159]],1),
  headlandHole(4,332,12,7,[-.013,-.012],[[90,5,16],[167,10,21],[227,-7,20],[274,-9,15]],
   [[-10,165],[15,211],[-24,242],[-12,-12],[14,-3]]),
  headlandHole(4,310,6,10,[.017,.018],[[80,-5,16],[147,2,21],[205,4,17],[246,-2,15]],
   [[-17,164],[21,183],[-14,205],[18,220],[14,-8],[-13,321]])
 ]})
