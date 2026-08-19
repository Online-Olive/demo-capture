# demo-capture

Shoot a product demo on the real thing.

A Claude Code plugin for recording and editing demo videos of a live app: it
records any window headlessly, measures the beats out of the resulting footage
rather than guessing them, and scrubs the account holder's identity before you
roll.

## Install

```bash
/plugin marketplace add Online-Olive/demo-capture
/plugin install demo-capture@demo-capture
```

From a local checkout instead:

```bash
/plugin marketplace add ~/Documents/Code/demo-capture-plugin
```

Restart the session after installing so the skill loads.

## The recorder

```bash
scripts/record.sh --list
scripts/record.sh --window "Feed | LinkedIn" --seconds 40 --out takes/li.webm --mp4
scripts/record.sh --screen 0 --seconds 20 --out takes/full.webm
```

Captures a **window by id** via Electron's `desktopCapturer`, so the window's
position, which monitor it sits on, and anything overlapping it are all
irrelevant. Records for a fixed duration and exits: there is no stop call, so
there is no half-written final chunk to trim off afterwards.

| flag | meaning |
|---|---|
| `--window <title>` | window to capture; exact title match wins over substring |
| `--screen <n>` | capture a whole display instead |
| `--seconds <n>` | recording length, then it exits |
| `--out <path>` | `.webm` destination |
| `--mp4` | also encode an `.mp4` beside it |
| `--fps` / `--max-fps` | frame-rate floor and ceiling, default 30 and 60 |
| `--list` | print every capturable window and screen |

Electron is resolved from `DEMO_CAPTURE_ELECTRON`, then a local install, then
npx (which caches it after the first run). macOS needs screen-recording
permission for your terminal, granted once.

### Why not something simpler

- **`screencapture -v -R`** records a screen *rectangle*, so the window must not
  move and nothing may overlap it. It also drops to roughly 1.5fps on
  mostly-static content, which makes typing stutter. Measured: this recorder
  holds ~53fps on the same material, because it sets a mandatory frame-rate
  floor.
- **Playwright's `recordVideo`** only works for a browser context Playwright
  launched itself. It cannot record a browser you attached to for its logins,
  and cannot record a native app such as a Word add-in at all.

## The analysis tools

```bash
python3 scripts/measure.py take.mp4 520:22:612:158   # when typing starts and stops
scripts/find-underline.sh take.mp4 520:14:610:174    # when a red mark appears
```

Both read the rendered frames. That matters: automation logs report their own
round-trip latency, not the product's. A polling loop that says "4 seconds" has
been seen to be 20 seconds in the actual footage.

## What the skill covers

`skills/demo-capture/SKILL.md` is the method. `CHECKLIST.md` is the run sheet.
The parts that repeatedly cost takes:

- check the extension or add-in is **signed in** before anything else, because a
  signed-out one looks exactly like a clean result on camera
- cut the dead lead-in, **never the typing**
- when filming on a real account, **replace identity rather than blurring it**,
  and verify from rendered pixels rather than the DOM attribute you just wrote
- avatars hide in `background-image` on a div and inside **open shadow roots**

## Licence

MIT.
