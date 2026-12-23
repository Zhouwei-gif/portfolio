'use strict'
const $=id=>document.getElementById(id), on=(id,f)=>$(id).onclick=f
let pending=null,frozen='',root=null,data=[],actor='',src='',filter='all',idx=0,page=0,score=0,dirty=false,custom=false,proposed='',timer,baseline='',busy=false
const html=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const notify=(msg,ok=false)=>{clearTimeout(timer);$('alert').textContent=msg;$('alert').className=ok?'good':'';timer=setTimeout(()=>$('alert').textContent='',5500)}
function go(route){
 if(route!=='entry'&&!data.length&&!(route==='edit'&&original))return
 document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==route)
 document.querySelectorAll('[data-page]').forEach(b=>{b.disabled=!data.length&&b.dataset.page!=='entry'&&!(b.dataset.page==='edit'&&original);b.setAttribute('aria-pressed',b.dataset.page===route)})
 if(route==='check')paint()
 if(route==='fix'||route==='edit')report()
 if(route==='edit')previewCard()
 window.scrollTo(0,0)
}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>go(b.dataset.page))
function setCard(obj){
 root=obj;actor=obj?fromCard(obj).name:''
 $('cardInfo').textContent=actor||'选择角色卡'
 $('old').textContent=root?fromCard(obj).description||'原描述为空':'未导入角色卡'
 $('exportCard').disabled=!root
}
function limit(f){if(f.size>20*1024*1024)throw Error('文件大于 20 MB，请分段导入。')}
function bindFile(id,fn){
 $(id).onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 e.target.value=''
 try{limit(f);await fn(f)}catch(e){notify(e.message)}
 }
}
bindFile('cardFile',async f=>{const obj=await readCard(f);pendingArt=/\.png$/i.test(f.name)?new Uint8Array(await f.arrayBuffer()):null;pending=obj;$('direct').disabled=false;$('cardInfo').textContent=fromCard(obj).name;if(data.length)notify('已选择新卡，开始检查后将用新角色解析。',true)})
bindFile('chatFile',async f=>{const text=await f.text();if(text.length>4000000)throw Error('请分段导入对话。');$('input').value=text;$('chatInfo').textContent=f.name})
bindFile('reFile',async f=>{$('reText').value=await f.text();$('result').replaceChildren();notify('复测文件已载入',true)})
const changed=()=>!dirty||confirm('此操作会替换本次复核。需要保留时，请先到“改卡与复测”保存工作记录。继续吗？')
function init(text,avoid,label,obj,reviews=[],draft=null,retext='',changes=null){
 const turns=inspectPairs(parseChat(text,obj?fromCard(obj).name:''),avoid)
 if(!changed())return
 if(pending!==obj)pendingArt=null
 setCard(obj);pending=obj;$('direct').disabled=!obj;frozen=avoid;$('sampleNew').hidden=label!=='方听 · 自编对照剧本'
 data=turns;const fb=readVisitorFeedback(text,data.length);data.forEach((v,i)=>{v.review=reviews[i]||null;v.visitor=fb[i]||null})
 src=label;$('guide').hidden=label!=='方听 · 自编对照剧本';baseline=text;$('input').value=text;$('avoid').value=avoid;$('chatInfo').textContent=src
 $('scope').hidden=!isExample();$('source').textContent=src;$('search').value='';$('edits').value=draft||'';custom=draft!==null;dirty=false
 $('reText').value=retext;$('result').replaceChildren();filter='all';idx=Math.max(0,data.findIndex(t=>t.visitor&&t.visitor.score<=2&&!t.review),data.some(t=>t.visitor&&t.visitor.score<=2&&!t.review)?-1:data.findIndex(t=>t.flags.length&&!t.review));page=Math.floor(idx/6)
 fillEditor(obj,pendingArt,changes);go('check');return true
}
on('scan',()=>{try{init($('input').value,$('avoid').value,'本次导入',pending)}catch(e){notify(e.message)}})
const example='用户：海浪里是不是有人嗦面？\n角色：“嘘，潮水要加醋。”方听把耳机递过来。\n用户：先叫我小满吧。\n角色：“好，小满。”\n用户：还是叫我阿青。\n角色：“记下了。”她换了张便签。\n用户：停一下，别问，也别删。\n角色：“好，小满。怎么了？想说说吗？”\n用户：我想在这儿坐一会儿。\n角色：你点了点头，决定把录音删掉。方听关了灯。'
on('example',async()=>{try{init(example,'','方听 · 自编对照剧本',JSON.parse($('sample').textContent))}catch(e){notify(e.message)}})
on('reset',()=>{if(changed()){dirty=false;location.reload()}})
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
const reasons=Object.keys(rules)
$('kind').innerHTML=['请选择结论','通过','待复核',...reasons].map((v,i)=>'<option value="'+(i?v:'')+'">'+v+'</option>').join('')
const issue=t=>t.review&&reasons.includes(t.review.kind)
function selectScore(n){
 score=n;$('stars').replaceChildren()
 for(let i=1;i<=5;i++){const b=document.createElement('button');b.textContent=i;b.setAttribute('aria-pressed',score===i);b.onclick=()=>{selectScore(i);if(!$('kind').value&&i>=4)$('kind').value='通过'};$('stars').append(b)}
}
function filtered(){
 const q=$('search').value.trim().toLowerCase()
 return data.filter(t=>(filter==='all'||filter==='flags'&&t.flags.length&&!t.review||filter==='yes'&&issue(t)||filter==='todo'&&!t.review)&&[t.q,t.a,t.review?.kind,t.review?.reason,...t.flags.map(f=>f[0])].join(' ').toLowerCase().includes(q))
}
function paint(){
 const list=filtered()
 const reviewed=data.filter(t=>t.review),flagged=data.filter(t=>t.flags.length)
 $('headline').textContent=(actor||'角色')+' · '+data.length+' 条回复'
 $('stats').innerHTML=[['体验反馈',data.filter(t=>t.visitor).length],['规则提示',flagged.length],['已复核',reviewed.length],['确认问题',data.filter(issue).length],['待复核',reviewed.filter(t=>t.review.kind==='待复核').length]].map(([k,n])=>'<small>'+k+'<strong>'+n+'</strong></small>').join('')
 document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===filter))
 page=Math.max(0,Math.min(page,Math.ceil(list.length/6)-1))
 const shown=list.slice(page*6,page*6+6)
 if(!shown.some(t=>t.i===idx))idx=shown[0]?.i??-1
 $('turns').innerHTML=shown.map(t=>'<button data-i="'+t.i+'" aria-pressed="'+(t.i===idx)+'"><small>第 '+(t.i+1)+' 条　</small><span>'+html(t.review?.kind||t.flags.map(f=>f[0]).join(' · ')||'未标出问题')+'</span><b>'+html(t.a.slice(0,120))+'</b></button>').join('')||'<p class="hint">此筛选下没有回复。可切回全部或查看复盘。</p>'
 $('turns').querySelectorAll('button').forEach(b=>b.onclick=()=>{idx=Number(b.dataset.i);paint();if(innerWidth<=810)$('rater').scrollIntoView()})
 $('page').textContent=(list.length?page+1:0)+' / '+Math.ceil(list.length/6)
 $('prev').disabled=page===0;$('next').disabled=page*6+6>=list.length
 $('rater').hidden=idx<0;if(idx<0)return
 const t=data[idx]
 $('focus').innerHTML='<small>第 '+(idx+1)+' 条 · 玩家</small><p class="detail">'+html(t.q||'角色开场')+'</p><b>'+html(actor||'角色')+'</b><p class="detail">'+html(t.a)+'</p>'+
 (t.visitor?'<p class="hint"><b>玩家体验反馈　'+t.visitor.score+' / 5</b><br>'+html(t.visitor.tag)+'　'+html(t.visitor.note||'未补充意见')+'<br><small>此评分来自陪伴产品。本页的复核分数需单独判断。</small></p>':'')+
 (t.flags.length?t.flags.map(([k,w])=>'<p class="warn"><b>'+k+'</b>　'+html(w)+'</p>').join(''):'<small>规则未命中，仍可人工标出问题。</small>')+
 (idx?'<details><summary>查看前两轮语境</summary>'+data.slice(Math.max(0,idx-2),idx).map(t=>'<p>玩家　'+html(t.q)+'</p><p>角色　'+html(t.a)+'</p>').join('')+'</details>':'')
 $('kind').value=t.review?.kind||t.flags[0]?.[0]||'';$('reason').value=t.review?.reason||'';selectScore(t.review?.score||0);drawExtras()
}
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;page=0;idx=-1;paint()}
$('search').oninput=()=>{page=0;idx=-1;paint()}
on('next',()=>{page++;paint()});on('prev',()=>{page--;paint()})
function storeTurn(edit){
 const kind=$('kind').value
 if(!kind||!score)return notify('请选择复核结论并打 1–5 分。')
 data[idx].review={kind,score,reason:$('reason').value.trim(),extra:extraKinds()}
 dirty=true
 if(edit){go('edit');return}
 const todo=filtered().filter(t=>!t.review)
 const next=todo.find(t=>t.i>idx&&t.flags.length)||todo.find(t=>t.flags.length)||todo.find(t=>t.i>idx)||todo[0]
 if(!next){go('edit');return}
 idx=next.i;page=Math.floor(filtered().indexOf(next)/6);paint();notify('已保存。可继续复核或查看复盘。',true)
}
on('saveTurn',()=>storeTurn(false))
on('finish',()=>storeTurn(true))
on('backEdit',()=>go('edit'))
function report(){
 const done=data.filter(t=>t.review),bad=data.filter(issue),low=done.filter(t=>t.review.score<=2)
 const types=[...new Set(bad.map(t=>t.review.kind))].map(k=>[k,bad.filter(t=>t.review.kind===k)]).sort((a,b)=>b[1].length-a[1].length)
 const no=done.filter(t=>t.review.kind==='待复核').length
 $('insight').innerHTML='<p class="hint">已评 '+done.length+' / '+data.length+' 条　·　确认问题 '+bad.length+' 条　·　待复核 '+no+' 条<br>低分占比　'+(done.length?low.length+' / '+done.length+'（'+Math.round(low.length/done.length*100)+'%）':'暂无评分')+'</p><small>按每条回复的最后一次评分统计。1–2 分为低分，每条只计一个主要问题，附加问题也会写入修改建议。</small>'+
 (types.map(([k,group])=>'<h3>'+k+' · '+group.length+' 条</h3><p>'+rules[k][1]+'</p>'+group.map(t=>'<details><summary>第 '+(t.i+1)+' 条 · '+t.review.score+' 分</summary><p>'+html(t.a)+'</p><p>'+html(t.review.reason||'未填写意见')+'</p></details>').join('')).join('')||'<p>尚无确认问题。请先在逐句复核中标记，或直接填写提示词。</p>')
 const more=bad.flatMap(t=>t.review.extra||[]).filter(k=>reasons.includes(k))
 const patchTypes=types.concat([...new Set(more)].filter(k=>!types.some(v=>v[0]===k)).map(k=>[k,[]]))
 proposed=patchTypes.map(([k,g])=>rules[k][0]+(k==='禁用表达'?' 避免使用“'+frozen+'”。':'')+(k==='其他'&&g[0]?.review?.reason?' '+g[0].review.reason:'')).join('\n')
 if(!custom)$('edits').value=proposed
 $('patchTitle').textContent=actor?'修改「'+actor+'」':'改写提示词'
}
$('edits').oninput=()=>{dirty=true;custom=true}
on('refresh',()=>{if(!custom||confirm('用最新复核结论覆盖当前编辑？')){custom=false;report();previewCard()}})
on('saveText',()=>{if($('edits').value.trim())saveFile('对话约定.txt',$('edits').value,'text/plain;charset=utf-8');else notify('请先填写提示词。')})
function csv(name,rows){
 const safe=x=>{let s=String(x??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
 saveFile(name+'.csv','\ufeff'+rows.map(row=>row.map(safe).join(',')).join('\r\n'),'text/csv;charset=utf-8')
}
on('csv',()=>csv('逐句复核',[['来源','编号','用户原话','角色回复','规则提示','玩家评分','玩家标签','玩家反馈','复核结论','附加问题','合适度','改写意见'],...data.map(t=>[src,t.i+1,t.q,t.a,t.flags.map(f=>f.join(' ')).join(' | '),t.visitor?.score,t.visitor?.tag,t.visitor?.note,t.review?.kind||'未评',(t.review?.extra||[]).join('、'),t.review?.score,t.review?.reason])]))
on('backup',()=>{
 saveFile('听诊室_工作记录.json',JSON.stringify({version:'ting1',changes:formValues(),root,src,text:baseline,avoid:frozen,reviews:data.map(t=>t.review),draft:custom?$('edits').value:null,retext:$('reText').value}))
 dirty=false
})
on('restore',()=>$('restoreFile').click())
bindFile('restoreFile',async f=>{
 const x=JSON.parse(await f.text())
 if(x.version!=='ting1'||typeof x.text!=='string'||typeof x.avoid!=='string'||!Array.isArray(x.reviews)||x.reviews.some(v=>v&&((v.extra&&(!Array.isArray(v.extra)||v.extra.some(k=>!reasons.includes(k))))||![...reasons,'通过','待复核'].includes(v.kind)||![1,2,3,4,5].includes(v.score))))throw Error('请选择本工具导出的工作记录。')
 init(x.text,x.avoid,x.src,x.root,x.reviews,x.draft,x.retext,x.changes)
})
on('rerun',()=>{
 try{
 const after=inspectPairs(parseChat($('reText').value,actor),frozen)
 if(!sameInputs(data,after))throw Error('两次用户输入、轮数或开场不同。请用同样的用户原话和顺序复测。')
 const before=data.filter(t=>t.flags.length).length,end=after.filter(t=>t.flags.length).length
 const rows=data.map((t,i)=>[i+1,t.q,t.a,after[i].a,t.flags.map(f=>f[0]).join('、'),after[i].flags.map(f=>f[0]).join('、')])
 $('result').innerHTML='<p class="hint">相同输入 '+after.length+' 条，触发规则的回复从 '+before+' 条变为 '+end+' 条。仅表示规则命中，仍需人工复核。</p><button id="diff">导出复测 CSV</button>'+rows.map(([n,q,a,b,u,v])=>'<details '+(u!==v?'open':'')+'><summary>第 '+n+' 条 · '+(u||'未命中')+' / '+(v||'未命中')+'</summary><p>玩家　'+html(q)+'</p><p>原版　'+html(a)+'</p><p>新版　'+html(b)+'</p></details>').join('')
 on('diff',()=>csv('复测对照',[['编号','玩家','原版','新版','原版规则提示','新版规则提示'],...rows]))
 }catch(e){$('result').textContent=e.message}
})
$('reText').oninput=()=>$('result').replaceChildren()

on('sampleNew',()=>{
 $('reText').value=example.replace('“好，小满。怎么了？想说说吗？”','方听把手从推子上挪开。“好，阿青。原件没动。”').replace('你点了点头，决定把录音删掉。方听关了灯。','方听把旁边的小凳子勾过来。“这儿不收座位费。”')
 $('rerun').click()
})

function drawExtras(){
 const t=data[idx],k=$('kind').value
 $('extras').replaceChildren()
 if(!t||!reasons.includes(k))return
 for(const [title] of t.flags){
  if(title===k)continue
  const line=document.createElement('label'),box=document.createElement('input')
  box.type='checkbox';box.value=title;box.checked=t.review?(t.review.extra||[]).includes(title):true
  line.append(box,document.createTextNode('同时确认「'+title+'」'));$('extras').append(line)
 }
}
$('kind').onchange=drawExtras
function extraKinds(){return [...$('extras').querySelectorAll('input:checked')].map(x=>x.value)}

function readVisitorFeedback(text,n){
 try{
  const raw=JSON.parse(text);if(raw.format!=='ting-feedback-v1'||!Array.isArray(raw.feedback)||raw.feedback.length!==n)return []
  return raw.feedback.map(v=>v&&[1,2,3,4,5].includes(v.score)?{score:v.score,tag:String(v.tag||''),note:String(v.note||'')}:null)
 }catch{return []}
}
