import type { ExtensionAPI, Theme } from "@earendil-works/pi-coding-agent"
import { matchesKey, Text, truncateToWidth, visibleWidth } from "@earendil-works/pi-tui"
import { blocksFor, calc, format, inputSchema, summarize } from "../core/index.mjs"

const fields = ["scene", "label", "unit", "min", "max", "step", "value", "result", "resultUnit", "digits", "formula"]
const parameters = {
  type: "object" as const,
  properties: {
    ...Object.fromEntries(fields.map(key => [key, inputSchema.properties[key]])),
    scene: { type: "string", enum: ["math"] }
  },
  required: fields, additionalProperties: false
}

const unavailable = "No chart available. Answer in plain text without retrying."

// Validate on replay too. Never print model-supplied control characters in the terminal.
function chart(input: unknown) {
  const [range, output] = blocksFor(input)
  if (range.type !== "range" || output?.type !== "value" ||
    [range.label, range.unit, output.label, output.unit].some(s => /[\p{C}\p{Zl}\p{Zp}]/u.test(s))) {
    throw Error(unavailable)
  }
  const { min, max, step, value } = range
  const steps = Math.round((max - min) / step)
  const initial = Math.round((value - min) / step)
  const evaluate = (x: number) => calc(output.expr, { x })
  // Use the same 129 prevalidated points as the web plot.
  const curve = Array.from({ length: 129 }, (_, i) => evaluate(min + (max - min) * i / 128))
  const low = Math.min(...curve)
  const high = Math.max(...curve)
  if (!Number.isFinite(high - low)) throw Error(unavailable)
  const xLabel = (x: number) => format(x, range.unit)

  function render(theme: Theme, width: number, index = initial, active = false) {
    const w = Math.max(1, Math.min(width, 74))
    const x = (Math.round(min * 1e6) + Math.round(step * 1e6) * index) / 1e6
    const y = evaluate(x)
    const metric = (label: string, number: string) => {
      const left = Math.max(0, w - visibleWidth(number) - 2)
      return (left ? theme.fg("muted", truncateToWidth(label, left)) + "  " : "") + theme.bold(number)
    }
    const lines = [
      metric(output.label, format(y, output.unit, output.digits)),
      metric(range.label, xLabel(x))
    ]
    const cursor = Math.round(index / steps * (w - 1))
    const bottom = Math.min(low, y)
    const span = Math.max(high, y) - bottom
    const rows = active ? 6 : 2
    const heights = Array.from({ length: w }, (_, i) => {
      const sample = i === cursor ? y : curve[Math.round(128 * i / Math.max(1, w - 1))]
      return Math.round((span ? (sample - bottom) / span : 0.5) * (rows * 8 - 1))
    })
    for (let row = rows - 1; row >= 0; row--) {
      const line = heights.map((h, i) => {
        const level = h - row * 8
        if (i === cursor) return theme.fg("accent", level < 0 ? " " : level < 8 ? "●" : "│")
        if (level < 0) return " "
        return level >= 8 ? theme.fg("dim", "·") : theme.fg("success", "▁▂▃▄▅▆▇█"[level])
      }).join("")
      lines.push(line)
    }
    if (active) {
      lines.push(theme.fg("accent", "━".repeat(cursor) + "◆") + theme.fg("dim", "─".repeat(w - cursor - 1)))
      const a = xLabel(min), b = xLabel(max)
      const gap = w - visibleWidth(a + b)
      if (gap > 0) lines.push(theme.fg("muted", a + " ".repeat(gap) + b))
      lines.push(theme.fg("accent", "← →") + theme.fg("muted", " move   Esc close   Home / End   r reset"))
    } else {
      lines.push(theme.fg("accent", "/explore") + theme.fg("muted", "  Adjust the latest chart"))
    }
    return lines.map(line => truncateToWidth(line, w))
  }
  return { render, steps, initial }
}

export default function afterlight(pi: ExtensionAPI) {
  pi.registerTool({
    name: "afterlight",
    label: "Afterlight",
    promptSnippet: "Explore the effect of changing one number with a keyboard-controlled chart",
    promptGuidelines: [
      "When asked how one quantity changes with another, call afterlight once before prose, including physical relationships like a pendulum's period. Skip simple facts, arithmetic and single calculations such as a percentage of a fixed amount. Use plain text for those.",
      "Charts use /explore and arrow keys. There is no mouse or dragging."
    ],
    description: `Use once before prose for a numerical relationship worth exploring with one slider x.
Skip facts and one-off calculations. Ask if essential inputs are missing. Explain the insight briefly after the call.
Example: {"scene":"math","label":"Radius","unit":"m","min":0.1,"max":5,"step":0.1,"value":1,"result":"Area","resultUnit":"m²","digits":2,"formula":"pi*x^2"}
Use "" for no unit. Use x, numbers, pi, sqrt(), + - * / ^ and parentheses only. Write * explicitly.
Keep the result finite and continuous. Choose 1–1000 equal steps with at most six decimal places and a value on that grid.`,
    parameters,
    async execute(_id, input, _signal, _update, ctx) {
      try {
        chart(input)
        const note = ctx.mode === "tui"
          ? "The chart is already visible. Explain briefly. To adjust, type /explore and use arrow keys. Never suggest dragging."
          : "Give a plain text answer. No interactive controls are available in this output mode."
        return { content: [{ type: "text", text: summarize(input) + "\n" + note }], details: { input } }
      } catch {
        throw Error(unavailable)
      }
    },
    renderCall(_args, theme) {
      return new Text(theme.fg("accent", "✦ Afterlight"), 0, 0)
    },
    renderResult(result, { isPartial }, theme) {
      if (isPartial) return new Text("", 0, 0)
      try {
        const panel = chart(result.details?.input)
        return { render: width => panel.render(theme, width), invalidate() {} }
      } catch {
        return new Text(theme.fg("muted", "No chart available."), 0, 0)
      }
    }
  })

  // Only take keyboard focus on explicit request. The transcript stays at its
  // original value so the explanation and visible example still agree.
  pi.registerCommand("explore", {
    description: "Adjust the latest Afterlight chart in this branch",
    async handler(_args, ctx) {
      if (ctx.mode !== "tui") return
      const latest = ctx.sessionManager.getBranch().findLast(entry =>
        entry.type === "message" && entry.message.role === "toolResult" &&
        entry.message.toolName === "afterlight" && !entry.message.isError)
      if (latest?.type !== "message" || latest.message.role !== "toolResult") {
        ctx.ui.notify("No Afterlight chart yet.", "info")
        return
      }
      let panel: ReturnType<typeof chart>
      try {
        panel = chart((latest.message.details as { input: unknown }).input)
      } catch {
        ctx.ui.notify("Could not reopen this chart.", "warning")
        return
      }
      await ctx.ui.custom<void>((tui, theme, keys, done) => {
        let index = panel.initial
        return {
          render: width => panel.render(theme, width, index, true),
          invalidate() {},
          handleInput(data) {
            if (keys.matches(data, "tui.select.cancel") || matchesKey(data, "escape") ||
                matchesKey(data, "ctrl+c") || matchesKey(data, "enter")) return done()
            if (matchesKey(data, "left")) index--
            else if (matchesKey(data, "right")) index++
            else if (matchesKey(data, "home")) index = 0
            else if (matchesKey(data, "end")) index = panel.steps
            else if (matchesKey(data, "r")) index = panel.initial
            else return
            index = Math.max(0, Math.min(index, panel.steps))
            tui.requestRender()
          }
        }
      })
    }
  })
}
