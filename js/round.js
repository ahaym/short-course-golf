// Called once per played shot, after penalties and before simulated putting.
function recordRegulation(stats,par,strokes,lie,reachedGreen){
 if(par>=4&&stats.fir===undefined)stats.fir=strokes===1&&lie==='Fairway'
 if(stats.gir===undefined&&(reachedGreen||strokes>=par-2)){
  stats.gir=reachedGreen&&strokes<=par-2
 }
}

// A tab owns one round per course. Only completed holes survive navigation.
function createRound(course,number,startTurn,selectHole){
 const get=id=>document.getElementById(id),dialog=get('roundDialog')
 const key='golf.round.'+(course.roundId??course.id)
 let players
 try{players=JSON.parse(sessionStorage.getItem(key))}catch{}
 if(!players)players=[{name:'Player 1',scores:{}}]
 function save(){
  try{sessionStorage.setItem(key,JSON.stringify(players))}
  catch{get('total').textContent='Storage unavailable. Scores will be lost on navigation.';return false}
  return true
 }
 const unfinished=n=>players.findIndex(p=>p.scores[n]==null)
 let turn=Math.max(0,unfinished(number))
 // Keep shot histories (including replay frames) out of the saved scorecard.
 const balls=new Map()
 function farthest(){
  let index=-1,distance=-1
  for(const [i,p] of players.entries()){
   const ball=balls.get(i)
   if(!ball&&p.scores[number]!=null)continue
   // Unplayed tees take priority even after a penalty or backwards shot.
   const remaining=ball?.distance??Infinity
   if(remaining>distance){
    index=i
    distance=remaining
   }
  }
  return index
 }
 const totals=p=>{
  const holes=Object.keys(p.scores)
  const sum=holes.reduce((sum,n)=>sum+p.scores[n],0)
  const par=holes.reduce((sum,n)=>sum+(course.holes[n-1].par??3),0)
  const diff=Math.round((sum-par)*100)/100
  return {count:holes.length,sum:sum.toFixed(2),relative:diff===0?'E':(diff>0?'+':'')+diff.toFixed(2)}
 }
 function render(){
  const p=players[turn],t=totals(p)
  get('player').textContent=p.name
  get('total').textContent=t.sum+' strokes · '+t.relative+' · '+t.count+'/'+course.holes.length+' holes'
 }
 let interval,deadline,remaining,paused,nextHole,nextPlayer
 function stop(){
  clearInterval(interval)
  get('advance').hidden=get('roundEnd').hidden=true
 }
 function tick(){
  if(!paused)remaining=Math.max(0,deadline-performance.now())
  let label='Next hole · '+nextHole
  if(nextHole===number){
   const dist=balls.get(nextPlayer)?.distance
   const lie=dist==null?'Tee':dist<15?(dist*3).toFixed(1)+' ft':dist.toFixed(1)+' yd'
   label=players[nextPlayer].name+' · '+lie
  }
  get('next').textContent=label+' · '+Math.ceil(remaining/1000)+'s'
  get('pause').textContent=paused?'Resume':'Pause'
  if(!paused&&remaining===0)advance()
 }
 function pause(value){
  if(get('advance').hidden||paused===value)return
  paused=value
  if(paused){
   clearInterval(interval)
   remaining=Math.max(0,deadline-performance.now())
  }else{
   deadline=performance.now()+remaining
   interval=setInterval(tick,200)
  }
  tick()
 }
 function advance(){
  stop()
  if(nextHole!==number)return selectHole(course.id,nextHole)
  turn=nextPlayer
  startTurn(balls.get(turn))
 }
 function afterShot(ball,total,regulation){
  stop()
  let saved=true
  if(ball){
   balls.set(turn,ball)
  }else{
   balls.delete(turn)
   const player=players[turn]
   player.scores[number]=Number(total.toFixed(2))
   // An off-green auto-finish may end the hole before the GIR deadline.
   player.stats??={}
   player.stats[number]={gir:false,...regulation}
   render()
   saved=save()
  }
  nextHole=number
  nextPlayer=farthest()
  if(nextPlayer===turn)return
  if(nextPlayer<0){
   // Wrap to missed holes when a round started partway through the course.
   for(let offset=1;offset<course.holes.length;offset++){
    nextHole=(number-1+offset)%course.holes.length+1
    nextPlayer=unfinished(nextHole)
    if(nextPlayer>=0)break
   }
  }
  if(nextPlayer<0){
   get('roundEnd').hidden=false
   return
  }
  get('advance').hidden=false
  remaining=nextHole===number?5000:15000
  deadline=performance.now()+remaining
  paused=!saved
  if(saved)interval=setInterval(tick,200)
  tick()
 }
 get('next').onclick=advance
 get('pause').onclick=()=>pause(!paused)
 function show(setup){
  pause(true)
  get('roundTitle').textContent=setup?'Players':'Scorecard'
  get('scores').hidden=setup
  get('roster').hidden=!setup
  if(!dialog.open)dialog.showModal()
 }
 get('closeRound').onclick=()=>dialog.close()
 get('card').onclick=()=>{
  const table=get('scorecard')
  table.replaceChildren()
  function cell(row,text,header=false,span=1){
   const td=document.createElement(header?'th':'td')
   td.textContent=text
   td.colSpan=span
   row.append(td)
   return td
  }
  const headings=table.insertRow(),columns=table.insertRow()
  for(const label of ['Hole','Par'])cell(headings,label,true).rowSpan=2
  for(const p of players){
   cell(headings,p.name,true,3).className='group'
   for(const label of ['Score','GIR','FIR'])cell(columns,label,true)
  }
  function mark(row,hit){
   const td=cell(row,hit==null?'—':hit?'✓':'×')
   td.className=hit==null?'blank':hit?'hit':'miss'
   td.title=hit==null?'Not recorded or not applicable':hit?'Hit':'Miss'
  }
  course.holes.forEach((h,i)=>{
   const n=i+1,tr=table.insertRow()
   if(n===number)tr.className='current'
   cell(tr,n)
   cell(tr,h.par??3)
   for(const p of players){
    cell(tr,p.scores[n]?.toFixed(2)??'—').className='group'
    const stats=p.stats?.[n]
    mark(tr,stats?.gir)
    mark(tr,stats?.fir)
   }
  })
  function rate(p,key){
   const results=Object.values(p.stats??{}).filter(s=>s[key]!=null)
   const hits=results.filter(s=>s[key]).length
   return results.length?hits+'/'+results.length+' · '+Math.round(100*hits/results.length)+'%':'—'
  }
  function summary(label,values){
   const tr=table.insertRow()
   cell(tr,label,true,2)
   for(const value of values)cell(tr,value,true,3).className='group'
  }
  const scores=players.map(totals)
  summary('Total',scores.map(t=>t.sum))
  summary('To par',scores.map(t=>t.relative))
  summary('GIR',players.map(p=>rate(p,'gir')))
  summary('FIR',players.map(p=>rate(p,'fir')))
  show(false)
 }
 const names=get('names'),start=get('startHole')
 course.holes.forEach((_,i)=>start.add(new Option('Hole '+(i+1),i+1)))
 function addName(name){
  const row=document.createElement('div'),input=document.createElement('input'),remove=document.createElement('button')
  row.className='row'
  input.value=name
  input.maxLength=20
  input.required=true
  input.pattern='.*\\S.*'
  input.setAttribute('aria-label','Player name')
  remove.type='button'
  remove.textContent='Remove'
  remove.onclick=()=>{row.remove();get('addPlayer').disabled=false}
  row.append(input)
  if(names.childElementCount)row.append(remove)
  names.append(row)
  get('addPlayer').disabled=names.childElementCount>=4
 }
 get('addPlayer').onclick=()=>addName('Player '+(names.childElementCount+1))
 get('players').onclick=get('newRound').onclick=e=>{
  names.replaceChildren()
  players.forEach(p=>addName(p.name))
  start.value=e.currentTarget.id==='newRound'?1:number
  show(true)
 }
 get('roster').onsubmit=e=>{
  e.preventDefault()
  players=Array.from(names.querySelectorAll('input'),input=>({name:input.value.trim(),scores:{}}))
  turn=0
  stop()
  dialog.close()
  balls.clear()
  startTurn()
  if(save()&&Number(start.value)!==number)selectHole(course.id,Number(start.value))
 }
 return {
  afterShot,
  dispose:stop,
  reset(){stop();balls.delete(turn);render()},
  pause:()=>pause(true),
  get waiting(){return !get('advance').hidden},
  get open(){return dialog.open}
 }
}
