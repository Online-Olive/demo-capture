---
name: demo-capture
description: Record and edit product demo videos of a live app on real accounts. Use when asked to "record a demo", "make a demo video", "film the product", "shoot a walkthrough", "capture the UI", or to re-cut an existing demo. Records any window (browser or native app) headlessly, measures the beats out of the footage, and cuts to them.
---

# Demo capture

Recording a demo of a live product. Every rule here exists because getting it
wrong cost a take.

## The order that works

1. **Verify auth before anything else** — not the app's, the extension's or
   add-in's. See below.
2. **Prove the behaviour once, unrecorded.** A wasted 30 second probe beats a
   wasted take.
3. **Record** with `scripts/record.sh`, one window at a time.
4. **Measure the beats out of the footage.** Never time an edit from what the
   automation logged.
5. **Cut to the measured beats**, then narrate to the cut.

Steps 4 and 5 are where the time is saved. Guessing cue points means another
round trip with the user, every time.

## Recording

```bash
scripts/record.sh --list
scripts/record.sh --window "Feed | LinkedIn" --seconds 40 --out takes/li.webm --mp4
scripts/record.sh --screen 0 --seconds 20 --out takes/full.webm
```

It captures a **window by id**, so the window's position, which monitor it is
on, and anything overlapping it are all irrelevant. Never ask the user to move
or rearrange windows.

Recording runs for a fixed duration and exits, so there is no stop call and no
half-written final chunk. A mandatory 30fps floor keeps typing smooth; without
one, encoders drop to a few frames per second on mostly-static content.

**Do not touch the window while recording.** A resize mid-take makes crop
filters fail with `Error reinitializing filters` later.

First run downloads Electron via npx unless one is already present. Set
`DEMO_CAPTURE_ELECTRON` to point at a specific binary. macOS needs
screen-recording permission for the terminal app, granted once.

### Why not the obvious alternatives

- `screencapture -v -R` records a screen *rectangle*: the window must not move,
  nothing may overlap it, and it drops to ~1.5fps on static content.
- Playwright's `recordVideo` only works for a context it launched, so it cannot
  record a browser you attached to for its logins, nor a native app.

## Check auth first

A signed-out extension checks nothing and paints nothing. On camera that is
indistinguishable from "the product found nothing wrong", and it will burn takes
before anyone works out why.

Many such products stamp their state on the document:

```js
document.documentElement.dataset.mutarisAuthed   // "true" | "false"
document.documentElement.dataset.mutarisBackend  // which server it is talking to
```

Read it before every session. Short-lived tokens (12 hours is common) mean a
demo booked the day after a working session starts signed out.

**Signing in is the user's job.** Extension popups are not reachable: browsers
are read-tier to computer-use, `chrome-extension://` navigation is blocked, and
without `externally_connectable` no page can message the extension.

## Driving a browser

Use an automation bridge against the user's own browser when the demo needs
their real logins and installed extensions.

**Real events only.** Synthetic `input`/`focusin` dispatched from `evaluate` do
not drive most extensions, and writing `el.textContent` desyncs managed editors
(Quill, Draft.js) so later typing produces garbage. Use real mouse and keyboard.

**Clearing a composer** is fiddly and worth getting right:

- `Cmd+A` frequently selects nothing in Quill and Draft.js.
- Triple-click then `Backspace`; fall back to `End` plus many `Backspace`.
- Clear **in place**. Reopening a modal restores the platform's saved draft,
  which is how a take ends up starting with text already typed and a finding
  already showing.
- Verify empty before rolling, and verify no leftover overlay from the product.

**Never publish.** No Post, Share, Send or Publish is ever part of a beat. Clear
every composer afterwards and discard drafts.

## Scrubbing identity

When filming on someone's real account, replace their identity before rolling.

**Replace, never blur.** A blurred avatar is still recognisable, and blur reads
as something to hide. Replace names, handles and images outright.

**Find the account holder's own image by its URL**, not by guessing which
elements are theirs. Read the profile photo's asset id from the profile card,
then replace exactly that URL everywhere. Scope guessing misses the nav, the
share box and the messaging widget.

**Two places identity hides that a naive pass will miss:**

- **`background-image` on a div**, with an `<img>` layered behind it. Replacing
  the `<img>` changes nothing on screen. X does this for every avatar.
- **Open shadow roots.** LinkedIn's composer lives in one, so a walk of
  `document.body` leaves the modal's author name untouched while the rest of the
  page looks correct.

**Verify from rendered pixels, not the DOM.** A check that reads back the
attribute you just wrote is an echo, not a check. Crop into a frame and look.

Ask before deciding what happens to other people on screen. Their avatars and
posts are the user's call, not yours; say what you would do and why, then follow
their answer.

## Measure the beats, do not guess them

**Automation timing lies.** A polling loop reporting "underline at 4s" is
reporting its own round-trip latency. Measured from the video the same beat was
at 20s. Anything told to the user about product speed must come from footage.

```bash
python3 scripts/measure.py take.mp4 520:22:612:158     # typing start and end
scripts/find-underline.sh take.mp4 520:14:610:174      # when a red mark appears
```

`measure.py` counts non-background pixels twice a second and finds the plateau;
it works on light and dark surfaces because it takes the background from frame 0.

**Do not downscale before looking for thin marks.** A 2px underline averages out
of existence, which reads as "no underline" on a take that has one.

## Where to cut

Every automated take has a long dead lead-in: the lag between the click and the
first keystroke arriving, often 10 to 12 seconds. That is the automation's
latency, not the product's, and cutting it is honest.

- **Cut the dead lead-in.** Start about a second before the first keystroke.
- **Never cut the typing.** A splice inside it makes the sentence change length
  and the content visibly jumps. The most noticeable edit error there is.
- **Splice only between identical static frames.** Such a cut is invisible and
  needs no crossfade.
- **Trim the wait** between typing and result, but say so. A trimmed cut is a
  demo convention, not a latency benchmark.

Normalise acts to one size by **padding, not scaling**, so fine detail stays
sharp.

## Narration

Write the script to the cut, not the other way round. Render **one file per
cue** so the film keeps control of timing.

**Never clone a real person's voice.** Not a celebrity, not a colleague. Offer
the register instead and use a library voice not modelled on anyone real.

Pace with explicit break tags rather than punctuation tricks. Filenames from
most TTS tools carry a generation timestamp, so generating in script order means
sorting reconstructs the mapping with no manual labelling.

Verify placement with `silencedetect` rather than by watching. Every silence
over about two seconds must sit under something moving. **Silent and static at
the same time is dead air.**

**Cut narration that describes what is already legible on screen.**

## Check the script against the footage

Narration is a claim like any other. A line saying "two failures in nine words"
over a seven word caption is a false statement. Verify every number, count and
citation against what is on screen, and against what the product actually
returned rather than what the script predicted.

## Reporting

- Say which acts are real accounts and which are staged.
- Say what was trimmed, especially anything affecting perceived speed.
- Flag what you could not verify. You can read a waveform but not hear it, so a
  render's wording is unverified until someone listens.
- Product bugs found while shooting are worth issues, not silent fixes.
