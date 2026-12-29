// Source: https://chiprichtergolf.com/wp-content/uploads/2021/08/Putting-Practice-Drills.pdf#page=6
// Feet, one-putt %, three-putt %. Add a limiting tap-in at zero for an unholed ball.
const tourRows=[[0,100,0],[2,99,0],[3,96,.1],[4,88,.3],[5,77,.4],[6,66,.4],[7,58,.5],[8,50,.6],[9,45,.7],[10,40,.7],[15,23,1.3],[20,15,2.2],[30,7,5],[40,4,10],[50,3,17],[60,2,23],[90,1,41]]
const rate=col=>d3.scaleLinear().domain(tourRows.map(r=>r[0])).range(tourRows.map(r=>r[col]/100)).clamp(true)
const oneRate=rate(1),threeRate=rate(2)
function tourPutts(feet){
 const one=oneRate(feet),three=threeRate(feet),two=Math.max(0,1-one-three)
 return {feet,odds:[one,two,three],expected:one+2*two+3*three}
}

// Estimated chance of getting up and down at 0 and 20 yards.
// A save takes two strokes and a miss takes three.
const saveRates={Fairway:[.95,.65],Rough:[.85,.50],Sand:[.70,.40]}
function expectedFinish(lie,dist,autoFinish){
 // The original course includes neighboring greens in the scenery.
 if(lie==='Green')return dist<(autoFinish?20:16)?tourPutts(dist*3):null
 if(!autoFinish||dist>=20||!saveRates[lie])return null
 const [near,far]=saveRates[lie],save=near+(far-near)*dist/20
 return {lie,dist,odds:[save,1-save],expected:3-save}
}
