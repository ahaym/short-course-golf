// Display the values used for flight. The side panel also retains raw readings.
function showShotMetrics(shot,practice){
 const panel=document.getElementById('shotMetrics')
 const fixed=value=>value.toFixed(1)
 const lateral=shot.end.x/M
 const stats=shot.putt?[
  ['Distance',fixed(shot.total*3),'ft'],['Ball speed',fixed(shot.speed),'mph']
 ]:[
  ['Carry',fixed(shot.carry),'yd'],['Total',fixed(shot.total),'yd'],
  [shot.rawSpeed===undefined?'Ball speed':'Adj. speed',fixed(shot.speed),'mph'],
  ['Launch',fixed(shot.launch),'°'],['Spin',Math.round(shot.spin),'rpm'],
  practice?['Offline',fixed(Math.abs(lateral)),Math.abs(lateral)<.05?'yd':lateral<0?'yd L':'yd R']:['Apex',fixed(shot.apex),'yd']
 ]
 const boxes=d3.select(panel).selectAll('div').data(stats).join('div')
 boxes.text('')
 boxes.append('span').text(d=>d[0])
 boxes.append('strong').text(d=>d[1])
 boxes.append('em').text(d=>d[2])
 panel.hidden=false
}

function rangeSession(yards){
 const get=id=>document.getElementById(id)
 get('roundBar').hidden=true
 get('autoFinish').closest('label').hidden=true
 get('controls').querySelector('.tabs button:last-child').remove()
 get('reset').textContent='Clear'
 get('rangeSummary').hidden=false
 let count=0,carry=0,offline=0
 function render(){
  get('score').textContent='PRACTICE  ·  '+count+(count===1?' SHOT':' SHOTS')
  get('distance').textContent=yards+' yd target'
  get('rangeSummary').textContent=count?
   'Avg carry '+(carry/count).toFixed(1)+' yd · Avg offline '+(offline/count).toFixed(1)+' yd':
   'Every shot starts from the same tee.'
 }
 return {
  reset(){count=carry=offline=0;render()},
  record(shot){
   if(!shot.penalty){
    count++
    carry+=shot.carry
    offline+=Math.abs(shot.end.x/M)
    render()
   }
  }
 }
}
