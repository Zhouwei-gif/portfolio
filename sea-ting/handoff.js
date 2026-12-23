
if(location.hash==='#session'){
 (async()=>{
  try{
   const text=sessionStorage.getItem('ting-feedback')
   if(!text)throw Error('没有可导入的本次会话，请从陪伴产品回访或选择反馈文件。')
   const res=await fetch('fangting.json');if(!res.ok)throw Error('角色卡载入失败，请导入下载的材料。')
   const card=await res.json()
   if(init(text,'','海堤声音修补铺 · 本次体验',card)){
    sessionStorage.removeItem('ting-feedback');history.replaceState(null,'','studio.html')
    notify('已载入本次对话和玩家反馈。可以逐句复核。',true)
   }
  }catch(e){notify(e.message)}
 })()
}
