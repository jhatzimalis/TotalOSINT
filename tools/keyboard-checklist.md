# Keyboard and screen reader checklist

**Status:** most of this was walked through by hand on 2026-12-28, for 2.0.0. The one problem found, cut-off focus rings on the small toolbar buttons, is fixed. Kept for future changes, so the boxes are left empty.

Walk through this by hand before a release, in Edge or Chrome, Firefox, and Safari. Put the mouse away. On a Mac, turn on "Keyboard navigation" in System Settings first, or Safari skips buttons.

**Auto** means `selftest.html` covers it in headless Edge. The selftest sends made-up key events and moves focus by script, so the real Tab order always needs a hand check. **Hand** means nothing covers it.

Sample text: `8.8.8.8 10.0.0.5 evil.com user@corp.com CVE-2024-3400`

## First visit
Use a private window, or Settings > Reset Site.

- [ ] The guide opens with focus on "Get started". (Auto: opens. Hand: focus is visible)
- [ ] Tab and Shift+Tab stay inside the guide. (Auto)
- [ ] Esc closes it and focus goes to Raw Data. (Auto)
- [ ] After a reload it does not come back. With "Don't show again" unticked, it does. (Auto)
- [ ] The "?" button opens it again. (Auto)

## Tab order
- [ ] From the header, Tab goes through Raw Data, Workbench, Sources, then the bottom bar. (Hand)
- [ ] Nothing traps Tab outside a dialog, including Raw Data. (Hand)
- [ ] Every stop has a visible ring, in dark and light mode. (Auto: a ring exists. Hand: it is easy to see and not cut off)
- [ ] A focused control scrolls into view in the Workbench and Sources lists. (Hand)

## Workbench
- [ ] Enter or Space on a type header shows the sources for that type. (Auto: click. Hand: keys)
- [ ] The value button copies. A disabled entity shows a warning instead. (Hand)
- [ ] The round switch turns an entity on and off, and keeps focus. (Auto)
- [ ] The arrow opens the verdict and notes. Tab then goes to Verdict, Notes, Copy. (Auto: opens. Hand: order)
- [ ] Choosing a verdict with the arrow keys keeps focus on the list. (Auto: focus. Hand: keys)

## Sources
- [ ] Enter or Space selects a source and keeps focus. (Auto)
- [ ] Removing a chip moves focus to the next chip. (Hand)
- [ ] In edit mode, the heart, the six preset segments, and the pencil can be reached and used. (Auto: state and focus. Hand: keys)
- [ ] Edit and Add move focus to Name. Save and Cancel move it back. (Auto: Cancel. Hand: Save)

## Dialogs
Check Report, Send, Settings, Clear All, and Reset Site.

- [ ] Focus moves in, Tab stays in, Esc closes, and focus returns to the button you used. (Auto)
- [ ] Esc on the Reset Site warning leaves Settings open. (Auto)
- [ ] Esc on an open drop-down list closes only the list. (Hand)
- [ ] Values from another app open with focus on Ignore. (Auto: focus is inside. Hand: after a real Send)
- [ ] "Use real values in this report" moves focus to the Defang option. (Auto)

## Shortcuts
- [ ] `/` goes to Raw Data, and types a slash in text fields. (Auto)
- [ ] Alt+Shift+1 to 6 apply the presets. Also try a non-US layout. (Auto: by key position. Hand: real layout)
- [ ] Neither does anything while a dialog is open. (Auto)

## Screen reader
Use NVDA with Firefox or Edge, or VoiceOver with Safari.

- [ ] Every control is read with a name and state, such as "Enable 8[.]8[.]8[.]8, switch, on". (Auto: name and state exist. Hand: how it sounds)
- [ ] Dialog titles are read when they open. (Hand)
- [ ] Toasts are read once. (Auto: role. Hand: speech)
- [ ] About a second after a paste, the counts are read once. (Auto: text and delay. Hand: speech)

## Display
- [ ] Pinch zoom works on a phone, and the page is usable at 200% browser zoom. (Auto: zoom is allowed. Hand: usable)
- [ ] With reduced motion on in the system settings, nothing slides or fades. (Auto: the rule exists. Hand: effect)
