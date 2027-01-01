# TotalOSINT dev tools

Dev-only checks for the app. No Node, no installs: headless Edge only. Chromium only; check Firefox and Safari by hand.

Both pages run from disk only, because they change the app's localStorage. Every run gets a fresh profile in the temp folder. Run the commands in Git Bash, from the repo folder. Start with these variables:

```
EDGE="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"; ROOT="$(cygpath -m "$PWD")"; TMPDIR_W="$(cygpath -m "$TEMP")"
```

## Selftest

Runs the tests in four parts at the same time, in about 6 seconds:

```
for i in 1 2 3 4; do "$EDGE" --headless=new --disable-gpu --no-first-run --disable-popup-blocking --allow-file-access-from-files --user-data-dir="$TMPDIR_W/tos-run-$RANDOM-$i" --virtual-time-budget=60000 --dump-dom "file:///$ROOT/tools/selftest.html?part=$i/4" 2>/dev/null | sed '/<iframe id="app"/,$d' | sed -n '/<pre id="out">/,$p' & done; wait
```

Each part prints `RESULT: PASS n / FAIL m`, then one line per failure. All four must appear. `DID NOT FINISH` means the time budget is too low. Without `?part=`, one run does all tests.

`--disable-popup-blocking` is for the handoff tests, which open real windows. One of them sends to TotalHunt and TotalTriage, and skips an app that is not in a folder next to this one. Handoff over http(s) is tested by its origin rules only, so try **Send** once on the live site after a release.

`fixtures/` holds the expected default Full and Simple report text, and storage as version 2 of the schema saved it. If you change the report text on purpose, update the fixtures too.

Add `?dump=lookups` to the URL to print the URL every built-in source produces for a fixed IP, domain, URL and hash. Compare it with `baseline/lookups.txt`. `(not applicable)` means the source is skipped for that type.

## Links

`powershell -ExecutionPolicy Bypass -File tools/check-links.ps1` requests the home page and a sample lookup of every built-in source, and writes the result to `reports/` (git-ignored). It contacts the sources, so run it now and then, not on every change. "Blocked" means the site refuses scripts: check it in a browser. "OK" only means the page loads, because many sites show "not found" in a normal page.

## Screenshots

```
"$EDGE" --headless=new --disable-gpu --no-first-run --allow-file-access-from-files --user-data-dir="$TMPDIR_W/tos-shot-$RANDOM" --window-size=600,900 --virtual-time-budget=4000 --screenshot="$ROOT/tools/baseline/<name>.png" "file:///$ROOT/tools/shot.html?w=390&theme=dark"
```

- `w`: app width. `--window-size` must be at least as wide, and at least 600 (Edge's minimum).
- `theme`: `dark` or `light`.
- `state=busy`: adds sample data, a selection and source edit mode.
- `state=selected`: the same without edit mode, with the selected list open.
- `state=form`: the source form.
- `state=report`: an edited report in the report window.
- `state=query`: a defanged query line with its note.
- `state=send`, `state=packet`: the two handoff windows.
- `accent`: an accent color, such as `teal`.
- `focus`: a CSS selector. Shows the focus ring on that control.
- `h`: app height, 900 by default.
- `state=guide`, `state=settings`: that window. The first-run guide is closed in every other state.

`baseline/` is git-ignored. It holds the 12 screenshots from Session 1 (`<state>-<theme>-<w>.png`), newer ones in `session3/` to `session5/`, `selftest.txt` and `lookups.txt`. On one machine, unchanged UI normally gives identical PNGs. Now and then a few pixels differ slightly, so repeat a differing shot before calling it a change.

## Keyboard and screen reader

`keyboard-checklist.md` is a manual walkthrough. It marks which items the selftest covers.
