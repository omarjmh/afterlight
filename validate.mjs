// Validate before any data crosses into the page. Consume full lines only.
function check(condition) {
  if (!condition) throw Error('Unsupported answer block')
}
const label = s => typeof s === 'string' && s.trim().length > 0 && s.length <= 60
const num = n => Number.isFinite(n) && Math.abs(n) <= 1e9
const grid = (v, min, max, step) =>
  num(v) && v >= min && v <= max &&
  Math.abs((v-min)/step - Math.round((v-min)/step)) < 1e-6

function expression(e, vars, depth=0) {
  check(depth <= 8)
  if (num(e) || (typeof e === 'string' && vars.has(e))) return
  check(Array.isArray(e))
  const [op,a,b] = e
  check(e.length === 2 ? ['sqrt','floor'].includes(op) :
    e.length === 3 && ['+','-','*','/','^'].includes(op))
  expression(a,vars,depth+1)
  if(e.length === 3) expression(b,vars,depth+1)
}

export function validator({embedded=false}={}) {
  let count=embedded?2:0, scene=false, plot=false, values=0
  const vars = new Set()
  return raw => {
    check(raw.length < 4096 && count < 16)
    const b = JSON.parse(raw)
    check(b && typeof b === 'object' && !Array.isArray(b))
    const { type, text, id, min, max, step, value, unit, digits, expr, x } = b
    if(count===0) check(type==='question')
    if(count===1) check(type==='text')
    if(type==='text'||type==='question') {
      check(type!=='question'||count===0)
      check(typeof text==='string' && text.trim() && text.length<=500)
    } else if(type==='room'||type==='sky'||type==='wildfire') {
      check(!scene && !vars.size)
      if(type==='room') check(grid(b.angle,4,70,1) && grid(b.distance,1,4,.1))
      else if(type==='sky') check(grid(b.minutes,1,360,1))
      else {
        check(Object.keys(b).every(key=>['type','wind','dir'].includes(key)))
        if(b.wind===undefined) b.wind=25
        if(b.dir===undefined) b.dir=45
        check(Number.isInteger(b.wind) && b.wind>=0 && b.wind<=60)
        check(Number.isInteger(b.dir) && b.dir>=-90 && b.dir<=90)
      }
      scene=true
    } else {
      check(!scene && label(b.label))
      if(type!=='plot') check(typeof unit==='string' && unit.length<=24)
      if(type==='range') {
        check(['x','y'].includes(id) && !vars.has(id))
        check([min,max,step].every(num) && min<max && step>0 && (max-min)/step>=0.999999999999 &&
          (max-min)/step<=1000.000001 && grid(value,min,max,step))
        vars.add(id)
      } else {
        expression(expr,vars)
        if(type==='value') {
          check(vars.size && values<4 && grid(digits,0,3,1))
          values++
        } else {
          check(type==='plot' && !plot && vars.has(x))
          plot=true
        }
      }
    }
    count++
    return b
  }
}
