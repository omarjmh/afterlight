# Afterlight

Ask “Why do star trails curve?” Move the white pole or change the exposure. Try “How far will I cycle at 16 km/h in 15 to 120 minutes?” A simple fact should still get a plain answer.

This experimental plugin for Pi Roam 1.10 adds an agent tool and an inline display in the conversation. From the unpacked plugin directory, run `pi-roam plugin check .` and use `pi-roam plugin install "$PWD"` on the running Pi. Keep the folder in place. To remove it, run `pi-roam plugin remove "$PWD"` from the same directory. No model or provider settings are included.

The agent chooses whether to show a star field, window light on a seat, or one slider with a formula and graph. The worker and browser validate data independently. A valid formula or illustration can still answer the wrong question. The room assumes unobstructed, perpendicular sunlight, a window 0.85–2.4 m above the floor and a 0.45 m seat. The sky is an illustration.

For OpenAI-compatible chat completions, the plugin stops offering Afterlight after its first call until the next user message. It leaves explicit tool choices alone. Other providers and simultaneous calls can still produce multiple cards.

Controls run locally. With session storage available, the tab remembers values and pole position by conversation and tool call, including on reload. Adjustments do not update the original prose or go back to the model. A failed call can appear in the transcript before a plain answer.
