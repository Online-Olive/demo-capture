# Shoot checklist

Run top to bottom. Each line is here because skipping it cost a take.

## Before rolling

- [ ] Extension/add-in auth verified from the page, not assumed
      (`document.documentElement.dataset.mutarisAuthed === "true"`)
- [ ] Backend stamp points at the server you think it does
- [ ] One claim proven end to end on the target surface, unrecorded
- [ ] Composer empty and confirmed empty (`ql-blank`, empty `innerText`)
- [ ] No stale underlines left from a previous attempt (reload if any)
- [ ] OpenScreen freshly launched (`scripts/openscreen-up.sh`)
- [ ] Recording the WINDOW, not a screen

## Rolling

- [ ] Real `page.mouse` / `page.keyboard`, never synthetic events
- [ ] Hover onto the mark with `{ steps: 1 }`
- [ ] Nobody resizes or moves the window
- [ ] No Post / Share / Send / Publish, ever

## After each take

- [ ] File moved out of `~/Library/Application Support/openscreen/recordings/`
      and renamed before the next take
- [ ] Composer cleared, draft discarded, nothing left in the real account
- [ ] Encoded with `-t $((duration-1))` if ffmpeg reports a failure at the end

## Editing

- [ ] Beats measured from the footage (`measure.py`, `find-underline.sh`),
      never from automation logs
- [ ] Cuts land on the dead lead-in, never inside the typing
- [ ] Splices sit between identical static frames
- [ ] Acts normalised by padding, not scaling

## Narration

- [ ] No real person's voice cloned
- [ ] Every number, count and citation in the script checked against the footage
- [ ] Lines that describe what is already legible on screen cut
- [ ] Placement verified with `silencedetect`
- [ ] No silence over ~2s that is also static

## Reporting

- [ ] Which acts are real accounts, which are staged
- [ ] What was trimmed, and any effect on perceived speed
- [ ] What could not be verified (you cannot hear audio)
- [ ] Product bugs found during the shoot written up as issues
