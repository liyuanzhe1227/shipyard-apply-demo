const $=s=>document.querySelector(s)
const fields=[
 ['做过多久焊工？','还没做过','不到 1 年','1 至 3 年','3 年以上'],
 ['最熟悉哪种焊接方法？','气保焊','手工电弧焊','氩弧焊','其他 / 不确定'],
 ['主要焊什么材料？','碳钢','不锈钢','铝合金','其他 / 不确定'],
 ['最熟悉哪种焊位？','平焊','横焊','立焊','其他 / 不确定'],
 ['单程通勤能接受多久？','30 分钟内','1 小时内','1 小时以上','希望有住宿'],
 ['什么时候方便试焊？','最近 3 天','一周内','周末','时间待定']
]
const params=new URLSearchParams(location.hash.slice(1)),ticket=params.get('r')||'',valid=/^TX1-[0-3]{7}-[A-F0-9]{8}$/.test(ticket),site=valid?ticket[4]:['1','2','3'].includes(params.get('s'))?params.get('s'):'0'
const stations=['扫码体验站','港区东站','滨海社区站','南苑站']
$('#station').textContent='嘉兴 · '+stations[+site]
let step=0,answers=[],waiting=false,pending=''
function render(){
 $('#part').textContent=['焊接经历','试焊安排'][step]
 $('#count').textContent='第 '+(step+1)+' 步 / 共 2 步'
 $('progress').value=step+1
 $('#fields').innerHTML=fields.map(([question,...opts],i)=>Math.floor(i/3)===step?'<fieldset><legend>'+question+'</legend><div class=choices>'+opts.map((o,n)=>'<label><input type=radio name=q'+i+' value='+n+' '+(answers[i]===n?'checked':'')+'><span>'+o+'</span></label>').join('')+'</div></fieldset>':'').join('')
 $('#message').textContent=''
 $('#back').hidden=!step
 $('#next').textContent=step?'提交模拟报名':'下一步 →'
 $('#notice').textContent='仅测试 · 提交六项选择至演示库 · 无需个人信息'
 window.scrollTo(0,0)
}
$('#fields').onchange=e=>{answers[+e.target.name.slice(1)]=+e.target.value;$('#message').textContent=''}
$('#back').onclick=()=>{step=0;render()}
$('#next').onclick=async()=>{
 if(waiting)return
 for(let i=step*3;i<step*3+3;i++)if(answers[i]===undefined){
  $('#message').textContent='请先选择第 '+(i%3+1)+' 项'
  document.querySelectorAll('fieldset')[i%3].scrollIntoView({block:'center'});return
 }
 if(!step){step=1;render();return}
 waiting=true
 const code='TX1-'+site+answers.join('')+'-'+[...crypto.getRandomValues(new Uint8Array(4))].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()
 pending=code
 await sendCode()
}
async function sendCode(){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000)
 waiting=true
 $('#next').disabled=$('#back').disabled=$('#retry').disabled=$('#again').disabled=true
 $('#next').textContent='正在保存…'
 $('#fields').inert=true
 let saved=false
 try{
  let {service}=await (await fetch('endpoint.json',{cache:'no-store',signal:ctrl.signal})).json()
  if(!/^https:\/\/[a-z0-9-]+\.(trycloudflare\.com|up\.railway\.app)$/.test(service))throw Error()
  let r=await fetch(service+'/submit',{method:'POST',body:pending,signal:ctrl.signal,credentials:'omit',redirect:'error'})
  let data=await r.json()
  saved=r.ok&&data.saved===true&&data.code===pending
 }catch{}finally{
  clearTimeout(timer);$('#fields').inert=false
  $('#next').disabled=$('#back').disabled=$('#retry').disabled=$('#again').disabled=false
  showTicket(pending,false,saved)
 }
}
$('#retry').onclick=sendCode
function showTicket(code,readOnly,saved=false){
 $('#retry').hidden=readOnly||saved
 $('.tick').textContent=readOnly?'✓':saved?'✓':'!'

 $('#receipt').textContent=code
 $('#summary').innerHTML=fields.map((a,i)=>'<div class=row><small>'+['焊工经验','焊接方法','焊接材料','常用焊位','通勤时间','试焊时间'][i]+'</small><b>'+a[answers[i]+1]+'</b></div>').join('')
 $('#result').textContent=readOnly?'模拟报名详情':saved?'报名已保存':'尚未确认保存'
 $('#explain').textContent=readOnly?'分享内容仅供测试，不代表已入库。':saved?'已写入招聘演示库，可凭回执核对。':'请重试，或复制回执链接保存选择。重试不会重复建档。'
 $('#entry').hidden=true;$('#done').hidden=false;window.scrollTo(0,0);waiting=false
}
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(ticketUrl());$('#copy').textContent='已复制'}catch{$('#receipt').textContent=ticketUrl();let r=document.createRange();r.selectNodeContents($('#receipt'));let s=getSelection();s.removeAllRanges();s.addRange(r);$('#copy').textContent='请长按复制回执'}}
$('#again').onclick=()=>{location.replace(location.pathname+'#s='+site);answers=[];step=0;$('#entry').hidden=false;$('#done').hidden=true;$('#copy').textContent='复制回执链接';render()}
function ticketUrl(){return location.origin+location.pathname+'#r='+$('#receipt').textContent.split('#r=').pop()}
if(valid){
 answers=ticket.slice(5,11).split('').map(Number)
 showTicket(ticket,true)
}else render()
