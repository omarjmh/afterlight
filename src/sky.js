// Illustrative polar projection, time in sidereal hours. The terrain stays put.
function mountSky(host, spec) {
  const root = el('div', 'sky', host)
  root.innerHTML = `
    <div class="night">
      <svg viewBox="0 0 840 410" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Star trails circling a movable celestial pole above a mountain lake">
        <defs>
          <linearGradient id="dusk" x2="0" y2="1">
            <stop stop-color="#060e2b"/><stop offset=".42" stop-color="#17386a"/>
            <stop offset=".68" stop-color="#86699b"/><stop offset=".8" stop-color="#fba684"/>
            <stop offset="1" stop-color="#304275"/>
          </linearGradient>
          <radialGradient id="haze"><stop stop-color="#ffd397"/><stop offset="1" stop-color="#ef8172" stop-opacity="0"/></radialGradient>
          <linearGradient id="lake" x2="0" y2="1">
           <stop stop-color="#bd8b9c"/><stop offset=".25" stop-color="#53648f"/><stop offset="1" stop-color="#1e3457"/>
          </linearGradient>
          <radialGradient id="lamp"><stop stop-color="#ffffbf"/><stop offset=".2" stop-color="#ffb340" stop-opacity=".6"/><stop offset="1" stop-color="#ff7133" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="840" height="410" fill="url(#dusk)"></rect>
        <ellipse cx="525" cy="323" rx="402" ry="100" fill="url(#haze)"/>
        <g class="paths" fill="none" stroke-linecap="round"></g>
        <g class="terrain"></g>
        <g class="pole" fill="none" stroke="white"><circle r="15" stroke-dasharray="2 4" opacity=".8"></circle><circle r="3" fill="white"></circle></g>
      </svg>
      <button type="button" class="center" aria-label="Move the celestial pole with arrow keys or drag" title="Drag to move the celestial pole"></button>
      <div class="shot"><span>Exposure</span><strong></strong></div>
    </div>
    <div class="exposure"><input type="range" min="1" max="360" step="1" aria-label="Exposure in minutes"><div class="ticks"><span>1 min</span><span>3 hours</span><span>6 hours</span></div></div>
    <div class="skyfoot"><span></span><button type="button">Move the pole ↗</button></div>`
  const $ = s => root.querySelector(s)
  let seed = 421
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
  let scene = ''
  function ridge(points, color, rough) {
    let path = 'M0 410'
    for (let i = 1; i < points.length; i++) {
      const [a,b] = points[i-1], [c,d] = points[i]
      for (let x = a; x < c; x += 3) path += 'L'+x+' '+Math.round(b+(d-b)*(x-a)/(c-a)+rand()*rough)
    }
    scene += '<path fill="'+color+'" d="'+path+' L840 '+points.at(-1)[1]+'V410Z"></path>'
  }
  ridge([[0,240],[135,258],[162,245],[311,300],[420,265],[456,283],[537,260],[620,285],[727,247],[840,260]],'#685b80',5)
  ridge([[0,255],[60,210],[140,250],[215,228],[254,268],[285,257],[382,318],[480,306],[570,290],[670,229],[704,240],[765,177],[840,244]],'#29395e',6)
  scene += '<path fill="#8791b0" d="M22 237L61 211L82 224L66 221L57 233L60 219ZM185 248L216 228L240 258L214 241L203 247L209 237ZM715 234L766 179L810 221L768 197L764 211L757 200L742 218L748 204Z"></path>'
  ridge([[0,256],[120,272],[233,315],[398,328],[530,312],[626,283],[680,276],[840,222]],'#152949',4)
  scene += '<rect y="328" width="840" height="82" fill="url(#lake)"></rect>'
  for(let i=0;i<210;i++) scene += `<rect x="${Math.floor(rand()*840)}" y="${328+Math.floor(rand()*82)}" width="${Math.ceil(rand()*68)}" height="1" fill="${i%2?'#fdd2a4':'#08162e'}" opacity=".22"></rect>`
  ridge([[0,289],[120,329],[278,344],[318,358],[384,381],[480,403],[840,410]],'#091831',3)
  scene += '<path fill="#091831" d="M840 286L677 338L560 345L711 350L840 380Z"></path>'
  function pine(x,y,h) {
    scene += `<path transform="translate(${x},${y}) scale(${h/100})" fill="#06132a" d="M-2 0V-13L-21 -9L-11 -26L-18 -24L-8 -45L-14 -41L-6 -64L-10 -60L0 -100L9 -60L6 -63L13 -43L9 -45L18 -25L12 -29L21 -11L2 -14V0Z"></path>`
  }
  for(let i=0;i<100;i++){
    const x=rand()*200
    pine(x,310+x*.24,15+rand()*(130-x*.58))
    pine(840-x,303+x*.22,15+rand()*(105-x*.48))
  }
  scene+='<path fill="#061126" d="M210 352V328H205L223 313H254L269 328H264V356Z"></path><path fill="#26395a" d="M205 328L223 313H254L241 328Z"></path><path fill="#ffca71" d="M217 335h6v8h-6zM226 335h6v8h-6zM247 332h8v11h-8z"></path><circle cx="250" cy="337" r="27" fill="url(#lamp)" opacity=".58"></circle>'
  pine(293,367,55);pine(323,370,36);pine(816,363,168);pine(36,361,190)
  $('.terrain').innerHTML = scene
  const colors = ['#f9faff','#accfff','#ffe1aa','#92bcff','#ecf4ff']
  const stars = Array.from({length: 960}, (_,i)=>({
    x:rand()*1120-140,y:rand()*750-250,group:i%15
  }))
  const paths = Array.from({length:15},(_,i)=>{
    const p = document.createElementNS('http://www.w3.org/2000/svg','path')
    p.setAttribute('stroke', colors[i%5])
    p.setAttribute('stroke-width', [.65,1,1.4][Math.floor(i/5)])
    p.setAttribute('opacity', [.34,.63,.9][Math.floor(i/5)])
    $('.paths').append(p)
    return p
  })
  const range = $('input'), pad = $('.night'), knob = $('.center'), toggle = $('.skyfoot button')
  let cx=462, cy=142
  range.value = spec.minutes
  function draw() {
    const t = +range.value, deg = t*360/1436.07, a = deg*Math.PI/180
    const cos = Math.cos(a), sin = Math.sin(a)
    const groups = paths.map(()=>'')
    for(const {x,y,group} of stars) {
      const dx=x-cx, dy=y-cy, r=Math.hypot(dx,dy)
      const x1=cx+dx*cos-dy*sin, y1=cy+dx*sin+dy*cos
      const k = group>=10 && Math.round(x)%3!==0 ? group-10 : group
      groups[k]+=`M${x.toFixed(1)} ${y.toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`
    }
    paths.forEach((p,i)=>p.setAttribute('d',groups[i]))
    $('.pole').setAttribute('transform',`translate(${cx},${cy})`)
    root.dataset.position=JSON.stringify([cx,cy])
    knob.style.left=cx/8.4+'%';knob.style.top=cy/4.1+'%'
    const duration = [t>=60?Math.floor(t/60)+'h':'',t%60?t%60+'m':''].filter(Boolean).join(' ')
    $('.shot strong').textContent=duration
    $('.skyfoot span').textContent=deg.toFixed(1)+'° of rotation'
    range.setAttribute('aria-valuetext',duration)
    toggle.textContent=cx===462&&cy===142?'Move the pole ↗':'Recenter pole'
  }
  function move(x,y) {
    cx=Math.round(Math.max(70,Math.min(x,770)))
    cy=Math.round(Math.max(50,Math.min(y,230)))
    draw()
  }
  const drag=e=>{
    const rect=pad.getBoundingClientRect()
    move((e.clientX-rect.left)*840/rect.width,(e.clientY-rect.top)*410/rect.height)
  }
  knob.onpointerdown=e=>{knob.setPointerCapture(e.pointerId);drag(e)}
  knob.onpointermove=e=>{if(knob.hasPointerCapture(e.pointerId)) drag(e)}
  knob.onkeydown=e=>{
    const d={ArrowRight:[15,0],ArrowLeft:[-15,0],ArrowDown:[0,15],ArrowUp:[0,-15]}[e.key]
    if(d){e.preventDefault();move(cx+d[0],cy+d[1])}
  }
  toggle.onclick=knob.onclick=e=>{
    if(e.currentTarget===knob && e.detail) return
    if(cx===462&&cy===142) move(650,92)
    else move(462,142)
  }
  root.restorePole=move
  range.oninput=draw
  draw()
}
