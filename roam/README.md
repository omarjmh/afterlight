# Afterlight

Ask “How does wind change a wildfire?” Drag across the flames to reverse the wind. Ask “Why do star trails curve?” Move the white pole or change the exposure. Try “How far will I cycle at 16 km/h in 15 to 120 minutes?” A simple fact should still get a plain answer.

## Install on Pi Roam

```sh
pi-roam plugin install https://github.com/omarjmh/afterlight
```

Or open **Plugins → Add plugin**, paste `https://github.com/omarjmh/afterlight`, select **Look up** and review the source before choosing **Install**. Start Pi Roam before installing. Both methods need Git, Node.js and npm on the server’s PATH.

Use one installation method. If you installed from a folder, remove that source before installing from Git. Plugins can access Pi data. Review the trust prompt and confirm only if you trust the plugin.

Check `pi-roam plugin list` for `afterlight.answers` marked `on`. Start a new conversation and ask the wildfire question above. To uninstall, run `pi-roam plugin remove https://github.com/omarjmh/afterlight`.

### From a ZIP

Use this path if Pi cannot find npm or reach the npm registry. The plugin runs from the extracted folder.

1. Start Pi Roam. [Download afterlight-roam.zip](https://github.com/omarjmh/afterlight/releases/latest/download/afterlight-roam.zip) and extract it on the machine running Pi. Keep the extracted `afterlight` folder in a permanent location.
2. Open a terminal **inside that folder** and run `pi-roam plugin install "$PWD"`. Confirm when prompted.
3. Check `pi-roam plugin list` for `afterlight.answers` marked `on`. Start a new conversation and ask the star trails question above.

To uninstall, run `pi-roam plugin remove "$PWD"` from the same folder before deleting it. The ZIP includes the generated renderer files. If building from a checkout, run `node prepare-roam.mjs ../afterlight-plugin` at the repository root and install from the resulting folder. The Git install uses the root `plugin.json`, `plugin.ts`, `worker.ts` and `web.tsx` with the checked-in renderer in `roam/visual.js`. After changing shared code, run `python3 package.py` to rebuild the renderer and standalone ZIP. Only the standalone ZIP or prepared folder can be moved independently of the checkout. No model or provider settings are included.

The agent chooses whether to show a wildfire, star field, window light on a seat, or one slider with a formula and graph. The worker and browser validate data independently. A valid formula or illustration can still answer the wrong question. The room assumes unobstructed, perpendicular sunlight, a window 0.85–2.4 m above the floor and a 0.45 m seat. The sky and wildfire are illustrations. The wildfire uses a wind speed of 0–60 km/h and a signed tilt of −90° to 90° from vertical. It cannot predict real fires.

For OpenAI-compatible chat completions, the plugin stops offering Afterlight after its first call until the next user message. It leaves explicit tool choices alone. Other providers and simultaneous calls can still produce multiple cards.

Controls run locally. With session storage available, the tab remembers values and pole position by conversation and tool call, including on reload. Adjustments do not update the original prose or go back to the model. A failed call can appear in the transcript before a plain answer.
