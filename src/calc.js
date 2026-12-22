export function calc(expr, vars) {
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

export function format(value, unit, digits) {
  if(!Number.isFinite(value)) return 'Unavailable'
  const n = value.toLocaleString('en-US',{
    minimumFractionDigits: digits ?? 0, maximumFractionDigits: digits ?? 6
  })
  return unit==='$' ? n.replace(/^(-?)/,'$1$') : n+(unit?' '+unit:'')
}
