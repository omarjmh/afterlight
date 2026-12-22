# Afterlight in a terminal

Steer the wind over a wildfire, change the exposure on a mountain sky or explore a formula on a live graph. This standalone Vercel TUI viewer uses the same scene files as the web renderer. Controls run locally. Use **r** to reset a scene or **q** or **Esc** to return to the shell.

Use Node.js 24 or later with the unpacked kit or a clone. Keep the project together so the viewer can load the shared engine. From the project root, install the viewer with

```sh
npm ci --prefix tui --ignore-scripts --omit=optional
```

## Wildfire

```sh
node tui/cli.mjs tui/wildfire.json
```

The [sample](wildfire.json) is just `{"scene":"wildfire","wind":25}`. Press **Home** and watch the flames rise upright. Press **End**, then tap **←** six times to see the flames and embers switch sides. This illustration cannot predict a real fire.

- Use **↑** and **↓** to change wind speed in 5 km/h steps. **Home** sets 0 and **End** sets 60 km/h.
- Use **←** and **→** to tilt the wind in 15° steps. Hold **Shift** with any arrow for single units, or drag either slider.
- Press **Space** to pause or resume. **r** restores the initial wind and restarts the animation.

Both fields are optional integers. `wind` ranges from 0 to 60 km/h and defaults to 25. `dir` is the angle from vertical, from −90° (left) to 90° (right), and defaults to 45°. Use a truecolor terminal with block glyphs, ideally at least 72 × 18. The minimum is 32 × 15. With `NO_COLOR=1`, the viewer uses shading characters for the flames.

## Star trails

```sh
node tui/cli.mjs tui/sky.json
```

The [sample](sky.json) opens at 90 minutes and holds there. Press **←** five times to try 15 minutes. Press **r**, then **→** ten times to try 240 minutes. Compare the arcs close to the gold star with those near the edge. As Earth turns, the stars appear to sweep through the same angle around the celestial pole. A larger radius gives a longer trail.

- Drag the slider or use **←** and **→** for 15-minute steps. Hold **Shift** for one-minute steps. **Home** and **End** jump to one minute and six hours.
- Click or drag in the sky to move the pole, or use **W**, **A**, **S** and **D**.
- For another starting exposure, save `{"scene":"sky","minutes":15}` and pass the file path to the viewer. Use whole minutes from 1 to 360. Omitting `minutes` gives 90.

The stars are illustrative. For best results, use a truecolor terminal with a font that includes Braille and block glyphs. The sky fits a 55 × 24 pane and requires at least 32 × 15.

## Live graph

```sh
node tui/cli.mjs tui/pendulum.json
```

Press **End** to take the pendulum from one metre to four. Its period doubles. The diamond marks the current point on the curve. Drag or click the slider, use the arrow keys for one step, or jump to either end with **Home** and **End**.

An agent can save one math scene as a JSON file like [pendulum.json](pendulum.json). Pass its path as the only argument. Use ordinary arithmetic with `x`, numbers, `pi`, `sqrt`, parentheses and the operators `+ - * / ^`. The interval must contain at most 1,000 equal steps. The start, end, step and initial value must fit six decimal places. Choose a continuous formula that stays finite over the interval. The chart samples the curve at 129 points. Model-selected formulas can still be inaccurate.

## Input and checks

Only a terminal with interactive input and output gets the controls. Redirecting either stream, or using `TERM=dumb`, prints one plain line with the initial result. The viewer rejects malformed scenes, files over 16 KiB, and terminal control characters in displayed text. For the sunlit room use the browser viewer.

Run `npm test --prefix tui` to exercise interactive rendering and the plain-text CLI.
