// A single-variable expression becomes the same data tree as in the offline renderer.
// This accepts no JavaScript, property access or user-defined functions.
type Tree = number | "x" | ["sqrt", Tree] | [string, Tree, Tree];

export function formulaTree(source: unknown): Tree {
	if (typeof source !== "string" || source.length > 200) throw Error("Invalid formula");
	const tokens: string[] = source.match(/(?:\d*\.)?\d+|[a-z]+|[^\s]/gi) ?? [];
	let index = 0;
	const at = () => tokens[index];
	function take(symbol: string) {
		if (at() !== symbol) throw Error("Unexpected token");
		index++;
	}
	function group(): Tree {
		take("(");
		const node = parse(0);
		take(")");
		return node;
	}
	function parse(minimum: number): Tree {
		let left: Tree;
		const first = at();
		if (first === "(") left = group();
		else {
			index++;
			if (first === "x") left = "x";
			else if (first === "pi") left = Math.PI;
			else if (first === "sqrt") left = ["sqrt", group()];
			else if (first === "-") left = ["-", 0, parse(3)];
			else if (Number.isFinite(Number(first))) left = Number(first);
			else throw Error("Expected a number, x, pi or sqrt");
		}
		while (index < tokens.length) {
			const op = at();
			const priority = op === "^" ? 3 : op === "*" || op === "/" ? 2 : op === "+" || op === "-" ? 1 : 0;
			if (!priority || priority < minimum) break;
			index++;
			left = [op, left, parse(op === "^" ? priority : priority + 1)];
		}
		return left;
	}
	const tree = parse(0);
	if (index !== tokens.length || !tokens.includes("x")) throw Error("Expected a formula in x");
	return tree;
}
