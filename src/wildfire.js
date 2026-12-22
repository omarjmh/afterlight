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
