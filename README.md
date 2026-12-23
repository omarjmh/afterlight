# Afterlight

**[Steer a wildfire](https://omarjmh.github.io/afterlight/#wildfire)** · **[Drag the stars in your browser](https://omarjmh.github.io/afterlight/)** · **[Try a formula](https://omarjmh.github.io/afterlight/#pendulum)** · [Install in an agent](QUICKSTART.md)

Afterlight turns a small JSON tool call into an interactive answer. The model describes the scene once. A local renderer draws it and handles every drag and keystroke, so adjusting a slider costs zero extra model calls or tokens.

[Drag across the fire](https://omarjmh.github.io/afterlight/#wildfire) to reverse the wind. The flames, smoke and embers turn together. The illustration cannot predict a real fire. **Pi Roam** and the standalone **Vercel TUI** viewer both accept this request.

```json
{"scene":"wildfire","wind":25}
```

## Pi Roam

```sh
pi-roam plugin install https://github.com/omarjmh/afterlight
```

Or open **Plugins → Add plugin**, paste `https://github.com/omarjmh/afterlight`, choose **Look up**, review the source and select **Install**.

Start Pi Roam before installing. Both paths need Git, Node.js and npm on the Pi machine. If npm cannot reach its registry, use the [ZIP fallback](roam/README.md#from-a-zip). Plugins can access Pi data. Review the trust prompt and confirm only if you trust the source. Start a new chat and ask “How does wind change a wildfire?” See [ZIP fallback and removal](roam/README.md).

## More examples

For star trails, change the scene and set the exposure in minutes.

```json
{"scene":"sky","minutes":90}
```

![Adjusting the exposure and moving the celestial pole changes the length and center of the star trails.](docs/star-trails.gif)

For a graph, the model supplies a formula, labels and a slider range. Try `2*pi*sqrt(x/9.81)` for a pendulum, then change it to `x^2`. The sandboxed arithmetic parser accepts numbers, `x`, `pi`, `sqrt`, parentheses and `+ - * / ^`. It builds an expression tree and never uses `eval`. Each new renderer can serve every integration that supports its scene.

On the [live site](https://omarjmh.github.io/afterlight/#pendulum), select **Try a formula**, edit the expression and choose **Plot**. **Copy link** includes the formula and current slider value in the URL fragment. Anyone with that link can read the data. **Save answer** exports one interactive offline page. The [offline gallery](https://github.com/omarjmh/afterlight/releases/latest/download/Afterlight.html) contains 21 examples.

## Pick a starting point

| I want to… | Start here |
|---|---|
| See controls in a Pi Roam conversation | [Install from GitHub](#pi-roam) or use the [standalone ZIP](roam/README.md#from-a-zip) |
| Move the celestial pole in a terminal | [Open the Vercel TUI viewer](tui/README.md) and use W, A, S and D |
| Generate interactive HTML in Codex, Claude Code, Pi or OpenCode | [Download the portable skill](https://github.com/omarjmh/afterlight/releases/latest/download/intelligent-ui.zip) and [choose a skills directory](QUICKSTART.md#install-the-portable-skill) |
| Adjust a chart in Pi CLI | [Load the extension](pi-extension/README.md) and type `/explore` |
| Connect a local MCP client | [Start the stdio server](mcp/README.md). Compatible MCP Apps hosts can show a card. Text clients get a summary. |
| Build an integration | [Download the kit](https://github.com/omarjmh/afterlight/releases/latest/download/afterlight-kit.zip) with source, tests and examples |

## One example, two renderers

From the unpacked kit or a clone, use Node.js 24 to turn [the pendulum example](tui/pendulum.json) into an offline page.

```sh
node build.mjs --scene tui/pendulum.json > pendulum.html
```

Or explore the same data in a [standalone terminal viewer](tui/README.md) built with Vercel TUI.

```sh
npm ci --prefix tui --ignore-scripts --omit=optional
node tui/cli.mjs tui/wildfire.json
# Press q to quit before opening the graph.
node tui/cli.mjs tui/pendulum.json
```

On the graph, press **End** to move from one metre to four. The period doubles. Press **Esc** to quit.

## How it works

Agents use their configured providers, including local models such as Qwen. Afterlight validates each scene before rendering. A simple fact can stay plain text.

This is a **developer preview**. Models can skip a useful card or choose an incorrect formula. The sky, room and fire are illustrations. Native controls vary by host. The [verification notes](QUICKSTART.md#what-we-tested) explain which checks used a real model and which used fixtures.

## Build and test

Use Python 3 and Node.js 24. Running `python3 package.py` rebuilds the gallery, the Git plugin bundle in `roam/visual.js` and the three ZIPs. To run the core tests, install the DOM test dependency in a disposable checkout.

```sh
npm install --no-save --package-lock=false --ignore-scripts --omit=dev --legacy-peer-deps linkedom@0.16.11
node --test --test-isolation=none tests/*.test.mjs
```

Set `PI_CLI` to the Pi executable and `PLAYWRIGHT` to a Playwright package with Chromium installed to include the optional integration tests. The [Pi](pi-extension/README.md), [MCP](mcp/README.md) and [terminal](tui/README.md) guides cover the remaining checks.

The GitHub Pages site adds link sharing to the gallery. From a checkout, rebuild it with `npm ci --prefix mcp` and `node site/build.mjs`. With Playwright available, run `node --test site/site.test.mjs`. GitHub Pages serves `docs/` on `main`. A custom link uses `#spec=` followed by `encodeURIComponent(JSON.stringify(spec))` for a [math scene](tui/pendulum.json).

[MIT license](LICENSE)
