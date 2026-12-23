import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { runInContext, createContext } from 'node:vm'
import { validator } from '../validate.mjs'

const {parseHTML} = createRequire(import.meta.url)(process.env.LINKEDOM || 'linkedom')
const html=readFileSync(new URL('../Afterlight.html',import.meta.url),'utf8')
function page(source=html) {
  const {document,HTMLInputElement,Event}=parseHTML(source)
  if (!('valueAsNumber' in HTMLInputElement.prototype)) {
    Object.defineProperty(HTMLInputElement.prototype,'valueAsNumber',{get(){return Number(this.value)}})
  }
  let tick
  const ctx=createContext({document,Event,setTimeout:fn=>{tick=fn;return 1},clearTimeout:()=>tick=null})
  const run=code=>runInContext(code,ctx)
  for(const script of document.querySelectorAll('script')) run(script.textContent)
  const $=selector=>document.querySelector(selector)
  function slide(n, i=0) {
    const s=document.querySelectorAll('main input')[i]
    s.value=String(n)
    s.dispatchEvent(new Event('input',{bubbles:true}))
  }
  return {run,$,slide,next:()=>tick()}
}

test('all first answers validate and reopen offline as single answers',()=>{
  const {run,$}=page()
  for(let i=0;i<21;i++){
    const raw=readFileSync(new URL('../examples/'+String(i+1).padStart(2,'0')+'.jsonl',import.meta.url),'utf8')
    const blocks=raw.trim().split('\n').map(validator())
    run('show('+i+')')
    assert.equal($('main h1').textContent,blocks[0].text)
    assert.equal($('main p').textContent,blocks[1].text)
    assert.doesNotMatch($('main').innerHTML,/NaN|undefined|Infinity/)
    const copy=page(run('snapshot()'))
    assert.equal(copy.$('main').textContent,$('main').textContent)
    assert.equal(copy.$('nav'),null)
    assert.equal(copy.$('script[src],link,img'),null)
  }
})

test('offline export resets head title so markup in a question cannot break out',()=>{
  const {run}=page()
  const payload='</title><b id="injected">M</b>'
  run(`examples[0][0].text=${JSON.stringify(payload)};show(0)`)
  const exported=run('snapshot()')
  assert.doesNotMatch(exported.slice(0,exported.indexOf('<body>')),/<b id="injected">/i)
  const copy=page(exported)
  assert.equal(copy.$('#injected'),null)
  assert.equal(copy.$('main h1').textContent,payload)
})

test('a late plot and value honor an earlier edit without remounting the slider',()=>{
  const {run,$,slide,next}=page()
  run('show(8,true)')
  next();next()
  const node=$('input')
  slide(10)
  assert.equal($('output'),null)
  next()
  assert.equal($('output').textContent,'100.00 cm²')
  $('#replay').onclick()
  assert.equal($('input'),node)
  assert.equal(Number($('input').value),10)
  assert.match($('.plot svg').getAttribute('aria-label'),/100.000/)
  slide(7)
  assert.equal($('output').textContent,'49.00 cm²')
  assert.equal(page(run('snapshot()')).$('output').textContent,'49.00 cm²')
})

test('star exposure and pole change the arcs, survive export and reset on demand',()=>{
  const {run,$,slide}=page()
  const paths=()=>$('.paths').innerHTML
  const original=paths()
  slide(360)
  assert.notEqual(paths(),original)
  assert.match($('.skyfoot span').textContent,/90.2°/)
  const long=paths()
  $('.skyfoot button').onclick({currentTarget:$('.skyfoot button')})
  assert.notEqual(paths(),long)
  assert.equal(page(run('snapshot()')).$('.paths').innerHTML,paths())
  $('.skyfoot button').onclick({currentTarget:$('.skyfoot button')})
  assert.equal(paths(),long)
})

test('seat illumination and full-sun button at every distance',()=>{
  const {run,$,slide}=page()
  run('show(2)')
  assert.equal($('strong').textContent,'67% of the seat is sunlit')
  for(let step=10;step<=40;step++){
    slide(step/10,1); slide(70)
    $('main button').onclick()
    assert.equal($('strong').textContent,'The whole seat is sunlit')
    $('main button').onclick()
    assert.equal($('strong').textContent,'The seat is in shade')
  }
  slide(28);slide(3,1)
  assert.equal(page(run('snapshot()')).$('strong').textContent,'67% of the seat is sunlit')
})

test('arithmetic at changed inputs',()=>{
  const {run,$,slide}=page()
  for (const [i,v,expected] of [[5,3,'800'],[6,3.5,'245 km'],[7,20,'$160'],[9,8,'$14.40'],[16,4,'4.01 s'],[17,100,'50.0 cm'],[18,20,'1,200 L'],[19,13,'74']]) {
    run('show('+i+')');slide(v)
    assert.equal($('output').textContent,expected)
  }
})

test('reject unsupported, repeated, undefined and out-of-range blocks',()=>{
  const send=validator()
  const range={type:'range',min:0,max:10,step:1,value:1,id:'x',label:'Qty',unit:''}
  send('{"type":"question","text":"Example"}');send('{"type":"text","text":"Demo"}')
  send(JSON.stringify(range))
  for(const block of [range,{...range,id:'y',step:0},{...range,id:'y',value:11},{type:'sky',minutes:2},
    {type:'plot',label:'A',x:'x',expr:['*','x','y']},{type:'script'}, {type:'question',text:'Again'}]) {
    assert.throws(()=>send(JSON.stringify(block)))
  }
})
