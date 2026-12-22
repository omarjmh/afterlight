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
