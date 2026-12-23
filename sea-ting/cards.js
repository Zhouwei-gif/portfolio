'use strict'
function fromCard(obj) {
 const card = obj?.data?.name ? obj.data : obj
 if (!card || typeof card.name!=='string'||!card.name.trim()||!['description','first_mes','personality','scenario'].some(k=>typeof card[k]==='string'))throw Error('未识别出角色卡。请使用 SillyTavern 导出的角色 JSON 或 PNG。')
 return card
}
function pngCard(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 if(bytes.length<24||d.getUint32(0)!==0x89504e47||d.getUint32(4)!==0x0d0a1a0a)throw Error('PNG 文件已损坏。')
 const dec=new TextDecoder()
 let v2
 for(let i=8;i+12<=bytes.length;){
  const n=d.getUint32(i), end=i+8+n
  if(end+4>bytes.length)break
  if(d.getUint32(i+4)===0x74455874){
   const buf=bytes.subarray(i+8,end),zero=buf.indexOf(0)
   if(zero===5||zero===4){
    const id=dec.decode(buf.subarray(0,zero))
    if(id==='chara'||id==='ccv3'){
     try{
      const obj=JSON.parse(dec.decode(Uint8Array.from(atob(dec.decode(buf.subarray(zero+1))),c=>c.charCodeAt(0))))
      fromCard(obj)
      if(id==='ccv3')return obj
      v2=obj
     }catch{}
    }
   }
  }
  i=end+4
 }
 if(!v2)throw Error('图片没有可读取的 chara 或 ccv3 角色数据，请导出 JSON 再试。')
 return v2
}
async function readCard(file){
 if(!file||file.size>24*1024*1024)throw Error('请选择 24 MB 以内的角色卡。')
 let root
 try{root=/\.png$/i.test(file.name)?pngCard(new Uint8Array(await file.arrayBuffer())):JSON.parse((await file.text()).replace(/^\uFEFF/,''))}
 catch(e){if(e instanceof SyntaxError)throw Error('角色 JSON 格式错误，请检查文件。');throw e}
 fromCard(root)
 return root
}
function saveFile(name,body,type='application/json'){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([body],{type}))
 link.download=name.replace(/[\\/:*?"<>|]/g,'_')
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

function patchCard(root,text){
 const copy=JSON.parse(JSON.stringify(root)),c=fromCard(copy)
 const instructions=text.trim()
 if(!instructions)throw Error('提示词不能为空。')
 if(!(c.description||'').trim().endsWith(instructions))
  c.description=(c.description||'')+'\n\n【对话约定】\n'+instructions
 if(c!==copy&&Object.hasOwn(copy,'description'))copy.description=c.description
 return copy
}
