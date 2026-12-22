# Afterlight in Pi CLI

From the unpacked project root, load the extension for one interactive Pi session with a configured model.

```sh
pi -e "$PWD/pi-extension/index.ts"
```

Keep the folder together. Pi supplies the terminal components and the extension imports the shared Afterlight core. Use this extension alone if an MCP server also exposes a tool named `afterlight`.

Try “How does a pendulum's length change its period?” The model can call Afterlight to put a chart in the conversation. Simple calculations should get prose. Tool selection and the accuracy of the chosen formula depend on the model.

Run **/explore** to adjust the latest successful chart on your current branch. Use **←** and **→** to move, **Home** and **End** for the limits, **r** to reset, and **Esc** to return to typing. The preview keeps its original value. Your changes stay local and last until you close the explorer. The extension handles a single numerical relationship. Open the HTML gallery for star trails and sunlight.

## Offline check

With Pi CLI 1.9.1, Node 24, Python 3 and pexpect available on Linux, run the following from the project root.

```sh
python3 pi-extension/test/pty_test.py
```

This starts Pi in an isolated temporary home with a synthetic provider. It exercises rendering, keyboard input, resize, exit, a follow-up prompt and rejected inputs. The fixture belongs only in this test.
