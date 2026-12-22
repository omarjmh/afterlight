import { answer, restore, styles } from "./visual.js";

// The transcript virtualizes its rows. Retain only the user's numbers in this tab,
// never questions, generated text or model credentials.
export function mountAnswer(shadow: ShadowRoot, blocks: unknown[], key: string) {
	const style = new CSSStyleSheet();
	style.replaceSync(styles);
	shadow.adoptedStyleSheets = [style];
	const root = document.createElement("div");
	root.className = "afterlight";
	shadow.replaceChildren(root);
	const append = answer(root);
	for (const block of blocks) append(block);
	const slot = "afterlight.v1:" + key;
	const sliders = Array.from(root.querySelectorAll("input"));
	const sky = root.querySelector<HTMLElement>(".sky");
	try {
		const saved = JSON.parse(sessionStorage.getItem(slot) || "null");
		if (Array.isArray(saved?.inputs) && saved.inputs.length === sliders.length &&
			saved.inputs.every(Number.isFinite)) {
			const pole = saved.pole;
			restore(saved.inputs, sky && Array.isArray(pole) && pole.length === 2 && pole.every(Number.isFinite)
				? pole : null, root);
		}
	} catch { /* Storage can be disabled by the browser. */ }

	function save() {
		try {
			sessionStorage.setItem(slot, JSON.stringify({
				inputs: sliders.map(input => input.valueAsNumber),
				pole: sky ? JSON.parse(sky.dataset.position || "null") : null,
			}));
		} catch { /* The control remains usable in memory. */ }
	}
	// Capture changes after each scene's input handler has updated the figure.
	for (const event of ["input","click","pointerup","keyup"]) root.addEventListener(event, save);
	return () => {
		save();
		shadow.replaceChildren();
	};
}
