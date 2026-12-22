# Afterlight

[Try the live gallery](https://omarjmh.github.io/afterlight/) or open **Afterlight.html** in your browser. Try changing the exposure from a few minutes to three hours, then drag the white pole across the sky. Choose **Save answer** to give someone a single offline page that opens with your settings.

[Try the wildfire](https://omarjmh.github.io/afterlight/#wildfire) or pick **Wildfire** in the offline gallery. Drag across the flames to turn the wind, then try the speed slider. **Pause** stops the animation while leaving the controls active. The illustration starts paused when the browser requests reduced motion. It cannot predict real fires.

## Choose how to use it

| Where | First step | What appears |
|---|---|---|
| Browser | Open Afterlight.html | 21 offline examples, including text-only answers |
| Pi Roam 1.10 | [Use the Git URL in the CLI or Add plugin, or install an extracted ZIP](roam/README.md) | An inline wildfire, sky, sunlit room or graph |
| Pi CLI 1.9.1 | From this folder run `pi -e "$PWD/pi-extension/index.ts"` | A chart in chat. Type **/explore** and use arrow keys. Esc returns to chat. |
| Codex, Claude Code, OpenCode, Pi, DeepSeek Harness | Install the skill below | An HTML file you can open locally |
| An MCP Apps client that can launch local servers | [Connect the local server](mcp/README.md) | A card in compatible hosts. Other clients receive a text summary. |
| Standalone terminal | [Run the Vercel TUI viewer](tui/README.md) | A wildfire, star field or graph with keyboard and mouse controls |

Use **Node.js 24** for the agent integrations. Keep the unpacked folder together, outside node_modules. No model, provider credentials or hosted service are included. An existing agent uses its configured model and normal billing. Pick one integration per host to avoid competing tools.

## Install the portable skill

Unpack **intelligent-ui.zip** into a skills directory. From the kit, you can instead copy this whole folder there under the name **intelligent-ui**. Use a new folder and keep SKILL.md at its root. Restart your agent after installation.

| Client | Skills directory | Start an answer |
|---|---|---|
| Codex CLI | `~/.agents/skills/` | `$intelligent-ui Why do star trails curve?` |
| Claude Code | `~/.claude/skills/` | `/intelligent-ui Why do star trails curve?` |
| Pi CLI | `~/.pi/agent/skills/` | `/skill:intelligent-ui Why do star trails curve?` |
| OpenCode or DeepSeek Harness with filesystem skills | `.agents/skills/` in your project | Ask the agent to use the intelligent-ui skill |

An agent needs permission to create files and run Node to make the HTML. Remove the installed skill folder to uninstall. Plain questions should get plain answers. Agent choice can vary, and a valid graph can still reflect an incorrect assumption.

## Try the same data two ways

From the unpacked kit, use a fresh output file. The HTML works offline. The terminal command needs a one-time package install.

```sh
node build.mjs --scene tui/pendulum.json > pendulum.html
npm ci --prefix tui --ignore-scripts --omit=optional
node tui/cli.mjs tui/pendulum.json
# Press q to quit, then open the sky.
node tui/cli.mjs tui/sky.json
```

The length starts at one metre. Move it to four and the period doubles. Both renderers use the same data and formula. The terminal viewer prints one plain line if redirected.

## What we tested

On Linux we verified plugin installation and removal on Pi Roam 1.10.0 (build 202612211633), model-selected interactions with local Qwen, Pi CLI keyboard controls, the standalone terminal viewer and a sandboxed Chromium iframe using the official MCP Apps bridge. Codex CLI and Claude Code exercised the skill and MCP text path with synthetic providers. OpenCode discovered the skill and called the server. DeepSeek's filesystem skill registry loaded the skill. We did not test a full DeepSeek session, a native macOS installation or inline display in commercial desktop chat clients. This local server does not provide a remote endpoint for hosted chat.

See the [Pi extension](pi-extension/README.md), [terminal viewer](tui/README.md) and [MCP server](mcp/README.md) for checks, controls and limitations.
