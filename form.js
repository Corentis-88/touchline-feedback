'use strict'
const $=id=>document.getElementById(id),form=$('survey')
const build=new URLSearchParams(location.search).get('build')==='146'?'R146':'R145'
$('edition').textContent=build
const via=location.hash==='#full-time'?'End of ten games':'Open survey link'
const story=['Getting started','On the pitch','Life at the club','Your words · optional']
const tabs=story.map((title,i)=>{
 const section=document.createElement('section')
 section.setAttribute('aria-label',title)
 $('pages').append(section)
 return section
})
survey.forEach(([q,choices],i)=>{
 const box=document.createElement('fieldset')
 const n=String(i+1).padStart(2,'0'),title=document.createElement('legend')
 const num=document.createElement('b');num.textContent=n;title.append(num,q);box.append(title)
 const key='q'+n
 if(Array.isArray(choices)){
  const row=document.createElement('div');row.className='answers';box.append(row)
  for(const choice of choices){
   const l=document.createElement('label'),r=document.createElement('input')
   r.required=true;r.type='radio';r.name=key;r.value=choice;l.append(r,choice);row.append(l)
  }
 }else{
  const t=document.createElement('textarea')
  t.name=key;t.placeholder=choices;t.setAttribute('aria-label',q);t.maxLength=1200;box.append(t)
 }
 tabs[Math.floor(i/5)].append(box)
})
const route=via==='Open survey link'?'Player feedback':'Full time · Player feedback'
$('route').textContent=route
let page=0,waiting=false,sent=false
function show(n,scroll=true){
 page=n
 tabs.forEach((tab,i)=>{tab.hidden=n!==i;tab.querySelectorAll('textarea,input').forEach(el=>el.disabled=n!==i)})
 $('back').hidden=!n;$('next').hidden=n===3;$('finish').hidden=n!==3
 $('stage').textContent=(n+1)+' / 4   ·   '+story[n]
 document.querySelector('progress').value=n+1
 if(scroll){form.scrollIntoView({block:'start'});$('stage').tabIndex=-1;$('stage').focus({preventScroll:true})}
}
function valid(n){
 const missing=[...tabs[n].querySelectorAll('fieldset')].find(el=>el.querySelector('input')&&!el.querySelector(':checked'))
 if(!missing)return true
 if(n!==page)show(n)
 missing.scrollIntoView({block:'center'});missing.querySelector('input').reportValidity()
 return false
}
$('next').onclick=()=>{if(valid(page))show(page+1)}
$('back').onclick=()=>show(page-1)
const receipt=crypto.randomUUID().split('-')[0].toUpperCase()
function answers(){
 const data={Build:'Touchline '+build,Route:via,Reference:receipt}
 document.querySelectorAll('fieldset').forEach((b,i)=>{
  const q=String(i+1).padStart(2,'0')+' '+survey[i][0]
  data[q]=b.querySelector('input:checked,textarea')?.value.trim()||'—'
 })
 return data
}
$('copy').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([Object.entries(answers()).map(([k,v])=>k+'\n'+v).join('\n\n')],{type:'text/plain;charset=utf-8'}))
 a.download='Touchline-feedback-'+receipt+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
form.onsubmit=async e=>{
 e.preventDefault()
 if(page!==3||waiting||sent)return
 for(let i=0;i<3;i++)if(!valid(i))return
 const body=answers()
 const post={message:Object.entries(body).map(([key,value])=>key+'  —  '+value).join('\n\n')}
 post._subject='Touchline '+build+' | '+via+' | '+body['01 '+survey[0][0]].replace('–','-').replace('’',"'")+' | '+receipt
 waiting=true
 $('back').disabled=$('finish').disabled=true
 form.querySelectorAll('textarea').forEach(t=>t.readOnly=true)
 $('status').textContent='Sending… You can switch back to Touchline.';$('help').hidden=false
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),155000)
 const slow=setTimeout(()=>{$('copy').hidden=false;$('status').textContent='You can return to the game now. Keep this tab open for confirmation or save a copy below.'},3500)
 try{
  const r=await fetch('https://formsubmit.co/ajax/85e3af472c8a22e7dd43630f18a57e23',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams(post),signal:controller.signal,credentials:'omit',keepalive:true})
  if(!r.ok)throw Error()
  const info=await r.json()
  if(String(info.success)!=='true'||/activat|confirm your email/i.test(info.message||''))throw Error()
  sent=true;$('review').hidden=true;$('sent').hidden=false
  $('sent').querySelector('h1').focus();window.scrollTo(0,0)
 }catch{
   $('status').textContent='No confirmation came back. Check your connection and try again, or save your answers. Reference '+receipt+'.'
   $('help').hidden=true;$('copy').hidden=false;$('back').disabled=$('finish').disabled=false
   form.querySelectorAll('textarea').forEach(t=>t.readOnly=false)
 }finally{clearTimeout(timer);clearTimeout(slow);waiting=false}
}
show(0,false);form.hidden=false
