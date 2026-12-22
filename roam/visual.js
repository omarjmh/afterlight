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

function mountRoom(host, spec) {
  const id = 'room' + (mountRoom.count = (mountRoom.count || 0) + 1)
  const panel = document.createElement('div')
  panel.id = id
  const rad = Math.PI / 180
  const sunAt = (a, r = 122) => [162 - r * Math.cos(a * rad), 143 - r * Math.sin(a * rad)]
  const control = (label, min, max, step) => `
    <label class="al-room-control">
      <span class="al-room-label">${label}<span class="al-room-value"></span></span>
      <input type="range" aria-label="${label}" min="${min}" max="${max}" step="${step}" class="al-room-range">
    </label>`
  panel.innerHTML = `
    <svg viewBox="0 0 720 324" role="img" aria-label="Side view of sunlight coming through a window. Drag the sun or sofa, or use the sliders below." class="al-room-scene">
      <defs>
        <linearGradient id="${id}sky" x2="0" y2="1">
          <stop stop-color="#779ea9"/><stop offset=".54" stop-color="#ffd8a1"/><stop offset="1" stop-color="#d38a63"/>
        </linearGradient>
        <linearGradient id="${id}wall" x2="1" y2=".45">
          <stop stop-color="#5c8984"/><stop offset=".55" stop-color="#275562"/><stop offset="1" stop-color="#172e42"/>
        </linearGradient>
        <linearGradient id="${id}light" x2="1" y2=".15">
          <stop stop-color="#fff2af" stop-opacity=".86"/><stop offset="1" stop-color="#ffc775" stop-opacity=".28"/>
        </linearGradient>
        <radialGradient id="${id}halo">
          <stop stop-color="#ffffbe"/><stop offset="1" stop-color="#ffd572" stop-opacity="0"/>
        </radialGradient>
        <clipPath id="${id}beam"><polygon data-beam/></clipPath>
        <path id="${id}leaf" d="M0 0Q-12 -20 6 -37Q16 -14 0 0"/>
      </defs>
      <rect width="162" height="324" fill="url(#${id}sky)"/>
      <path d="M0 177Q45 155 75 177L162 139V267H0" fill="#ac8882"/>
      <path d="M0 190Q33 172 77 196T162 180V310H0" fill="#6a7880"/>
      <g fill="#405862">
        <path d="M0 194L18 180L38 194V232H60V209H85V199L112 184L141 199V236H162V324H0"/>
        <path d="M8 215H32M100 230H120" stroke="#ffc479" stroke-width="8" stroke-dasharray="5 6"/>
      </g>
      <path d="M0 256Q28 224 65 269Q119 209 162 267V324H0" fill="#233c48"/>
      <path d="M${sunAt(4)} A122 122 0 0 1 ${sunAt(70)}" stroke="#fffae7" fill="none" stroke-width="2" stroke-dasharray="3 6"/>
      <g data-sun>
        <circle r="64" fill="url(#${id}halo)"/>
        <circle r="24" fill="none" stroke="#fff9da" stroke-width="1.5"/>
        <circle r="18" fill="#ffffdf"/>
      </g>
      <path data-arc stroke="#1b5956" fill="none" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      <rect data-sky width="145" height="170" fill="transparent" class="al-room-drag"/>
      <rect x="162" width="558" height="286" fill="url(#${id}wall)"/>
      <path fill="#102c3b" d="M145 0H162V55.6H145ZM145 204.4H162V324H145ZM162 274H720V286H162Z"/>
      <path fill="#b4815a" d="M141 204.4H180V211H141ZM145 49H162V55.6H145Z"/>
      <path d="M141 205H180" stroke="#fff2be" stroke-width="2"/>
      <rect x="162" y="286" width="558" height="38" fill="#493d3e"/>
      <path d="M162 294H720M162 310H720M211 294V310M415 286V294M652 294V310M504 310V324" stroke="#876955" opacity=".55"/>
      <!-- Print on the back wall -->
      <g transform="translate(470 43)">
        <rect x="4" y="5" width="94" height="104" fill="#142936" opacity=".55"/>
        <rect width="94" height="104" fill="#e4ceb0" stroke="#544132" stroke-width="4"/>
        <path fill="#d99568" d="M11 11H83V93H11Z"/>
        <circle cx="56" cy="38" r="16" fill="#fbe0a4"/>
        <path fill="#954940" d="M11 44Q29 40 47 65L83 45V93H11Z"/>
        <path fill="#36545a" d="M11 86Q39 65 56 68T83 61V93H11Z"/>
      </g>
      <!-- Brass pendant -->
      <path d="M282 0V63" stroke="#173544" stroke-width="3"/>
      <rect x="274" y="56" width="16" height="18" rx="3" fill="#ad7950"/>
      <path d="M238 99Q245 66 282 66T326 99Z" fill="#193b48"/>
      <ellipse cx="282" cy="99" rx="44" ry="5" fill="#e7b679"/>
      <path d="M273 99A9 9 0 0 0 291 99" fill="#fff2c2"/>
      <!-- A ficus at the far wall -->
      <g transform="translate(684 244)">
        <path d="M0 10Q5 -55 -12 -99M0 -12L22 -61M-3 -49L-27 -72M-8 -77L12 -105" fill="none" stroke="#95a478" stroke-width="3"/>
        ${[[-12,-96,-28],[-12,-94,-75],[12,-105,15],[0,-80,66],[-27,-72,-19],[-10,-58,-82],[22,-61,-5],[5,-25,54],[0,-20,-52]].map(([x,y,a],i) => `<use href="#${id}leaf" transform="translate(${x} ${y}) rotate(${a})" fill="${['#799b79','#3c7c71','#538c79'][i%3]}"/>`).join('')}
        <path d="M-24 0H24L17 42H-17Z" fill="#aa5945"/>
        <path d="M-24 0H-12L-8 42H-17Z" fill="#db8559"/>
        <path d="M-26 2H26" stroke="#d48860" stroke-width="7"/>
      </g>
      <g clip-path="url(#${id}beam)">
        <rect x="162" width="558" height="286" fill="url(#${id}light)"/>
        <rect x="162" y="286" width="558" height="6" fill="#ffdb85"/>
        <g fill="#fffde3" opacity=".72">
          ${Array.from({length: 120}, (_,i) => `<circle cx="${172 + (i*151)%487}" cy="${65 + (i*i*17)%211}" r="${.65+i%3*.35}"/>`).join('')}
        </g>
      </g>
      <g data-sofa class="al-room-drag">
        <ellipse cx="59" cy="286" rx="74" ry="5" fill="#1e1c28" opacity=".52"/>
        <path d="M15 267L11 286M100 268L105 286" stroke="#241d2c" stroke-width="7"/>
        <path d="M93 258L99 207Q101 196 113 199Q123 201 121 213L114 265Q113 274 101 274H12Q0 274 0 261Z" fill="#9b4434"/>
        <path d="M95 242L99 207Q101 196 113 199" stroke="#ee9562" stroke-width="4" fill="none"/>
        <path d="M97 241Q94 226 99 212L85 205Q65 219 74 241Z" fill="#ffdc96"/>
        <path d="M79 211L91 240M74 217L84 240" stroke="#dd8554" stroke-width="3"/>
        <rect x="0" y="242.8" width="96" height="17" rx="6" fill="#dd7049"/>
        <path d="M4 258H95M13 270H101" stroke="#793529" stroke-width="2" opacity=".65"/>
        <rect width="96" height="6" y="241" rx="3" fill="#933f31"/>
        <rect data-glow height="16" y="243" rx="4" fill="#ffcf66" opacity=".65"/>
        <rect data-lit height="6" y="241" rx="2" fill="#ffef94"/>
        <rect x="-4" y="184" width="128" height="106" fill="transparent" class="al-room-hit"/>
      </g>
      <path data-measure stroke="#f3d7b3" fill="none" stroke-width="1.6"/>
    </svg>
    <div class="al-room-summary">
      <strong role="status" class="al-room-status"></strong>
      <button type="button" class="al-room-toggle">Find full sun</button>
    </div>
    <div class="al-room-controls">
      ${control('Sun angle',4,70,1)}
      ${control('Sofa distance',1,4,.1)}
    </div>
    <div class="al-room-hint">Drag the sun or sofa. The teal arc marks full sun. Light enters straight on through a window 0.85–2.4 m above the floor. The 1 m seat is 45 cm high.</div>`
  host.append(panel)
  const get = selector => panel.querySelector(selector)
  const [angle, distance] = panel.querySelectorAll('input')
  angle.value = spec.angle
  distance.value = spec.distance
  const svg = get('svg')
  const button = get('button')
  const wall = 162, scale = 96
  let nextAngle
  function draw() {
    const a = angle.valueAsNumber, d = distance.valueAsNumber
    const slope = Math.tan(a * rad)
    const x = wall + scale * d
    const start = Math.max(0, .4 / slope - d)
    const end = Math.min(1, 1.95 / slope - d)
    const overlap = Math.max(0, end - start)
    const minFull = Math.atan(.4/d) / rad
    const maxFull = Math.atan(1.95/(d+1)) / rad
    nextAngle = overlap === 1 ? Math.ceil(Math.atan(1.95/d)/rad) : Math.floor(maxFull)
    get('[data-arc]').setAttribute('d', `M${sunAt(minFull,88)} A88 88 0 0 1 ${sunAt(maxFull,88)}`)
    get('[data-sun]').setAttribute('transform', `translate(${sunAt(a)})`)
    get('[data-sofa]').setAttribute('transform', `translate(${x} 0)`)
    get('[data-beam]').setAttribute('points', `162,55.6 720,${55.6+558*slope} 720,${204.4+558*slope} 162,204.4`)
    for (const key of ['[data-lit]', '[data-glow]']) {
      get(key).setAttribute('x', start * scale)
      get(key).setAttribute('width', overlap * scale)
    }
    get('[data-measure]').setAttribute('d', `M162 298v12M162 304H${x}m0 -6v12`)
    const pct = Math.round(overlap*100)
    get('strong').textContent = overlap === 0 ? 'The seat is in shade' :
      overlap === 1 ? 'The whole seat is sunlit' :
        `${pct === 0 ? '<1' : pct === 100 ? '>99' : pct}% of the seat is sunlit`
    button.textContent = overlap === 1 ? 'Find shade' : 'Find full sun'
    angle.previousElementSibling.lastElementChild.textContent = a + '°'
    distance.previousElementSibling.lastElementChild.textContent = d.toFixed(1) + ' m'
    angle.setAttribute('aria-valuetext', a + ' degrees')
    distance.setAttribute('aria-valuetext', d.toFixed(1) + ' meters')
  }
  panel.addEventListener('input', draw)
  button.onclick = () => {
    angle.value = nextAngle
    draw()
  }
  function draggable(target, sun) {
    let offset = 0
    const position = event => {
      const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse())
      return sun ? Math.atan2(143-p.y, Math.max(1,wall-p.x))/rad : (p.x-wall)/scale
    }
    target.onpointerdown = event => {
      if (event.button !== 0 || !event.isPrimary) return
      target.setPointerCapture(event.pointerId)
      const start = position(event)
      offset = sun ? 0 : distance.valueAsNumber-start
      if (sun) target.onpointermove(event)
    }
    target.onpointermove = event => {
      if (!target.hasPointerCapture(event.pointerId) || !event.isPrimary) return
      const input = sun ? angle : distance
      input.value = position(event) + offset
      draw()
    }
  }
  draggable(get('[data-sky]'), true)
  draggable(get('[data-sofa]'), false)
  draw()
}

