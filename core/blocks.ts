import { calc } from "../src/calc.js";
import { formulaTree } from "./formula.ts";
import { validator } from "../validate.mjs";

// Some providers return a second layer of JSON quotes around string fields.
// Unwrap one string only, then apply the same validation as for ordinary input.
function stringField(value: unknown) {
	if (typeof value !== "string" || !value.startsWith('"') || !value.endsWith('"')) return value;
	const decoded: unknown = JSON.parse(value);
	if (typeof decoded !== "string") throw Error("Expected a string");
	return decoded;
}

// Both the worker and the transcript validate the model's data. In particular, the
// transcript may see arguments before the worker reports success or rejection.
export function blocksFor(input: unknown): unknown[] {
	if (!input || typeof input !== "object" || Array.isArray(input)) throw Error("Expected a scene");
	const args = input as Record<string, unknown>;
	const { scene, minutes, angle, distance } = args;
	const validate = validator({ embedded: true });
	const fields = (keys: string[]) => {
		if (Object.keys(args).some(k => k !== "scene" && !keys.includes(k))) throw Error("Unexpected field");
	};
	if (scene === "sky") {
		fields(["minutes"]);
		return [validate(JSON.stringify({ type: scene, minutes: minutes === undefined ? 90 : minutes }))];
	}
	if (scene === "room") {
		fields(["angle", "distance"]);
		return [validate(JSON.stringify({ type: scene, angle, distance }))];
	}
	if (scene === "wildfire") {
		fields(["wind", "dir"]);
		return [validate(JSON.stringify({ type: scene, wind: args.wind, dir: args.dir }))];
	}
	fields(["label", "unit", "min", "max", "step", "value", "result", "resultUnit", "digits", "formula"]);
	if (scene !== "math") throw Error("Unknown scene");
	const { min, max, step, value, digits } = args;
	const label = stringField(args.label);
	const unit = stringField(args.unit);
	const result = stringField(args.result);
	const resultUnit = stringField(args.resultUnit);
	const formula = stringField(args.formula);
	// These strings also reach plain terminal clients through the MCP summary.
	for (const text of [label, unit, result, resultUnit]) {
		if (typeof text !== "string" || /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(text)) throw Error("Invalid display text");
	}
	if (typeof min !== "number" || typeof max !== "number" || typeof step !== "number" || typeof value !== "number" ||
		typeof resultUnit !== "string" || typeof result !== "string") throw Error("Invalid axis");
	const range = validate(JSON.stringify({ type: "range", id: "x", label, unit, min, max, step, value }));
	const expr = formulaTree(formula);
	const output = validate(JSON.stringify({ type: "value", label: result, expr, unit: resultUnit, digits }));
	const plot = validate(JSON.stringify({ type: "plot", label: resultUnit ? result+" ("+resultUnit+")" : result,
		x: "x", expr }));
	// Match the six decimal places shown on the slider. Integer steps avoid
	// missing a singularity at e.g. 0.3 by testing 0.30000000000000004 instead.
	const scale = 1e6;
	function scaled(x: number) {
		const n = Math.round(x * scale);
		if (n / scale !== x) throw Error("Excess slider precision");
		return n;
	}
	const start = scaled(min), end = scaled(max), increment = scaled(step);
	if ((end - start) % increment || (scaled(value) - start) % increment) throw Error("Off-grid value");
	function check(x: number) {
		if (!Number.isFinite(calc(expr, { x }))) throw Error("Non-finite result");
	}
	check(value);
	for (let i = start; i <= end; i += increment) check(i / scale);
	// The chart interpolates independently of the selectable values.
	for (let i = 0; i <= 128; i++) check(min + (max - min) * i / 128);
	return [range, output, plot];
}
