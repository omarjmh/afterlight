import { checkValue, defineFacet, int, num, obj, oneOf, opt, type Static, str } from "@earendil-works/pi-roam/v1";
import { defineExtension, GenerationTask, hook, section } from "@earendil-works/pi-roam/v1/worker";
import { defineTool, HarnessPlugins } from "@earendil-works/pi-roam/v1/worker/harness";
import { description, instructions } from "./core/prompts.mjs";
import { afterlightOffer } from "./roam/offer.ts";
import { blocksFor } from "./core/blocks.ts";
import { afterlightPlugin } from "./plugin.ts";

const parameters = obj({
	scene: oneOf("sky", "room", "wildfire", "math"),
	minutes: opt(int({ min: 1, max: 360 })),
	angle: opt(int({ min: 4, max: 70 })),
	distance: opt(num({ min: 1, max: 4 })),
	wind: opt(int({ min: 0, max: 60 })),
	dir: opt(int({ min: -90, max: 90 })),
	label: opt(str({ min: 1, max: 60 })),
	unit: opt(str({ max: 24 })),
	min: opt(num()),
	max: opt(num()),
	step: opt(num()),
	value: opt(num()),
	result: opt(str({ min: 1, max: 60 })),
	resultUnit: opt(str({ max: 24 })),
	digits: opt(int({ min: 0, max: 3 })),
	formula: opt(str({ min: 1, max: 200 })),
});

const fallback = "No interaction available. Answer in plain text without retrying.";

const afterlight = defineTool({
	name: "afterlight",
	direct: true,
	callers: ["model"],
	replay: "safe",
	description,
	// Roam may coerce inputs. The transcript renders the original arguments, so require the same types here.
	prepareArguments(args) {
		if (checkValue(parameters, args) !== undefined) throw new Error(fallback);
		return args as Static<typeof parameters>;
	},
	parameters,
	async execute(args) {
		try {
			blocksFor(args);
		} catch {
			return { isError: true, output: [{ type: "text", text: fallback }] };
		}
		const assumptions = args.scene === "room"
			? " State assumptions of perpendicular sun, unobstructed window from 0.85 to 2.4 m above the floor and 0.45 m seat height."
			: args.scene === "wildfire"
				? " Describe how the wind bends flames and carries embers. Never predict a real fire."
				: "";
		return {
			output: [{ type: "text", text: "The illustration is already visible to the reader. Do not call afterlight again for this question. Answer in two concise sentences pointing out what to notice. No preamble, setup, or repetition." + assumptions }],
		};
	},
});

export default defineFacet((_host, self) => {
	self.contribute(HarnessPlugins, [
		defineExtension({
			name: afterlightPlugin.id("agent"),
			sections: [section("afterlight", () => instructions)],
			tools: [afterlight],
			hooks: [hook(GenerationTask, {
				beforeProviderRequest: ({ model, payload }) => afterlightOffer(model.api, payload),
			})],
		}),
	]);
});
