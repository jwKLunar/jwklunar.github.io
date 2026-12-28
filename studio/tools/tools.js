'use strict'
const el=id=>document.getElementById(id)
const node=(name,text,cl)=>{
 const item=document.createElement(name)
 if(text!==undefined)item.textContent=text
 if(cl)item.className=cl
 return item
}
const money=cents=>'S$'+(cents/100).toFixed(2)
const hour=x=>String(Math.floor(x)).padStart(2,'0')+(x%1?':30':':00')
const examples={
 print:{
  title:'Is this ready to quote?',tag:'Print enquiry checker',price:150,
  scenario:'Try completing a flyer brief. Choose a finish, then change the run size or the artwork status to see what the estimator still needs.',
  hint:'Sample rules for an A5 flyer. Offset starts at 500 copies. Customers can ask for design help instead of providing a PDF.',
  fields:[
   ['copies','Copies',500,1,100000],['method','Print method',['Offset','Digital']],['stock','Paper',['150 gsm silk','120 gsm matte','Unspecified']],
   ['sides','Printed sides',['Two sides','One side','Unspecified']],['finish','Finish',['Unspecified','No finish','Matte laminate','Gloss laminate']],['file','Artwork',['PDF supplied','Design help','Unspecified']]
  ],
  run(v){
   const todo=['stock','sides','finish','file'].filter(k=>v[k]==='Unspecified').map(k=>({stock:'paper',sides:'sides',file:'artwork',finish:'finish'})[k])
   if(v.method==='Offset'&&v.copies<500)todo.push('digital or a longer run')
   return [todo.length?'Check '+todo.length+' '+(todo.length===1?'detail':'details'):'Ready for review',
    [['A5 flyers',v.copies+' · '+v.method],['Stock',v.stock],['Production',v.sides+' · '+v.finish],['Artwork',v.file]],
    todo.length?'Confirm '+todo.join(', ')+' before pricing.':'The estimator can now review the job and confirm a price and date.',!!todo.length]
  }
 },
 workshop:{
  title:'How many sessions fit?',tag:'Workshop planner',price:180,
  scenario:'Plan a group workshop around the room limit. Change the guest count or seats to split a large booking into balanced groups.',
  hint:'Each session uses a two-hour block including reset time. The sample day ends at 18:00. Every session needs staff approval.',
  fields:[['guests','Guests',18,1,500],['seats','Seats per session',10,1,200],['minimum','Smallest group',4,1,200],['first','First hour (24h)',14,8,16]],
  run(v){
   const count=Math.ceil(v.guests/v.seats),min=Math.floor(v.guests/count),extra=v.guests%count
   const groups=count<=6?Array.from({length:count},(_,i)=>min+Number(i<extra)).join(' + '):[extra?extra+' × '+(min+1):'',(count-extra)+' × '+min].filter(Boolean).join(', ')
   const slots=Math.floor((18-v.first)/2),used=Math.min(count,slots)
   const times=Array.from({length:used},(_,i)=>hour(v.first+2*i)).join(' · ')
   let note=[]
   if(min<v.minimum)note.push('A group falls below the minimum. Ask about another format.')
   if(count>slots)note.push('Move '+(count-slots)+' session(s) to another date or start earlier.')
   return [count+' session'+(count>1?'s':''),[['Group sizes',groups],['Day one starts',times],['Final slot ends',hour(v.first+2*used)]],note.join(' ')||'The proposed groups fit the room and the sample day. Confirm the venue and facilitators.',!!note.length]
  }
 },
 catering:{
  title:'What goes in the van?',tag:'Catering pack list',price:150,
  scenario:'Adjust three meal counts and check them against the headcount. Watch what happens when a menu drops below the sample minimum.',
  hint:'Example only. Mixed cartons hold 12 boxes each. The illustration uses S$9.50 a box and S$25 per delivery. Set a menu to zero to leave it out.',
  fields:[['main','Regular boxes',16,0,999],['veg','Vegetarian',10,0,999],['plant','Plant-based',4,0,999],['head','Expected guests',30,1,2997],['min','Minimum per menu',3,1,999],['carton','Boxes per carton',12,1,99]],
  run(v){
   const qty=v.main+v.veg+v.plant,boxes=Math.ceil(qty/v.carton)
   let flags=[]
   for(const [key,label] of [['main','Regular'],['veg','Vegetarian'],['plant','Plant-based']])if(v[key]&&v[key]<v.min)flags.push(label+' needs '+(v.min-v[key])+' more to meet the minimum.')
   if(qty!==v.head)flags.push(Math.abs(qty-v.head)+(qty<v.head?' short of':' over')+' the headcount.')
   return [qty+' meals',[['Packing',boxes+' carton'+(boxes===1?'':'s')],['Last carton',qty?((qty-1)%v.carton+1)+' of '+v.carton:'None'],['Sample total',qty?money(qty*950+2500):money(0)]],flags.join(' ')||'Meal counts match the headcount and the menu minimums. Confirm the packing list with staff.',!!flags.length]
  }
 },
 rental:{
  title:'Can this booking fit?',tag:'Rental availability',price:200,
  scenario:'Check one day of equipment hires against stock. Move pickup to 15:00 to see how a return frees up units. Add setup time to hold them earlier.',
  hint:'Confirmed holds use 10 units from 09:00 to 13:00 and 15 from 11:00 to 15:00. The sample assumes an immediate handover after release. Times are local.',
  fields:[['units','Units requested',20,1,1000],['stock','Units in stock',40,25,1000],['start','Pickup hour (24h)',11,1,23],['end','Release hour (24h)',16,1,24],['prep','Setup before pickup',['None','30 min','60 min']]],
  run(v){
   if(v.end<=v.start)return ['Check the times',[],'Choose a release hour later than pickup.',true]
   const first=v.start-({None:0,'30 min':0.5,'60 min':1})[v.prep]
   const holds=[[9,13,10],[11,15,15]]
   const peak=Math.max(...[first,9,11].filter(t=>t>=first&&t<v.end).map(t=>holds.reduce((n,[a,b,q])=>n+(a<=t&&t<b?q:0),0)))
   const free=v.stock-peak,short=v.units-free
   return [short>0?'Short by '+short:free+' available',[['Hold window',hour(first)+' – '+hour(v.end)],['Peak already held',peak],['Minimum free stock',free],['Requested',v.units]],short>0?'Reduce the quantity or move the equipment window.':'Stock fits. Confirm transport and crew separately.',short>0]
  }
 },
 apparel:{
  title:'Ready for the heat press?',tag:'Team shirt proof',price:150,
  scenario:'Three sample shirts, two matching numbers. Change the second number to 8, then try a size change. The size tally updates without adding a shirt.',
  hint:'One fictional team, one design, one shirt per row. Numbers must be unique. The production team still checks the final artwork and spelling.',
  fields:['ALEX','JO','KAI'].flatMap((name,i)=>[['size'+(i+1),name+' · size',[['M','S','L','XL','4XL'],['L','S','M','XL','4XL'],['S','M','L','XL','4XL']][i]],['number'+(i+1),name+' · number',[7,7,9][i],0,99]]),
  run(v){
   const numbers=[v.number1,v.number2,v.number3],sizes=[v.size1,v.size2,v.size3]
   const dup=numbers.find((n,i)=>numbers.indexOf(n)!==i)
   const totals=['S','M','L','XL','4XL'].filter(s=>sizes.includes(s)).map(s=>s+' × '+sizes.filter(z=>z===s).length).join(' · ')
   return [dup===undefined?'Ready for review':'Duplicate #'+dup,[...['ALEX','JO','KAI'].map((name,i)=>[name,sizes[i]+' · #'+numbers[i]]),['3 shirts',totals]],dup===undefined?'Numbers are unique. Ask the organiser to approve the final proof.':'Check the repeated number with the organiser before printing.',dup!==undefined]
  }
 }
}
function show([headline,rows,note,warn]){
 const box=el('result')
 box.replaceChildren(node('span',warn?'Needs attention':'For staff review',warn?'ref review':'ref'),node('h3',headline))
 for(const [k,v] of rows){
  const row=node('div',undefined,'line')
  row.append(node('span',k),node('strong',String(v)))
  box.append(row)
 }
 box.append(node('p',note))
}
function render(){
 const keys=Object.keys(examples),raw=location.hash.slice(1)
 const id=keys.includes(raw)?raw:'print',spec=examples[id]
 for(const a of document.querySelectorAll('nav a')){
  if(a.hash==='#'+id)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
 document.title=spec.tag+' · Ken Lee Studio'
 el('title').textContent=spec.title
 el('tag').textContent=spec.tag
 el('price').textContent='· S$'+spec.price
 el('counter').textContent='0'+(keys.indexOf(id)+1)+' / 05'
 el('mail').href='mailto:jwleeken@gmail.com?subject='+encodeURIComponent(spec.tag+' pilot')
 for(const k of ['hint','scenario'])el(k).textContent=spec[k]
 const fields=el('fields')
 fields.replaceChildren()
 function update(){
  const v={},problems=[]
  for(const [k,name,values,min,max] of spec.fields){
   const ctrl=el(k)
   if(Array.isArray(values)){v[k]=ctrl.value;continue}
   v[k]=ctrl.valueAsNumber
   const bad=!Number.isInteger(v[k])||v[k]<min||v[k]>max
   ctrl.setAttribute('aria-invalid',String(bad))
   if(bad)problems.push(name+' needs a whole number from '+min+' to '+max+'.')
  }
  show(problems.length?['Check the inputs',[],problems.join(' '),true]:spec.run(v))
 }
 for(const [k,name,values,min,max] of spec.fields){
  const label=node('label',name),choice=Array.isArray(values),ctrl=node(choice?'select':'input')
  label.htmlFor=ctrl.id=k
  if(choice)for(const text of values)ctrl.add(new Option(text,text))
  else Object.assign(ctrl,{type:'number',min,max,step:1,required:true,inputMode:'numeric',value:values})
  ctrl.addEventListener('input',update)
  label.append(ctrl)
  fields.append(label)
 }
 update()
}
el('reset').addEventListener('click',render)
window.addEventListener('hashchange',render)
render()
