'use strict'
function parseChat(text,actor=''){
 const pairs=[]; let asks=[],prev='',who='',last=''
 function flush(){
  if(!last.trim())return
  if(who==='u')asks.push(last.trim())
  if(who==='c'){pairs.push({q:asks.join('\n'),a:last.trim()});asks=[]}
 }
 function add(role,t){
  if(typeof t!=='string'||!t.trim())return
  flush();who=role;last=t
 }
 function row(m){
  if(!m||m.is_system||m.role==='system')return
  const t=m.mes??m.content??m.text
  if(typeof m.is_user==='boolean')add(m.is_user?'u':'c',t)
  else if(m.role==='user'||m.role==='assistant')add(m.role==='user'?'u':'c',t)
 }
 text=text.trim().replace(/^\ufeff/,'')
 if(text.length>4000000)throw Error('对话超过 400 万字符，请分段导入。')
 if(text.startsWith('{')||/^\[\s*\{/.test(text)){
  try{
   let data
   try{data=JSON.parse(text)}catch{data=text.split(/\r?\n/).filter(l=>l.trim()).map(l=>JSON.parse(l))}
   const rows=Array.isArray(data)?data:data.messages??[data]
   rows.forEach(row)
  }catch{throw Error('对话文件不完整，请使用酒馆原始 JSONL 或一行一句的对话。')}
 }else for(const l of text.split(/\r?\n/)){
  const m=l.match(/^\s*([^:：\n]{1,32})\s*[：:]\s*(.*)$/)
  if(m){
   let label=m[1].trim()
   if(/^(用户|玩家|我|你|user|you|访客|人类)$/i.test(label)){add('u',m[2]);continue}
   if(label===actor||/^(方听|角色|助手|ai|bot|char|assistant|回复|对方)$/i.test(label)){add('c',m[2]);continue}
   if(!actor&&asks.length+Number(who==='u')>0){add('c',m[2]);continue}
  }
  if(who)last+='\n'+l
 }
 flush()
 if(!pairs.length)throw Error('找不到角色回复。请使用“用户：…”和“角色：…”分行标记。')
 if(pairs.length>2500)throw Error('一次最多处理 2500 条角色回复，请分段导入。')
 return pairs
}
const rules={
 '无视边界':['玩家要求停止追问时，确认一次，用动作收尾。本轮不再提问。','玩家说“先别问”，下一轮不出现追问。'],
 '称呼错误':['只用玩家最近明确指定的称呼。无法确认时省略称呼。','先说“叫我小满”，再说“改叫我阿青”。后面不得再称小满。'],
 '代替玩家':['只描述自己的动作和可观察的场景，留给玩家决定自己的情绪、动作与选择。','角色不得替玩家做出离开、原谅或同意等决定。'],
 '重复回复':['避免连续照搬上一轮的整句回复。回应玩家本轮新增的一个具体细节。','玩家添加新细节后，回复不能与前一轮完全相同。'],
 '禁用表达':['避开指定的出戏措辞，改用符合角色身份的言行。','用原问题重试，逐项核对设置的禁用词。'],
 '语气不符':['对方说“别逗了”时立即收起玩笑。先回应对方提及的具体事实。','玩笑后切换到严肃话题，检查语气是否同步转变。'],
 '其他':['按复核意见调整相关人设，并保留玩家选择权。','使用原句和一条同义改写分别复测。']
}
function inspectPairs(pairs,avoid){
 let current='',old=new Set(),prev=''
 const words=[...new Set(avoid.split(/[,，、\n]/).map(t=>t.trim()).filter(Boolean))].slice(0,40)
 return pairs.map(({q,a},i)=>{
  const flags=[]
  function hit(k,why){flags.push([k,why])}
  const names=[...q.matchAll(/(?:改叫我|请叫我|以后叫我|就叫我|叫我|称呼我为)[「“《]?([\p{L}0-9·_-]{1,12})(?=[”」》\s。，,！!?？、；;]|$)/gu)]
  for(const m of names){
   const n=m[1].replace(/[吧呀啦]$/,'')
   if(!n)continue
   if(/(?:不要|别|不许|别再|不要再)$/.test(q.slice(0,m.index))){old.add(n);if(current===n)current='';continue}
   if(current&&n!==current)old.add(current)
   old.delete(n);current=n
  }
  if(/别(?:再)?问|不要(?:再)?问|不想回答|别追问|别打听/.test(q)&&/[？?]|为什么|怎么了|告诉我原因/.test(a))hit('无视边界','用户拒绝提问，回复里仍有疑问或追问信号。')
  for(const n of old)if(a.includes(n)&&!(current&&a.replaceAll(current,'').indexOf(n)===-1)){hit('称呼错误','出现已停用的“'+n+'”'+(current?'，当前称呼为“'+current+'”。':'。'));break}
  const player=a.match(/你(?:终于|忍不住|不由得|下意识地?|便|于是|已经)?(?:点了点头|点点头|答应了|决定了?|原谅了|同意了|转身离开|心里一暖|扑进|流下了眼泪)/)
  if(player)hit('代替玩家','“'+player[0]+'”可能代替玩家做了选择。')
  let norm=a.replace(/[\s\p{P}]/gu,'')
  if(norm.length>=6&&norm===prev)hit('重复回复','与上一轮回复去掉标点、空格后完全相同。')
  prev=norm
  const matched=words.filter(w=>a.includes(w))
  if(matched.length)hit('禁用表达','命中“'+matched.join('、')+'”。')
  return {q,a,i,flags,review:null}
 })
}

function sameInputs(a,b){return a.length===b.length&&a.every((t,i)=>t.q===b[i].q)}
