# Afterlight

Interactive answers for AI agents. Change the exposure on an illustrated night sky, move a sofa into the sun, or see why a longer pendulum swings more slowly.

**[Download the offline gallery](https://github.com/omarjmh/afterlight/releases/download/v0.1.0/Afterlight.html)** · [Install in an agent](QUICKSTART.md) · [All downloads](https://github.com/omarjmh/afterlight/releases/tag/v0.1.0)

![Adjusting the exposure and moving the celestial pole changes the length and center of the star trails.](docs/star-trails.gif)

Open the downloaded HTML in a browser. Drag the white pole, then choose **Save answer** to share just that scene with your settings. The gallery includes 20 examples and works offline.

## Pick a starting point

| I want to… | Start here |
|---|---|
| See controls in a Pi Roam conversation | [Download the plugin](https://github.com/omarjmh/afterlight/releases/download/v0.1.0/afterlight-roam.zip) and [install the unpacked folder](roam/README.md) |
| Generate interactive HTML in Codex, Claude Code, Pi or OpenCode | [Download the portable skill](https://github.com/omarjmh/afterlight/releases/download/v0.1.0/intelligent-ui.zip) and [choose a skills directory](QUICKSTART.md#install-the-portable-skill) |
| Adjust a chart in Pi CLI | [Load the extension](pi-extension/README.md) and type `/explore` |
| Connect a local MCP client | [Start the stdio server](mcp/README.md). Compatible MCP Apps hosts can show a card. Text clients get a summary. |
| Build an integration | [Download the kit](https://github.com/omarjmh/afterlight/releases/download/v0.1.0/afterlight-kit.zip) with source, tests and examples |

## One example, two renderers

From the unpacked kit or a clone, use Node.js 24 to turn [the pendulum example](tui/pendulum.json) into an offline page.

```sh
node build.mjs --scene tui/pendulum.json > pendulum.html
```

Or explore the same data in a [standalone terminal viewer](tui/README.md) built with Vercel TUI.

```sh
npm ci --prefix tui --ignore-scripts --omit=optional
node tui/cli.mjs tui/pendulum.json
```

Press **End** to move from one metre to four. The period doubles. Press **Esc** to quit.

## How it works

The model supplies a small data object. Afterlight validates the fields, parses a limited arithmetic language and renders the controls locally. Moving a slider makes no model request. Agents use their configured providers. A simple fact can stay plain text.

This is a **developer preview**. Models can skip a useful card or choose an incorrect formula. The sky and room are illustrations. Native controls vary by host. The [verification notes](QUICKSTART.md#what-we-tested) explain which checks used a real model and which used fixtures.

## Build and test

Use Python 3 and Node.js 24. Running `python3 package.py` rebuilds the gallery and the three ZIPs. To run the core tests, install the DOM test dependency in a disposable checkout.

```sh
npm install --no-save --package-lock=false --ignore-scripts linkedom@0.16.11
node --test --test-isolation=none tests/*.test.mjs
```

Set `PI_CLI` to the Pi executable and `PLAYWRIGHT` to a Playwright package with Chromium installed to include the optional integration tests. The [Pi](pi-extension/README.md), [MCP](mcp/README.md) and [terminal](tui/README.md) guides cover the remaining checks.

[MIT license](LICENSE)
