import { readFileSync, statSync } from 'node:fs'

async function main() {
  if (process.argv.length !== 3 || ['-h', '--help'].includes(process.argv[2])) {
    console.log('Usage: node tui/cli.mjs answer.json')
    if (process.argv.length !== 3) process.exitCode = 1
    return
  }
  const { terminalScene, viewer } = await import('./viewer.mjs')
  let scene
  try {
    const path = process.argv[2]
    const file = statSync(path)
    if (!file.isFile() || file.size > 16384) throw Error()
    scene = terminalScene(JSON.parse(readFileSync(path, 'utf8')))
  } catch {
    console.error('Afterlight needs one valid sky or math scene. See tui/sky.json or tui/pendulum.json.')
    process.exitCode = 1
    return
  }
  if (!process.stdin.isTTY || !process.stdout.isTTY || process.env.TERM === 'dumb') {
    console.log(scene.summary(scene.initial))
    return
  }
  const { runApp } = await import('tui')
  const app = runApp(viewer(scene, () => app.stop()))
  process.exitCode = await app.done()
}

main().catch(error => {
  console.error(error.code === 'ERR_MODULE_NOT_FOUND'
    ? 'Install the viewer from the project root with npm ci --prefix tui --ignore-scripts --omit=optional.'
    : 'Unable to start the terminal viewer.')
  process.exitCode = 1
})
