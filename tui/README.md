# Afterlight in a terminal

Explore a single numerical relationship with a slider and a live graph. This standalone Vercel TUI viewer uses the same validated math scene as the web renderer. It runs in its own terminal screen and returns to the shell when you quit.

Use Node 24 or later. Keep the project together so the viewer can load the shared engine. From the project root, run

```sh
npm ci --prefix tui --ignore-scripts --omit=optional
node tui/cli.mjs tui/pendulum.json
```

Press **End** to take the pendulum from one metre to four. Its period doubles. The diamond marks the current point on the curve. Drag or click the slider, use the arrow keys for one step, or jump to either end with Home and End. Press **r** to reset and **q** or **Esc** to leave.

An agent can save one math scene as a JSON file like [pendulum.json](pendulum.json). Pass its path as the only argument. Use ordinary arithmetic with `x`, numbers, `pi`, `sqrt`, parentheses and the operators `+ - * / ^`. The interval must contain at most 1,000 equal steps. The start, end, step and initial value must fit six decimal places. Choose a continuous formula that stays finite over the interval. The chart samples the curve at 129 points. Model-selected formulas can still be inaccurate.

Only a terminal with interactive input and output gets the controls. Redirecting either stream, or using `TERM=dumb`, prints one plain line with the initial result. The viewer rejects malformed scenes, files over 16 KiB, and terminal control characters in displayed text. For illustrated scenes use the browser viewer.

Run `npm test --prefix tui` to exercise interactive rendering and the plain-text CLI.
