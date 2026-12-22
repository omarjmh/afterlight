// Local OpenAI-compatible models sometimes ask for another card after a
// successful call. Offer only our own tool once per user message. Never
// change forced tool choices, other tools, messages or the saved transcript.
export function afterlightOffer(api: string, payload: unknown) {
	if (api !== "openai-completions" || !payload || typeof payload !== "object") return;
	const body = payload as Record<string, unknown>;
	const { messages, tools, tool_choice } = body;
	if (!Array.isArray(messages) || !Array.isArray(tools) ||
		(tool_choice !== undefined && tool_choice !== "auto")) return;
	const isAfterlight = (tool: { type?: string; function?: { name?: string } }) =>
		tool?.type === "function" && tool.function?.name === "afterlight";
	if (!tools.some(isAfterlight)) return;
	for (let i = messages.length - 1; i >= 0; i--) {
		const message = messages[i];
		if (message?.role === "user") return;
		if (message?.role !== "assistant" || !Array.isArray(message.tool_calls) ||
			!message.tool_calls.some(isAfterlight)) continue;
		const remaining = tools.filter(tool => !isAfterlight(tool));
		// With no other tools, keep the declarations for providers which require
		// tools alongside tool history, and request the final answer directly.
		return { payload: remaining.length ? { ...body, tools: remaining } : { ...body, tool_choice: "none" } };
	}
}
