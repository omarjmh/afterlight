"""Build relocatable ZIPs from explicit files. No local settings or Git history."""
from pathlib import Path
import json
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent
COMMON = [
    "SKILL.md", "package.json", "build.mjs", "validate.mjs", "pi.mjs",
    *("src/" + file for file in ("calc.js", "gallery.js", "room.css", "room.js",
                                  "runtime.js", "sky.js", "style.css", "wildfire.js", "wildfire.css")),
    *("core/" + file for file in ("index.mjs", "blocks.ts", "formula.ts", "prompts.mjs", "scene.mjs")),
    *(f"examples/{i:02}.jsonl" for i in range(1, 22)),
    "tui/pendulum.json", "tui/sky.json", "tui/wildfire.json",
]
EXTRAS = [
    "QUICKSTART.md", "prepare-roam.mjs", "package.py",
    "plugin.json", "plugin.ts", "web.tsx", "worker.ts", "tsconfig.json",
    "src/calc.d.ts", "validate.d.mts", "core/prompts.d.mts",
    *("roam/" + file for file in ("README.md", "calc.d.ts", "inline.css", "package.json",
                                    "offer.ts", "renderer.ts", "shared.d.ts",
                                    "tsconfig.json", "visual.d.ts")),
    *("mcp/" + file for file in ("README.md", "package.json", "package-lock.json",
                                   "server.mjs", "server.test.mjs", "view.css", "view.js")),
    *("pi-extension/" + file for file in ("README.md", "index.ts", "test/provider.ts", "test/pty_test.py")),
    *("tui/" + file for file in ("README.md", "cli.mjs", "package.json", "package-lock.json",
                                  "sky.mjs", "wildfire.mjs", "viewer.mjs", "viewer.test.mjs")),
    *("tests/" + file + ".test.mjs" for file in ("core", "gallery", "pi", "roam", "touch")),
]


def pack(name, folder, files):
    with zipfile.ZipFile(ROOT / name, "w") as archive:
        for path, contents in sorted(files.items()):
            entry = zipfile.ZipInfo(folder + "/" + path)
            archive.writestr(entry, contents, compress_type=zipfile.ZIP_DEFLATED)
    print(name, len(files), "files")


def main():
    gallery = subprocess.check_output(["node", "build.mjs", "--gallery"], cwd=ROOT)
    (ROOT / "Afterlight.html").write_bytes(gallery)
    common = {file: (ROOT / file).read_bytes() for file in COMMON}
    common["Afterlight.html"] = gallery
    if (ROOT / "LICENSE").is_file():
        common["LICENSE"] = (ROOT / "LICENSE").read_bytes()
    skill_package = json.loads(common["package.json"])
    # The portable HTML skill has no Roam dependencies.
    skill_package.pop("peerDependencies")
    skill_package.pop("devDependencies")
    pack("intelligent-ui.zip", "intelligent-ui",
         {**common, "package.json": json.dumps(skill_package, indent=2).encode() + b"\n"})
    kit = {**common, **{file: (ROOT / file).read_bytes() for file in EXTRAS}}
    # Pi Roam requires a README next to the manifest. The kit guide uses
    # paths bundled in this archive and needs no repository-only images.
    kit["README.md"] = kit["QUICKSTART.md"]
    with tempfile.TemporaryDirectory() as tmp:
        plugin = Path(tmp) / "afterlight"
        subprocess.run(["node", "prepare-roam.mjs", plugin], cwd=ROOT, check=True)
        files = {file.name: file.read_bytes() for file in plugin.iterdir()}
        # A Git install loads the checked-in bundle before any build step.
        (ROOT / "roam/visual.js").write_bytes(files["visual.js"])
        kit["roam/visual.js"] = files["visual.js"]
        if "LICENSE" in common:
            files["LICENSE"] = common["LICENSE"]
        pack("afterlight-roam.zip", "afterlight", files)
    pack("afterlight-kit.zip", "afterlight", kit)


if __name__ == "__main__":
    main()
