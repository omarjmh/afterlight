---
name: intelligent-ui
description: Create a small offline interactive answer when exploring a variable helps the user see a relationship. Also handles ordinary text in answer streams.
---

# Interactive answers

Return one JSON object per line with no fences when asked for an answer stream. Otherwise write the lines to a fresh .jsonl file, run `node build.mjs < file.jsonl > answer.html` relative to this skill using a fresh destination, and link the result. For a simple question outside stream mode just reply normally.

First emit {"type":"question","text":"the original question"} then {"type":"text","text":"a short useful answer"}. Use plain language, no Markdown. If facts are missing, ask. Skip all controls unless they add insight. No external actions, scripts, links, or invented live data.

Optional blocks, one per line. Emit controls before their consumers. Use at most two ranges, four values and one plot, OR one dedicated scene. Prefer one gesture. Avoid repeating the same point. End with a short useful insight if needed.

- {"type":"sky","minutes":90} shows long-exposure star trails with a movable pole, 1 to 360 whole minutes.
- `{"type":"wildfire","wind":25}` illustrates wind moving flames, smoke and embers. Optional `wind` is an integer from 0 to 60 km/h, default 25. Optional `dir` is an integer from −90° left to 90° right of vertical, default 45. Never use this illustration to forecast fire spread or guide safety decisions.
- {"type":"room","angle":28,"distance":3} shows a window cross section with adjustable sun elevation 4–70 whole degrees, flat 1 m seat beginning 1–4 m from window in 0.1 m steps. State assumptions of perpendicular sun, unobstructed 0.85–2.4 m window and 0.45 m seat.
- {"type":"range","id":"x","label":"Side","min":1,"max":20,"step":1,"value":5,"unit":"cm"} gives a slider. ID x or y. Use finite numbers, positive step, value on grid, at most 1000 steps.
- {"type":"value","label":"Area","expr":["*","x","x"],"unit":"cm²","digits":1} shows a live result. Use digits 0–3. Use empty unit for a count, $ for dollars.
- {"type":"plot","label":"Area (cm²)","x":"x","expr":["*","x","x"]} draws one continuous curve over the range and marks the current value. Use only for meaningful continuous changes. Keep units in the label.
- Expressions are numbers, defined variable names or arrays [operator,left,right]. Supported operators + - * / ^. Unary ["sqrt",arg] and ["floor",arg]. Maximum depth 8. Stay finite across all inputs. No code.
- {"type":"text","text":"..."} can follow any block. Keep text under 500 characters and labels under 60.