// Stylized cross-section. Wind steers a turbulent flame texture, smoke and
// sparks together. It never estimates burn distance, time or real fire risk.
function mountWildfire(host, block) {
  const root = el('div','fire-scene',host)
  const canvas = el('canvas','',root)
  const W = canvas.width = 960, H = canvas.height = 584
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label','Illustration of wind bending flames, smoke and embers through a pine forest')
  const controls = el('div','fire-controls',root)
  function control(key,title,min,max) {
    const label = el('label','',controls)
    el('span','',label,title)
    const value = el('strong','',label)
    const slider = el('input','',label)
    slider.type = 'range'
    slider.min = min
    slider.max = max
    slider.setAttribute('data-'+key,'')
    slider.setAttribute('aria-label',title)
    slider.value = block[key]
    slider.oninput = () => {
      const v = Number(slider.value)
      const text = key === 'wind' ? v+' km/h' : !v ? 'Upright' : Math.abs(v)+'° '+(v<0?'left':'right')
      value.textContent = text
      slider.setAttribute('aria-valuetext',text)
      if (render) render()
    }
    slider.oninput()
    return slider
  }
  let render
  const direction = control('dir','Direction',-90,90)
  const speed = control('wind','Wind',0,60)
  const info = el('div','fire-info',root)
  el('span','',info,'Illustration · Drag across the flames')
  const pause = el('button','',info,'Pause')
  pause.type = 'button'
  const ctx = canvas.getContext?.('2d')
  if (!ctx) return
  let seed = 537
  const random = () => ((seed = Math.imul(1664525,seed)+1013904223 >>> 0) / 4294967296)
  const clamp = n => Math.max(0,Math.min(1,n))
  const { sin, cos, PI } = Math
  function layer(w=W,h=H) {
    const image = document.createElement('canvas')
    image.width = w
    image.height = h
    return image.getContext('2d')
  }
  function gradient(c,stops) {
    const g = c.createLinearGradient(0,0,0,H)
    for (const [y,color] of stops) g.addColorStop(y,color)
    return g
  }
  function glow(c,x,y,r,color) {
    const g = c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,'#ff640000')
    c.fillStyle = g
    c.fillRect(x-r,y-r,2*r,2*r)
  }
  // Cache the ridgelines and individually branched black spruce silhouettes.
  function pine(c,x,y,h,color) {
    const w = h*(.11+random()*.09)
    c.fillStyle = color
    c.beginPath()
    c.moveTo(x-h*.011,y)
    c.lineTo(x,y-h)
    c.lineTo(x+h*.012,y)
    c.closePath()
    for (const s of [-1,1]) {
      for (let a=.04; a<.91; a+=.021+random()*.035) {
        const by = y-h+a*h, length = w*(a+.12)*(.55+.65*random())
        c.moveTo(x,by-h*.08)
        for (let k=0;k<8;k++) {
          c.lineTo(x+s*length*k/7,by+length*(.46*k/7+random()*.22)-h*.045)
        }
        for (let k=7;k>=0;k--) {
          c.lineTo(x+s*length*k/7,by+length*(.48*k/7+random()*.36))
        }
        c.closePath()
      }
    }
    c.fill()
  }
  const back = layer(), front = layer()
  back.fillStyle = gradient(back,[[0,'#bf4831'],[.25,'#ed6536'],[.51,'#ff9144'],[.72,'#ffdfa1'],[1,'#ce3810']])
  back.fillRect(0,0,W,H)
  glow(back,175,157,202,'#ffc45a')
  back.fillStyle = '#ffe490'
  back.beginPath()
  back.arc(175,157,54,0,2*PI)
  back.fill()
  function ridge(c,height,color,step,treeSize) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(0,H)
    for (let x=0;x<=W;x+=2) c.lineTo(x,height(x)+random()*5)
    c.lineTo(W,H)
    c.fill()
    for (let x=0;x<W;x+=step*(.6+random())) pine(c,x,height(x)+6,treeSize*(.3+random()),color)
  }
  ridge(back,x=>271+52*sin(x*.005)+29*sin(x*.014), '#863039',5,28)
  ridge(back,x=>364+42*sin(x*.008-2)+19*cos(x*.017), '#5a2130',9,72)
  ridge(back,x=>420+38*sin(x*.007)-22*cos(x*.014), '#331722',19,146)
  const ground = x=>517+27*sin(x*.006-.9)+13*cos(x*.018)
  ridge(front,x=>ground(x)+31,'#230f19',22,55)
  for(const [x,h] of [[9,298],[83,347],[151,171],[218,81],[739,140],[816,214],[891,382],[955,277]]) {
    pine(front,x,ground(x)+52,h,'#1b1019')
  }
  front.fillStyle = '#190f17'
  front.fillRect(0,574,W,10)

  // Periodic, bilinearly interpolated noise. Work at half resolution and let
  // the canvas scale the turbulent layer behind the sharp foreground.
  const field = layer(W/2,H/2)
  const pixels = field.createImageData(W/2,H/2)
  const data = pixels.data
  const lattice = Float32Array.from({length:65536},random)
  function noise(x,y) {
    const i = Math.floor(x), j = Math.floor(y)
    const a = x-i, b = y-j
    const p = (i&255)+((j&255)<<8), q = ((i+1)&255)+((j&255)<<8)
    return (lattice[p]*(1-a)+lattice[q]*a)*(1-b)+
      (lattice[(p+256)&65535]*(1-a)+lattice[(q+256)&65535]*a)*b
  }
  const scale = [[240,41,3,0],[242,40,0,165],[255,60,1,238],[255,108,0,255],
    [255,165,3,255],[255,218,45,255],[255,247,129,255],[255,254,219,255]]
  const palette = new Uint8ClampedArray(256*4)
  for(let i=0;i<256;i++) {
    const n = i/255*6.999, k = Math.floor(n)
    for(let j=0;j<4;j++) palette[4*i+j] = scale[k][j]+(n-k)*(scale[k+1][j]-scale[k][j])
  }
  const sparks = Array.from({length:235},()=>({
    x:95+random()*770, age:random(), rate:.38+random()*.84, w:.6+random()*3, phase:random()*6
  }))
  const heights = Float32Array.from({length:W/2},(_,i)=>ground(2*i))
  function paint(t) {
    const wind = Number(speed.value)/60, tilt = Number(direction.value)*PI/180
    const push = sin(tilt)*wind, lean = 1.65*push
    const source = W*.5+push*113
    ctx.drawImage(back.canvas,0,0)
    glow(ctx,source,414,420,'#ffab13')
    let off = 0
    for (let y=0;y<H;y+=2) {
      const rise = 500-y
      const drift = lean*rise
      const v = y*.009+t*2.4
      for(let i=0;i<W/2;i++,off+=4) {
        const x = 2*i
        const base = x-drift
        const u = base*.014
        const swirl = noise(u*.53,v*.67)-.5
        const a = noise(u+swirl*3.7,v)
        const b = noise(u*2.3+swirl*6,v*2.1+swirl)
        const c = noise(u*4.7+3*a,v*4.4+swirl*2)
        const body = (base-source)/445
        const fuel = clamp(1-body*body)*(.81+.17*sin(base*.034)+.09*sin(base*.071))
        const height = (heights[i]-y)/(98+fuel*310)*(1+.47*Math.abs(push))
        const heat = .49+fuel*.32+swirl*.39+(a-.5)*.7+(b-.5)*.39+(c-.5)*.23-height
        if(heat>0) {
          const p = 4*Math.min(255,Math.floor(heat*251))
          data[off]=palette[p]
          data[off+1]=palette[p+1]
          data[off+2]=palette[p+2]
          data[off+3]=palette[p+3]
        } else {
          const center = (x-source-drift*.7)/330
          const cloud = noise((x-drift*.7)*.01+swirl,y*.012+t*.96)*.68+swirl*.23+a*.20+b*.12
          const opacity = clamp((cloud+.025-center*center*.83)*2.4)*clamp(rise/282)
          const light = clamp(.04+(1-cloud)*.53+y/425)
          data[off]=20+102*light
          data[off+1]=17+33*light
          data[off+2]=31+17*light
          data[off+3]=opacity*253
        }
      }
    }
    field.putImageData(pixels,0,0)
    ctx.drawImage(field.canvas,0,0,W,H)
    ctx.drawImage(front.canvas,0,0)
    ctx.lineCap='round'
    for (const s of sparks) {
      const f = (s.age+t*s.rate)%1
      const h = f*(330+195*s.rate)
      const x = s.x+lean*h*1.17+sin(7*f+s.phase)*(15+22*f)
      const y = ground(s.x)+8-h
      ctx.globalAlpha = Math.min(1,(1-f)*3)
      ctx.lineWidth = s.w
      ctx.strokeStyle = s.w>2.2 ? '#ffeb87' : '#ff8b24'
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(x-(lean*1.17+.27*cos(7*f+s.phase))*s.w*3,y+s.w*3)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  let time = 0, previous = 0, frame = 0
  let stopped = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let visible = true
  function tick(now) {
    frame = 0
    if (!canvas.isConnected || stopped || !visible) return
    if (now-previous >= 30) {
      time += Math.min(80,now-previous)/1000
      previous = now
      paint(time)
    }
    frame = requestAnimationFrame(tick)
  }
  function schedule() {
    pause.textContent = stopped ? 'Play' : 'Pause'
    if (!frame && !stopped && visible) frame = requestAnimationFrame(tick)
  }
  pause.onclick = () => { stopped = !stopped; schedule() }
  render = () => paint(time)
  render()
  schedule()
  if (typeof IntersectionObserver !== 'undefined') {
    new IntersectionObserver(entries=>{
      visible = entries[0].isIntersecting
      schedule()
    }).observe(canvas)
  }
  function steer(event) {
    const box = canvas.getBoundingClientRect()
    direction.value = Math.round(clamp((event.clientX-box.left)/box.width)*180-90)
    direction.dispatchEvent(new Event('input',{bubbles:true}))
  }
  canvas.onpointerdown = event=>{
    if(!event.isPrimary || event.button!==0) return
    canvas.setPointerCapture(event.pointerId)
    steer(event)
  }
  canvas.onpointermove = event=>{
    if(canvas.hasPointerCapture(event.pointerId)) steer(event)
  }
}

function calc(expr, vars) {
  if (typeof expr === 'number') return expr
  if (typeof expr === 'string') return vars[expr]
  const [op,left,right] = expr
  const a = calc(left, vars)
  if (op === 'sqrt') return Math.sqrt(a)
  if (op === 'floor') return Math.floor(a)
  const b = calc(right, vars)
  switch(op) {
    case '+': return a+b
    case '-': return a-b
    case '*': return a*b
    case '/': return a/b
    case '^': return a**b
  }
}

function format(value, unit, digits) {
  if(!Number.isFinite(value)) return 'Unavailable'
  const n = value.toLocaleString('en-US',{
    minimumFractionDigits: digits ?? 0, maximumFractionDigits: digits ?? 6
  })
  return unit==='$' ? n.replace(/^(-?)/,'$1$') : n+(unit?' '+unit:'')
}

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

export {answer,restore}
export const styles="*{box-sizing:border-box}\nbody{background:#faf9f6;color:#192331;font:17px/1.54 system-ui,sans-serif;margin:0 auto;width:min(720px,91%);padding:clamp(15px,5vh,52px) 0 70px;overflow-wrap:anywhere}\nbutton,select,input{font:inherit;color:inherit;cursor:pointer}\nbutton{border:0;background:none;padding:0}\nbutton:hover{text-decoration:underline;text-underline-offset:4px}\n:focus-visible{outline:3px solid #4486ee;outline-offset:3px}\nheader,nav,.line,.ticks,.skyfoot{display:flex;justify-content:space-between;align-items:center;gap:10px}\nheader{border-bottom:1px solid #d8d9d6;padding-bottom:14px;font-size:13px}\n.brand{display:flex;align-items:center;gap:8px;font-weight:650;letter-spacing:-.3px;white-space:nowrap}\n.brand svg{width:25px;height:25px}\nnav{max-width:68%;font-size:13px;font-weight:520}\nselect{min-width:0;max-width:100%;text-overflow:ellipsis;border:1px solid #d8d9d6;border-radius:9px;padding:8px 10px;background:#fff}\nh1{font:normal clamp(29px,4.5vw,43px)/1.11 Georgia,serif;letter-spacing:-.035em;margin:clamp(22px,5vh,42px) 0 13px;text-wrap:balance}\np{margin:0 0 22px;white-space:pre-line;text-wrap:pretty}\n.sky{background:#101c35;border-radius:20px;overflow:hidden;color:white;font-variant-numeric:tabular-nums}\n.night{position:relative;isolation:isolate;user-select:none}\n.night svg,.plot svg{display:block;width:100%}\n.shot{position:absolute;left:3%;top:6%;pointer-events:none;text-shadow:0 1px 7px #030c25}\n.shot span{font-size:11px;letter-spacing:1.4px;text-transform:uppercase;display:block}\n.shot strong{font-weight:500;font-size:clamp(20px,4vw,30px)}\n.center{position:absolute;width:46px;height:46px;transform:translate(-50%,-50%);cursor:grab;border-radius:50%;touch-action:none}\n.center:hover,.center:focus-visible{box-shadow:0 0 24px #cde2ff88 inset}\n.center:active{cursor:grabbing}\n.exposure{padding:0 4%}\ninput[type=range]{display:block;margin:0;width:100%;height:44px;accent-color:#2756c8}\n.exposure input{accent-color:#ffcf90;cursor:ew-resize}\n.ticks{font-size:12px;color:#536077;text-align:center}\n.exposure .ticks{color:#bbc9dd;margin-top:-4px}\n.skyfoot{padding:13px 4% 18px;font-size:14px}\n.skyfoot button{color:#ffdcac;min-height:38px}\n.variable{display:block;margin-top:16px;font-weight:550;font-size:15px}\n.line,.number,output{font-variant-numeric:tabular-nums}\n.number{color:#2150ae}\n.results{display:flex;flex-wrap:wrap;gap:16px;padding:18px 0;border-block:1px solid #d8d9d6;margin:6px 0 18px}\n.result{flex:1 0 min(145px,100%);max-width:100%;display:flex;flex-direction:column;justify-content:space-between;gap:3px;font-size:13px;color:#536077}\noutput{display:block;font-size:clamp(25px,5vw,36px);letter-spacing:-.04em;font-weight:520;color:#1748b3}\n.plot{margin:15px 0 25px}\nfooter{font-size:13px;color:#4d5c72;display:flex;align-items:center;gap:16px;margin-top:28px;border-top:1px solid #dededb;padding-top:12px}\nfooter button,nav button{min-height:40px}\n#count{margin-right:auto;font-variant-numeric:tabular-nums}\n@media(max-width:540px){body{font-size:16px}.skyfoot{font-size:13px}.shot span{font-size:9px}.shot{top:4%}.ticks{font-size:11px}footer{gap:12px}nav{gap:6px}header{gap:8px}.brand{font-size:12px}}\n.al-room-control{display:block;min-width:0;font-size:13px;font-weight:550}\n.al-room-label{display:flex;justify-content:space-between;gap:5px;flex-wrap:wrap}\n.al-room-value{font-variant-numeric:tabular-nums}\ninput[type=range].al-room-range{display:block;cursor:pointer;margin:0;width:100%;height:44px;accent-color:#21615e}\n.al-room-scene{width:100%;display:block;border-radius:15px;user-select:none;touch-action:none}\n.al-room-drag{cursor:grab;touch-action:none}\n.al-room-hit{touch-action:none}\n.al-room-summary{display:flex;gap:8px;align-items:center;justify-content:space-between;margin:12px 0 14px}\n.al-room-status{font-size:15px;line-height:1.3;font-variant-numeric:tabular-nums}\n.al-room-toggle{font-size:13px;font-weight:550;border:0;white-space:nowrap;background:#e0eeea;color:#164c4a;border-radius:25px;padding:10px 14px;min-height:44px}\n.al-room-controls{display:grid;grid-template-columns:1fr 1fr;gap:5%}\n.al-room-hint{font-size:12px;line-height:1.5;opacity:.75}\n.fire-scene {\n  background:#fffaf0;color:#281714;border-radius:20px;overflow:hidden;\n  border:2px solid #fa833b;box-shadow:0 3px 14px #9f390d14;\n  font:500 15px/1.3 system-ui,sans-serif;position:relative;\n}\n.fire-scene canvas{display:block;width:100%;height:auto;cursor:ew-resize;touch-action:none}\n.fire-controls{display:grid;grid-template-columns:1fr 1fr;gap:6%;padding:16px 4% 5px}\n.fire-controls label{min-width:0;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 6px}\n.fire-controls strong{color:#b5320a;font-variant-numeric:tabular-nums;white-space:nowrap}\n.fire-controls input[type=range]{accent-color:#d13b0d;cursor:ew-resize;touch-action:pan-y}\n.fire-info{padding:0 4% 10px;display:flex;align-items:center;justify-content:space-between;color:#744639;font-size:12px;gap:10px}\n.fire-info button{color:#81351c;min-height:34px;font-weight:650}\n@media(max-width:510px){.fire-controls{font-size:13px;gap:5%}.fire-info{font-size:11px}}\n\n:host{display:block;width:100%;max-width:100%;min-width:0}\n.afterlight{font:15px/1.45 system-ui,sans-serif;max-width:720px;min-width:0;margin:10px 0 14px;overflow-wrap:anywhere;color:#192331;color-scheme:light}\n.afterlight:not(:has(.sky,.fire-scene)){background:#faf9f6;border-radius:18px;border:1px solid #dededb;padding:clamp(12px,3%,22px)}\n.variable:first-child{margin-top:0}\n.plot:last-child,.results:last-child{margin-bottom:0}\n.results:last-child{border-bottom:0;padding-bottom:0}\ninput[type=range]:focus-visible{outline-offset:-4px;border-radius:10px}\n"
