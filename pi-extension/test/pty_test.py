"""Run against a real Pi installation using only an offline fake provider."""
from pathlib import Path
import os
import shutil
from tempfile import TemporaryDirectory
import pexpect

extension = Path(__file__).resolve().parents[1]
with TemporaryDirectory() as tmp:
    env = dict(HOME=tmp, TMPDIR=tmp, TERM="xterm-256color", LANG="C.UTF-8", PI_OFFLINE="1",
               PI_CODING_AGENT_DIR=tmp + "/agent", PATH=str(Path(shutil.which("node")).parent) + ":/usr/bin:/bin")
    # Keep the first-launch Radius intro from covering the test.
    Path(tmp, "agent").mkdir()
    Path(tmp, "agent/settings.json").write_text('{"radiusIntroShown": true}')
    args = ["--offline", "--no-session", "--no-builtin-tools", "--no-extensions",
            "-e", str(extension / "index.ts"), "-e", str(extension / "test/provider.ts"),
            "--no-mcp", "--no-context-files", "--no-skills", "--no-prompt-templates", "--no-themes",
            "--no-approve", "--provider", "fixture", "--model", "demo", "pendulum"]
    pi = pexpect.spawn(shutil.which("pi"), args, cwd=tmp, env=env, encoding="utf-8",
                       dimensions=(35, 86), timeout=8)
    try:
        pi.expect_exact("2.01 s")
        pi.expect_exact("Four times the length")
        pi.send("/explore")
        pi.send("\r")
        pi.expect_exact("Esc close")
        pi.send("\x1b[C")
        pi.expect_exact("2.10 s")
        pi.setwinsize(29, 42)
        pi.send("\x1b[F")
        pi.expect_exact("4.01 s")
        pi.send("\x1b[H")
        pi.expect_exact("0.63 s")
        pi.send("r")
        pi.expect_exact("2.01 s")
        pi.send("\x1b")
        pi.send("hello")
        pi.send("\r")
        pi.expect_exact("Back to the conversation")
        for request in ["invalid", "control"]:
            pi.send(request)
            pi.send("\r")
            pi.expect_exact(request)
            pi.expect_exact("Plain fallback")
        pi.send("/explore")
        pi.send("\r")
        pi.expect_exact("Esc close")
        pi.send("\x1b[D")
        pi.expect_exact("1.90 s")
        print("PASS · native tool, explore, arrow, resize, endpoints, reset, Esc, next prompt, fallback")
    finally:
        pi.close(force=True)
