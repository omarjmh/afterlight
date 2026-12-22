import { defineFacet } from "@earendil-works/pi-roam/v1";
import { type ToolCall, toolCard } from "@earendil-works/pi-roam/v1/web/transcript";
import { useLayoutEffect, useMemo, useRef } from "react";
import { blocksFor } from "./core/blocks.ts";
import { mountAnswer } from "./roam/renderer.ts";

export default defineFacet((_host, self) => {
	toolCard(self, "afterlight", { result: Panel });
});

function Panel({ call }: { call: ToolCall }) {
	const host = useRef<HTMLDivElement>(null);
	const key = `${call.session}:${call.toolCall}`;
	const failed = call.status === "error" || call.status === "interrupted" || call.status === "cancelled";
	const args = !failed && call.args.kind === "object" ? call.args.value : null;
	// Roam can recreate the arguments as a call settles. Remount only if the validated content changes.
	const content = useMemo(() => {
		if (!args) return null;
		try {
			const blocks = blocksFor(args);
			return blocks.length ? JSON.stringify(blocks) : null;
		} catch {
			return null;
		}
	}, [args]);

	useLayoutEffect(() => {
		const node = host.current;
		if (!node || !content) return;
		const shadow = node.shadowRoot ?? node.attachShadow({ mode: "open" });
		try {
			return mountAnswer(shadow, JSON.parse(content), key);
		} catch {
			shadow.replaceChildren();
		}
	}, [content, key]);

	return content ? <div ref={host} /> : null;
}
