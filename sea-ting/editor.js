'use strict'
const fields={name:'角色名',description:'人设与背景',personality:'语气与性格',scenario:'场景',first_mes:'开场白',mes_example:'对话示例'}
let art=null,original=null,pendingArt=null
const newCard=()=>({spec:'chara_card_v2',spec_version:'2.0',data:{name:'',description:'',personality:'',scenario:'',first_mes:'',mes_example:'',creator_notes:'',system_prompt:'',post_history_instructions:'',alternate_greetings:[],tags:[],creator:'',character_version:'1.0',extensions:{}}})
const formValues=()=>Object.fromEntries(Object.keys(fields).map(k=>[k,$('field_'+k).value]))
function fillEditor(o,bytes=null,changes=null){
 art=bytes;original=o?JSON.parse(JSON.stringify(o)):newCard()
 $('edit').classList.toggle('empty',!data.length||!o);$('direct').disabled=!o
 const c=original.data||original
 $('formFields').innerHTML=Object.entries(fields).map(([k,v])=>'<label for="field_'+k+'">'+v+'</label>'+(k==='name'?'<input id="field_name" placeholder="给角色取个名字">':'<textarea id="field_'+k+'" rows="'+(k==='description'?6:k==='mes_example'?4:2)+'" placeholder="'+({description:'她是谁，有什么经历，什么情况下会改变做法？',personality:'说话习惯、句子长短、收住玩笑的时机',scenario:'你们在哪里见面？刚刚发生了什么？',first_mes:'写一个动作，留一个对方能接住的话题',mes_example:'<START>\n{{user}}: …\n{{char}}: …'}[k])+'"></textarea>')).join('')
 for(const k of Object.keys(fields))$('field_'+k).value=changes?.[k]??c[k]??''
 $('lore').textContent='世界书 '+(c.character_book?.entries?.length||0)+' 条 · 备用开场 '+(c.alternate_greetings?.length||0)+' 条'
 $('photo').textContent=art?'沿用原卡封面':'选择 PNG 封面'
 $('png').disabled=!art&&!isExample()
 $('old').textContent=c.description||'暂无人设'
 $('exportCard').disabled=false;previewCard()
}
const isExample=()=>src==='方听 · 自编对照剧本'
function previewCard(){
 if(!original)return
 const c=original.data||original,s=formValues()
 const changes=Object.keys(fields).filter(k=>s[k]!==String(c[k]??''))
 const notes=$('edits').value.trim()
 $('changeList').innerHTML=changes.map(k=>'<details><summary>'+fields[k]+'</summary><del>'+html(c[k]||'原本为空')+'</del><ins>'+html(s[k]||'已清空')+'</ins></details>').join('')+(notes?'<ins>'+html(notes)+'</ins>':'')||'<p>还没有修改。编辑任意字段，或从下方加入一条约定。</p>'
 $('patchTitle').textContent=s.name?'修订「'+s.name+'」':'新建角色卡'
 $('delta').textContent=changes.length+' 个字段变更'+(notes?' · 附加对话约定':'')
 $('toCompare').disabled=!data.length
}
function currentCard(){
 const s=formValues()
 if(!s.name.trim()||!s.description.trim())throw Error('请先填写角色名和人设。')
 const obj=JSON.parse(JSON.stringify(original)),c=obj.data||obj
 for(const [k,v] of Object.entries(s))if(v!==String(c[k]??'')){c[k]=v;if(c!==obj&&Object.hasOwn(obj,k))obj[k]=v}
 const t=$('edits').value.trim()
 return t?patchCard(obj,t):obj
}
function standalone(obj,bytes){
 if(!changed())return
 setCard(obj);data=[];src='';baseline='';custom=false;dirty=false
 $('edits').value='';$('input').value='';$('chatInfo').textContent='选择对话文件'
 pending=obj;pendingArt=bytes
 fillEditor(obj,bytes);go('edit')
}
on('direct',()=>standalone(pending,pendingArt))
on('newCard',()=>standalone(null,null))
on('toCompare',()=>go('fix'))
$('formFields').oninput=()=>{dirty=true;previewCard()}
$('edits').addEventListener('input',previewCard)
for(const k of Object.keys(rules).filter(v=>v!=='其他')){
 const b=document.createElement('button');b.textContent=k;b.onclick=()=>{
 const t=rules[k][0]
 if(!$('edits').value.includes(t))$('edits').value=[$('edits').value.trim(),t].filter(Boolean).join('\n')
 dirty=custom=true;previewCard()
 };$('addRule').append(b)
}
on('exportCard',()=>{try{const card=currentCard();saveFile(fromCard(card).name+'_修订.json',JSON.stringify(card,null,2));notify('JSON 已生成，导回酒馆即可使用。',true)}catch(e){notify(e.message)}})
bindFile('picture',async f=>{
 const b=new Uint8Array(await f.arrayBuffer())
 if(b.length<32||new DataView(b.buffer).getUint32(0)!==0x89504e47)throw Error('请选择 PNG 图片。')
 art=b;$('photo').textContent='已换封面';$('png').disabled=false
})
on('png',async()=>{try{
 const card=currentCard()
 const bytes=art||new Uint8Array(await (await fetch('portrait.png')).arrayBuffer())
 const out=toPng(bytes,card)
 if(JSON.stringify(pngCard(out))!==JSON.stringify(card))throw Error('角色数据回读失败，请使用 JSON。')
 saveFile(fromCard(card).name+'_修订.png',out,'image/png');notify('PNG 已生成，卡内数据已回读核对。',true)
}catch(e){notify(e.message)}})
function toPng(bytes,card){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 if(bytes.length<32||view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a)throw Error('无效的 PNG。')
 const enc=new TextEncoder(),dec=new TextDecoder(),out=[bytes.slice(0,8)]
 function u32(v){const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,v);return b}
 const key=card.spec==='chara_card_v3'?'ccv3':'chara'
 let str='',raw=enc.encode(JSON.stringify(card))
 for(let i=0;i<raw.length;i+=8192)str+=String.fromCharCode(...raw.subarray(i,i+8192))
 const part=enc.encode('tEXt'+key+'\0'+btoa(str))
 let crc=0xffffffff
 for(const v of part){crc^=v;for(let j=0;j<8;j++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1}
 for(let i=8;i+12<=bytes.length;){
 const n=view.getUint32(i),end=i+12+n,t=dec.decode(bytes.subarray(i+4,i+8))
 if(end>bytes.length)break
 if(t==='IEND'){
  out.push(u32(part.length-4),part,u32((~crc)>>>0),bytes.slice(i,end))
  const joined=new Uint8Array(out.reduce((n,b)=>n+b.length,0));let pos=0
  for(const b of out){joined.set(b,pos);pos+=b.length}
  return joined
 }
 if(!['tEXt','zTXt','iTXt','eXIf'].includes(t))out.push(bytes.slice(i,end))
 i=end
 }
 throw Error('PNG 文件不完整。')
}

if(location.hash==='#fangting')$('example').click()
