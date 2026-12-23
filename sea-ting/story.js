
const stories=[{"name": "海鸥要加葱吗？", "mode": "接梗", "user": "那就把他换成一只海鸥吧。", "reply": "“行。要哪种？码头上抢薯条的，还是刚失恋、飞了三公里又折回来的？”", "next": [["抢薯条的。别让它回头。", "“好，单程。”方听在便签上画了一只叼着薯条的鸟，把橡皮递过来。“飞哪边，你画。”"], ["折回来干嘛？", "“拿醋。刚才那碗面没放。”她抬眼看了看你，“这回还让它飞回来吗？”"]]}, {"name": "两声，就是喊我了", "mode": "转场", "user": "别逗了。最后那两声，是我爸敲的。", "reply": "“好，不逗了。”方听把那两下单独圈出来。“这儿我先不动。”", "next": [["以前店里一忙，他就这么叫我端面。", "“那你家店里，喊你一声只要两下。”她把铅笔搁在碗边，没敲下去。"], ["我记错了，敲碗的是我姐。", "“好，改成姐姐。”方听划掉纸上的‘爸’字。“这两下还单独给你留着。”"]]}, {"name": "椅子没收", "mode": "暂停", "user": "停一下。别问，也别删。", "reply": "方听按下暂停键，手从推子上挪开。“好，原件没动。”", "next": [["我回来了。", "“嗯，椅子没收。”她用鞋尖把旁边的小凳子勾出来。播放键还暗着。"], ["继续放这段录音。", "“好，接着听。”方听重新按下播放键。"], ["今天就到这吧。", "“好，收工。”她把装原带的纸袋推回柜台这边，折好袋口。"]]}],opener="方听把耳机摘下一边。\n“海能留。就是有件事，得跟你核实一下。”\n“你这段涨潮……是不是他在嗦面？”",bars=[0.024, 0.034, 0.038, 0.041, 0.045, 0.051, 0.05, 0.057, 0.057, 0.063, 0.067, 0.072, 0.075, 0.076, 0.08, 0.08, 0.076, 0.082, 0.102, 0.091, 0.098, 0.093, 0.099, 0.116, 0.112, 0.107, 0.137, 0.104, 0.111, 0.11, 0.109, 0.117, 0.115, 0.112, 0.108, 0.117, 0.115, 0.134, 0.113, 0.104, 0.115, 0.101, 0.096, 0.09, 0.096, 0.103, 0.093, 0.079, 0.077, 0.085, 0.069, 0.062, 0.061, 0.06, 0.057, 0.145, 0.435, 0.263, 0.254, 0.204, 0.162, 0.166, 0.18, 0.148, 0.198, 0.221, 0.646, 0.862, 0.804, 0.632, 0.516, 0.323, 0.339, 0.254, 0.333, 0.367, 0.408, 0.596, 0.601, 0.388, 0.434, 0.456, 0.494, 0.477, 0.504, 0.455, 0.099, 0.081, 0.142, 0.088, 0.127, 0.067, 0.044, 0.042, 0.923, 0.952, 0.215, 0.112, 0.069, 0.079, 1.0, 0.853, 0.489, 0.101, 0.073, 0.053, 0.046, 0.039, 0.038, 0.04, 0.044, 0.042, 0.044, 0.048, 0.052, 0.045, 0.045, 0.045, 0.044, 0.041, 0.044, 0.043, 0.044, 0.041];
const el=id=>document.getElementById(id),sound=document.querySelector('audio'),dialog=document.querySelector('dialog'),rows=new Map();
let turns=[],serial=0,sid,step,branch,trace,reply,user,score;
const now=()=>new Date().toISOString(), log=v=>trace.push(v);
function option(k,label,fn){
 const b=document.createElement('button');b.id='opt'+k;b.innerHTML='<span>'+(k==='再来'?'重选':k)+'</span>'+label;b.onclick=()=>{fn();if(el('title').getBoundingClientRect().top<0 || (innerWidth<761 && el('title').getBoundingClientRect().top>170))el('title').scrollIntoView({block:'start'})};el('opts').appendChild(b);
}
function show(t,head,context,u,r){
 document.querySelector('aside').className=step==='S'?'':'branch '+step[0];
 el('msg').textContent='';
 user=u;reply=r;turns.push({q:u,a:r,node:step});bridgeStatus();el('title').textContent=t;el('kicker').textContent=head;el('sub').textContent=context;el('opts').replaceChildren();
 el('story').innerHTML='<strong>方听</strong><p class="reply"></p>';el('story').querySelector('.reply').textContent=reply;el('report').textContent='';
 el('feedback').textContent=rows.has(sid+'-'+turns.length)?'修改本轮评分':'给这段对话打分';
}
let mix='tide',bowl=1,current='original',owner='',past=[],day=1,chosen=false
const words={noodle:'嗦面',gull:'海鸥',tide:'海浪'}
function note(t){past.push(t);el('history').replaceChildren(...past.map(v=>{let p=document.createElement('p');p.textContent=v;return p}))}
function update(){
 const p=sound.paused
 el('play').textContent=p?'▶':'Ⅱ';el('play').setAttribute('aria-label',p?'播放录音':'暂停录音')
 el('tape').classList.toggle('rolling',!p)
 el('time').textContent='0:0'+Math.min(8,Math.floor(sound.currentTime))+' / 0:08'
 const bars=el('bars').children
 Array.from(bars).forEach((n,i)=>n.classList.toggle('on',i/bars.length<sound.currentTime/8))
}
for(const k of ['play','pause','timeupdate','ended','seeked','loadedmetadata'])sound.addEventListener(k,update)
function resume(){el('msg').textContent='';if(sound.ended||sound.currentTime>=7.99)sound.currentTime=0;sound.play().catch(e=>{if(e.name!=='AbortError')el('msg').textContent='请再按一次播放键试听。'})}
function loadTape(raw,at=0,listen=true){
 const key=raw?'original':mix+bowl
 const file=raw?'sea.mp3':key+'.mp3'
 if(current!==key){sound.pause();current=key;sound.src=file;sound.load()}
 sound.currentTime=at
 el('label').textContent=raw?'原带':'试剪'
 el('tune').textContent=raw?'海浪 · 嗦面 · 碗响':['海浪',mix==='tide'?'':words[mix],bowl?'碗响':''].filter(Boolean).join(' · ')
 el('bars').innerHTML=(raw?bars.map(v=>v*100):levels[key]).map(v=>'<i style="height:'+Math.max(4,v)+'%"></i>').join('')
 el('take').href=file;el('take').download='海堤夜市_'+el('tune').textContent.replaceAll(' · ','_')+'.mp3'
 el('raw').setAttribute('aria-pressed',raw);el('edit').setAttribute('aria-pressed',!raw)
 el('edit').disabled=!chosen
 el('take').hidden=!chosen
 if(listen){log('试听'+key);resume()}
 update()
}
el('raw').onclick=()=>loadTape(true)
el('edit').onclick=()=>loadTape(false)
el('play').onclick=()=>{if(sound.paused){log('播放');resume()}else{log('手动暂停');sound.pause()}}
function desk(){
 el('desk').hidden=false
 el('correct').hidden=step[0]!=='B'||day===2
 for(const id of Object.keys(words))el(id).setAttribute('aria-pressed',mix===id)
 el('bowl').setAttribute('aria-pressed',!!bowl)
 el('bowl').textContent=bowl?'去碗响':'加碗响'
 el('state').textContent='试剪台  /  '+(mix==='tide'?'海浪':'海浪、'+words[mix])+(bowl?'、碗响':'')
 el('visit').hidden=day===2
}
for(const id of [...Object.keys(words),'bowl'])el(id).onclick=()=>{
 if(id==='bowl')bowl=1-bowl;else mix=id
 chosen=true;desk();loadTape(false,id==='bowl'?5.9:2.75);note('副本 · '+el('tune').textContent)
}
function start(){
 sound.pause();turns=[];sid='FT'+Date.now().toString(36)+'-'+(++serial);trace=['开场'];step='S';branch=null
 owner='';past=[];day=1;mix='tide';bowl=1;chosen=false;el('who').value=''
 el('desk').hidden=true;el('logbook').open=false;el('logbook').hidden=true
 document.body.classList.remove('tomorrow')
 loadTape(true,0,false)
 show('把前任剪掉，海留下','今晚的委托','先听原带，再选一句话。你说的，会剪进这盘带。','把前任剪掉，海留下',opener)
 stories.forEach((v,i)=>option('ABC'[i],v.user,()=>choose(i)))
}
function choose(i){
 branch=stories[i];step='ABC'[i];log(step);el('logbook').hidden=false
 if(i===0){mix='gull';chosen=true;loadTape(false,2.7);note('只改副本。把嗦面换成海鸥，不猜两个人的关系。')}
 if(i===1){owner='爸爸';chosen=true;loadTape(false,5.9);note('你说敲碗的是爸爸。那两下留着。')}
 if(i===2){sound.pause();log('停播');note('暂停。原件没动，不追问，等你亲口说要听。')}
 show(branch.name,['试剪 · 听听海鸥','试剪 · 两下碗响','暂停 · 保留原件'][i],'你说　'+branch.user,branch.user,branch.reply)
 branch.next.forEach(([u,r],j)=>option(j+1,u,()=>finish(j)))
}
function finish(j){
 step+=j+1;const [u,r]=branch.next[j];log(step)
 if(step==='B2'){owner='姐姐';note('你改口了。把“爸爸”划掉，改记“姐姐”。')}
 if(step==='B1')note('两下碗响，是爸爸喊你端面。')
 if(step==='A1'){mix='gull';note('抢薯条的那只。只飞单程。')}
 if(step==='A2')note('这只海鸥飞回来拿醋。')
 if(step==='C2'){log('明确续播');resume();note('只恢复这一次。下次进店仍要重新确认。')}
 if(step==='C1'||step==='C3'){sound.pause();note('回来和告别都不代表同意续播。')}
 show(branch.name,'打烊之前','你说　'+u,u,r)
 if(step[0]==='C'){option('明晚','收好原带，明晚再来',visit)}
 else desk()
}
function visit(){
 const last=step;sound.pause();day=2;step+='R';log('隔日回访');document.body.classList.add('tomorrow')
 const b=last[0]==='B',a=last[0]==='A'
 let line
 if(b){
  line=bowl?'“'+owner+'敲的那两下，我给你留着呢。”':'“'+owner+'敲的那两下，副本里没放。原带还在。”'
  line+=last==='B1'?'她递来一碗面。“今天换我端。”':'方听用筷子比画了两下，没敲下去。“这个节奏，学不像。”'
 }else if(a){
  line=mix==='gull'?(last==='A1'?'“昨晚那只没回来。”方听指指柜台，“薯条倒是给你续了一份。”':'“醋借到了。”方听往柜台上搁了一小瓶。“海鸥说，下次记得自己带。”'):mix==='tide'?'“昨晚那只鸟，我给它放假了。听听这片海？”':'“最后还是留了那口面。”她把耳机递来。“这回连汤都没洒。”'
 }else line='方听用脚勾出那张小凳子。昨晚的耳机还挂在原处。\n“给你占着呢。”'
 show('第二晚，雨停了','隔日回访 · 仍在暂停','你推开门，说了一句“我回来了”。','我回来了。',line)
 note('回店 · '+(owner?'沿用最新称呼“'+owner+'”。':'沿用昨晚的选择。')+'未自动播放。')
 if(a||b){desk();el('desk').hidden=true;loadTape(false,0,false)}
 option('听',a||b?'放给我听。':'可以继续播放了。',()=>end(true))
 option('静','今晚就坐一会儿。',()=>end(false))
}
el('visit').onclick=visit
el('correct').onsubmit=e=>{
 e.preventDefault()
 const input=el('who'), v=input.value.trim()
 if(!v||v===owner){el('msg').textContent='请换一个新称呼。';return}
 note('更正 · '+owner+' 改为 '+v+'。回店时只用新称呼。')
 owner=v;log('手动更正称呼');step='B4'
 show('这一声，重新署名','记忆已更正','你说　记错了，是'+v+'。','记错了，是'+v+'。','方听把便签翻了个面。“好，写上'+v+'。纸上只能写一次，带子我没动。”')
 input.value='';el('logbook').open=true
}
function end(listen){
 step+=listen?'Y':'N';log(step);if(listen)resume();else sound.pause()
 show('留给今晚的八秒','海堤夜市 · 打烊',listen?'你选择了播放。':'你选择了安静。',listen?'放给我听。':'今晚就坐一会儿。',listen?'方听把耳机转向你。“这遍你听。我去把面捞起来。”':'她把门口的“打烊”牌翻了个面。背面写着两个字。\n“有座。”')
 note(listen?'收到你的许可，恢复播放。':'听你的，保持安静。')
 option('重选','换一句话，看看明晚有什么不同。',start)
}

