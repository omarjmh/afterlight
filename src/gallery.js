const titles=['Star trails','Two hours of sky','Sun on the sofa','Moving the sofa','Batch size','Doubling','Road trip','Day pass','Square area','Dinner split','Three against two','Capital city','Quick math','Paint estimate','Snow poem','Weather','Pendulum','Stride length','Rain barrels','Filament','Wildfire']
const pick = document.querySelector('#picker')
const replay = document.querySelector('#replay')
let index=0, timer, finish
titles.forEach((name,i)=>{el('option','',pick,name).value=i})
function show(i,play=false) {
  clearTimeout(timer)
  index=(i+examples.length)%examples.length
  pick.selectedIndex=index
  document.querySelector('#count').textContent=(index+1)+' / '+examples.length
  host.replaceChildren()
  const append = answer(host), queue = examples[index].slice()
  finish=()=>{
    clearTimeout(timer)
    timer=undefined
    queue.splice(0).forEach(append)
    replay.textContent='Replay stream'
  }
  function step() {
    append(queue.shift())
    if(queue.length) {
      replay.textContent='Finish replay'
      timer=setTimeout(step,760)
    } else {
      timer=undefined
      replay.textContent='Replay stream'
    }
  }
  if(play) step()
  else finish()
}
pick.onchange=()=>show(pick.selectedIndex)
document.querySelector('#prev').onclick=()=>show(index-1)
document.querySelector('#next').onclick=()=>show(index+1)
replay.onclick=()=>timer?finish():show(index,true)
function snapshot() {
  finish()
  // Preserve the explored state separately so the original question stays intact.
  const inputs=Array.from(host.querySelectorAll('input'),s=>Number(s.value))
  const pole=host.querySelector('.sky')?.dataset.position
  const restore=';restore('+JSON.stringify(inputs)+','+(pole||'null')+')'
  const calls=examples[index].map(block=>'accept('+JSON.stringify(block).replaceAll('<','\\u003c')+')').join(';')
  const bootstrap='<script>'+document.querySelector('script').textContent+'<\/script>'
  const head=document.head.cloneNode(true)
  const title=head.querySelector('title')
  if(title) title.textContent='Afterlight'
  const source='<!doctype html><html lang="en">'+head.outerHTML+'<body><header>'+document.querySelector('.brand').outerHTML+'</header><main></main>'+bootstrap+'<script>'+calls+restore+'<\/script></body></html>'
  return source
}
document.querySelector('#save').onclick=()=>{
  const source=snapshot()
  const a=document.createElement('a')
  a.download=titles[index].toLowerCase().replaceAll(' ','-')+'.html'
  a.href=URL.createObjectURL(new Blob([source],{type:'text/html'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
show(0)
