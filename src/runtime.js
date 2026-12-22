function el(tag, name, parent, text) {
  const node = document.createElement(tag)
  if (name) node.className = name
  if (text !== undefined) node.textContent = text
  parent.append(node)
  return node
}

function plot(parent, b, ranges, state) {
  const {min,max,unit} = ranges[b.x]
  const section = el('div','plot',parent)
  section.innerHTML = `<svg viewBox="0 0 600 196" role="img">
    <defs><linearGradient id="wash" x2="0" y2="1">
      <stop stop-color="#336de0" stop-opacity=".26"/><stop offset="1" stop-color="#336de0" stop-opacity=".02"/>
    </linearGradient></defs>
    <path stroke="#d9dee8" stroke-dasharray="4 5" d="M16 16H584 M16 98H584 M16 180H584"/>
    <path class="area" fill="url(#wash)"/><path class="curve" fill="none" stroke="#2756c8" stroke-width="3"/>
    <path class="guide" stroke="#2756c8" stroke-dasharray="3 3"/>
    <circle r="7" fill="#2756c8" stroke="white" stroke-width="3"/>
  </svg>`
  const $ = sel => section.querySelector(sel)
  const axis = el('div','ticks',section)
  el('span','',axis,format(min,unit))
  el('span','',axis,b.label)
  el('span','',axis,format(max,unit))
  return () => {
    const n = 128
    const samples = Array.from({length:n+1},(_,i)=>calc(b.expr,{...state,[b.x]:min+(max-min)*i/n}))
    const current = calc(b.expr,state)
    const low = Math.min(0,...samples,current)
    const high = Math.max(0,...samples,current)
    section.hidden = !Number.isFinite(high-low)
    if(section.hidden) return
    const y = v=>180-(v-low)/(high-low||1)*164
    const d = samples.map((v,i)=>(i?'L':'M')+(16+568*i/n)+' '+y(v).toFixed(2)).join('')
    const x = 16+568*(state[b.x]-min)/(max-min)
    $('.curve').setAttribute('d',d)
    $('.area').setAttribute('d',d+'L584 '+y(0)+'H16Z')
    $('.guide').setAttribute('d','M'+x+' 180V'+y(current))
    $('circle').setAttribute('cx',x)
    $('circle').setAttribute('cy',y(current))
    $('svg').setAttribute('aria-label',b.label+' at '+format(state[b.x],unit)+' is '+format(current,'',3))
  }
}

function answer(host) {
  const state={}, ranges={}, updates=[]
  let results
  return b=>{
    if(b.type!=='value') results=undefined
    switch(b.type) {
      case 'question': document.title=b.text; el('h1','',host,b.text);break
      case 'text': el('p','',host,b.text);break
      case 'room': mountRoom(host,b);break
      case 'wildfire': mountWildfire(host,b);break
      case 'sky': mountSky(host,b);break
      case 'range': {
        const label=el('label','variable',host)
        const row=el('div','line',label)
        el('span','',row,b.label)
        const number=el('span','number',row)
        const slider=el('input','',label)
        for(const key of ['min','max','step']) slider.setAttribute(key,b[key])
        slider.type='range'
        slider.value=b.value
        slider.setAttribute('aria-label',b.label)
        ranges[b.id]=b
        slider.oninput=()=>{
          const v=state[b.id]=Number(slider.value)
          number.textContent=format(v,b.unit)
          slider.setAttribute('aria-valuetext',number.textContent)
          for(const update of updates) update()
        }
        slider.oninput()
        break
      }
      case 'value': {
        results ||= el('div','results',host)
        const item=el('div','result',results)
        el('span','',item,b.label)
        const out=el('output','',item)
        const update=()=>out.textContent=format(calc(b.expr,state),b.unit,b.digits)
        updates.push(update)
        update()
        break
      }
      case 'plot': {
        const update=plot(host,b,ranges,state)
        updates.push(update)
        update()
        break
      }
    }
  }
}

function restore(inputs, pole, host = document.querySelector('main')) {
  host.querySelectorAll('input').forEach((s,i)=>{
    s.value=inputs[i]
    s.dispatchEvent(new Event('input',{bubbles:true}))
  })
  if(pole) host.querySelector('.sky').restorePole(...pole)
}