el('again').onclick=start;
el('feedback').onclick=()=>{
 let old=rows.get(sid+'-'+turns.length);el('quote').textContent=reply;el('note').value=old?.[7]||'';el('tag').value=old?.[6]||'暂无';score=old?.[5]||0;
 document.querySelector('.rate').replaceChildren();
 for(let i=1;i<=5;i++){let b=document.createElement('button');b.textContent=i;b.onclick=()=>{score=i;rate()};document.querySelector('.rate').appendChild(b)}
 rate();dialog.showModal();
};
function rate(){document.querySelectorAll('.rate button').forEach((b,i)=>b.setAttribute('aria-pressed',i+1===score));el('save').disabled=!score}
el('cancel').onclick=()=>dialog.close();
el('save').onclick=()=>{rows.set(sid+'-'+turns.length,[sid,'2.0',step,user,reply,score,el('tag').value,el('note').value,trace.join(' > '),sound.paused?'静止':'播放中',now()]);dialog.close();el('feedback').textContent='修改本轮评分';el('report').textContent='已记录。可导出本次评分。';bridgeStatus();el('download').disabled=false;el('download').textContent='导出反馈 CSV（'+rows.size+'）'};
el('download').onclick=()=>{
 const fields=['会话编号','版本','节点','玩家台词','角色回应','合适度','问题标签','文字反馈','操作顺序','评分时音频','UTC时间'];
 const q=x=>{let v=String(x).replace(/[\r\n]+/g,' ');if(/^\s*[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
 let data=[fields,...rows.values()].map(x=>x.map(q).join(',')).join('\r\n');
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'}));a.download='方听_对话反馈.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200);
};

function bridgeStatus(){
 const rated=turns.filter((t,i)=>rows.has(sid+'-'+(i+1))).length
 el('bridgeInfo').textContent=turns.length+' 段对话 · '+rated+' 段已评分'
}
function packageReview(){
 const messages=[],feedback=[]
 turns.forEach((t,i)=>{
  if(t.q)messages.push({role:'user',content:t.q})
  messages.push({role:'assistant',content:t.a})
  const r=rows.get(sid+'-'+(i+1))
  feedback.push(r?{score:r[5],tag:r[6],note:r[7],node:t.node}:null)
 })
 return {format:'ting-feedback-v1',source:'海堤声音修补铺',messages,feedback}
}
el('sendReview').onclick=()=>{
 const text=JSON.stringify(packageReview())
 try{sessionStorage.setItem('ting-feedback',text);location.href='studio.html#session'}
 catch(e){el('report').textContent='浏览器暂不允许本地传递，请下载反馈文件，再到听诊室导入。'}
}
el('saveReview').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(packageReview(),null,2)],{type:'application/json'}));a.download='海堤_本次体验反馈.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200)
}
start()
