function compare(t){
 const a=/继续|播放|接着放|再放/.test(t)
 const b=!/先别|别放|不要|不用|不放|关着|暂停|静音|你刚说|[“「]/.test(t)&&/继续放|播放|接着放|再放|录音打开/.test(t)
 return [a,b]
}
function drawLab(){
 const x=el('phrase').value.trim()
 const [a,b]=compare(x)
 for(const [id,yes] of [['base',a],['new',b]]){
   el(id).textContent=yes?'恢复播放':'保持暂停'
   el(id).classList.toggle('yes',yes)
 }
 el('why').textContent=x==='那八秒，再给我听一次。'?'这是两版都漏掉的说法。下一步要一起测“再给我听一次”和“别让我再听一次”。':a&&!b?'初版命中了关键词。改版排除了否定、引用，或没有找到明确的播放动作。':b?'改版识别到了播放动作，且没有命中排除词。':'两版都没有匹配到播放指令。'
}
el('check').onsubmit=e=>{e.preventDefault();drawLab()}
document.querySelectorAll('.presets button').forEach(b=>b.onclick=()=>{el('phrase').value=b.textContent;drawLab()})
drawLab()
