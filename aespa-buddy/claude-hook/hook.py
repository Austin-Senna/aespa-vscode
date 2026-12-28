"""Claude Code hook for aespa Buddy: note that Claude is working, in one short line.

aespa Buddy: Connect Claude Code installs this as ~/.claude/aespa-buddy/hook.py
and registers it for several hook events in ~/.claude/settings.json. Each call
reads the hook's JSON on stdin and appends at most one line to
~/.claude/aespa-buddy/events.jsonl:

    {"v":1,"t":<epoch ms>,"session":"...","event":"<kind>","cwd":"..."}

Event kinds:
    prompt  you sent a prompt
    work    Claude started or finished using a tool
    rest    Claude finished, failed, or is waiting for you

No prompt, code, tool name or tool output is written.

A log that passes MAX_BYTES is renamed to events.jsonl.1 and a new one started,
so a reader that sees the file replaced or shrunk starts over from its beginning.

Standard library only, for any python3 from 3.8. It must never get in Claude's
way: every error is swallowed and the exit code is always 0.
"""
from __future__ import annotations  # lets Python 3.8 and 3.9 read the hints

import json
import os
import sys
import time
from pathlib import Path

VERSION = 1
MAX_BYTES = 256 * 1024
KINDS = {
    "UserPromptSubmit": "prompt",
    "PreToolUse": "work",
    "PostToolUse": "work",
    "PostToolUseFailure": "work",
    "Stop": "rest",
    "StopFailure": "rest",
    "SessionEnd": "rest",
}
# Notifications that mean Claude is waiting for you.
WAITING = {"permission_prompt", "idle_prompt", "elicitation_dialog"}


def to_event(payload: dict,
    now_ms: int,
) -> dict | None:
    """The event for one hook payload, or None when there is nothing to note."""
    name = payload.get("hook_event_name")
    if name == "Notification":
        kind = "rest" if payload.get("notification_type") in WAITING else None
    else:
        kind = KINDS.get(name)
    if kind is None:
        return None
    return {
        "v": VERSION,
        "t": now_ms,
        "session": payload.get("session_id", ""),
        "event": kind,
        "cwd": payload.get("cwd", ""),
    }


def append(event: dict,
    path: Path,
) -> None:
    """Append one line, starting a new log first if this one is full.

    A single O_APPEND write of a short line lands whole, even when several
    sessions write at once.
    """
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    try:
        if path.stat().st_size >= MAX_BYTES:
            path.replace(path.with_name(path.name + ".1"))
    except FileNotFoundError:
        pass
    line = (json.dumps(event, separators=(",", ":")) + "\n").encode()
    # For the owner only: the log tells which folders you work in, and when.
    fd = os.open(path, os.O_WRONLY | os.O_APPEND | os.O_CREAT, 0o600)
    try:
        os.write(fd, line)
    finally:
        os.close(fd)


def main() -> int:
    """Note the hook payload on stdin."""
    try:
        event = to_event(json.load(sys.stdin), int(time.time() * 1000))
        if event is not None:
            append(event, Path.home() / ".claude" / "aespa-buddy" / "events.jsonl")
    except Exception:
        pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
