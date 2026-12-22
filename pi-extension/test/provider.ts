// In-process provider used only by the offline PTY test.
import { createAssistantMessageEventStream } from "@earendil-works/pi-ai"

const cost = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
const input = {
  scene: "math", label: "Length", min: 0.1, max: 4, value: 1, step: 0.1, unit: "m",
  result: "Period", resultUnit: "s", digits: 2, formula: "2*pi*sqrt(x/9.81)"
}

export default pi => pi.registerProvider("fixture", {
  api: "fixture-api", baseUrl: "http://127.0.0.1:1", apiKey: "unused",
  models: [{ id: "demo", name: "Demo", reasoning: false, input: ["text"],
    contextWindow: 32000, maxTokens: 1024, cost }],
  streamSimple(model, context) {
    const stream = createAssistantMessageEventStream()
    const partial = { role: "assistant", model: model.id, provider: model.provider,
      api: model.api, timestamp: Date.now(), stopReason: "pending", content: [],
      usage: { ...cost, totalTokens: 0, cost: { ...cost, total: 0 } } }
    stream.push({ type: "start", partial })
    const last = context.messages.at(-1)
    const prompt = JSON.stringify(last.content)
    if (last.role === "user" && /pendulum|invalid|control/.test(prompt)) {
      const args = /invalid/.test(prompt) ? { ...input, formula: "x/0" } :
        /control/.test(prompt) ? { ...input, label: "Length\nextra" } : input
      const call = { type: "toolCall", id: "call-" + context.messages.length, name: "afterlight", arguments: args }
      partial.content.push(call)
      stream.push({ type: "toolcall_start", contentIndex: 0, partial })
      stream.push({ type: "toolcall_delta", contentIndex: 0, delta: JSON.stringify(args), partial })
      stream.push({ type: "toolcall_end", contentIndex: 0, toolCall: call, partial })
      partial.stopReason = "toolUse"
    } else {
      const text = last.role === "user" ? "Back to the conversation" :
        last.isError ? "Plain fallback" : "Four times the length doubles the period."
      const block = { type: "text", text: "" }
      partial.content.push(block)
      stream.push({ type: "text_start", contentIndex: 0, partial })
      block.text = text
      stream.push({ type: "text_delta", contentIndex: 0, delta: text, partial })
      stream.push({ type: "text_end", contentIndex: 0, content: text, partial })
      partial.stopReason = "stop"
    }
    stream.push({ type: "done", reason: partial.stopReason, message: partial })
    stream.end()
    return stream
  }
})
