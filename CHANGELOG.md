# Changelog

## 2.1.0 - 2027-01-01

### Added
- **Send** hands the enabled entities, with verdicts and notes, to TotalHunt or TotalTriage in a new tab. If that app does not answer, you can copy them instead.
- Values from TotalHunt and TotalTriage are shown first and added only when you choose **Use**. A handoff copied as text can be pasted into Raw Data.
- A note next to a defanged query line says that it will not match in a SIEM, with a button to use real values in that report.
- Links to TotalHunt and TotalTriage in the guide, and their addresses in Settings.
- Reset Site can also reset the shared settings.

### Changed
- Theme, accent color, and Defang are shared with TotalHunt and TotalTriage on the same site. Your current choices are kept.
- The Defang switches in the Workbench and in Settings are one setting with one name. The Defang option of a report applies to that report only, says when it differs, and is no longer saved.
- Backups name the app and keep the shared settings under `suite`. Older backups still restore. A backup from another app is refused.
- The app is now several files (`css/`, `js/`, `data/`) instead of one `index.html`. Download the ZIP and extract it to run it from disk.
- Built-in sources are in `data/sources.js`, and first-run presets are in `data/defaults.js`, both in the backup format.
- Restore from Text also accepts the content of `data/defaults.js`.
- The site address is back to `/TotalOSINT/` with capital letters. The all-lowercase address from 2.0.0 no longer works.

### Security
- Lookup and bookmark tabs can no longer reach or redirect the TotalOSINT tab.
- A Content Security Policy makes the browser block all requests from the page.
- Spell-check services and form restore are turned off on fields that hold case data.
- Lookups ask first before sending local values, or URLs that may hold a token.
- Indicators inside report notes are defanged.
- Values, verdicts, and notes from another app are checked before they are shown or used.
- Hidden and text-direction characters in an entity are shown as codes in the Workbench.
- A custom lookup URL with extra slashes before the IOC now shows the Raw IOC warning.

## 2.0.0 - 2026-12-28

### Before you update
- **License:** TotalOSINT is now under the Elastic License 2.0. Versions up to the tag `mit-final` stay under MIT.
- **Address:** the site moved to <https://jhatzimalis.github.io/totalosint/>, in lowercase. The old address no longer works.
- **Presets:** there are now six. Your old presets keep their color but get a new number: green is 3, yellow is 4, red is 6. Preset 1 (purple) is selected when the page loads.
- **Backups:** backups from version 1 can be restored. Version 1 cannot be relied on to read backups from version 2.

### Added
- Emails and CVEs are extracted, with their own sources and report sections.
- Domains inside URLs and emails are listed once, with a tag. Settings can separate or hide them.
- A "local" tag for private and local IPs, and a switch to hide them.
- `{ioc}` and `{ioc_raw}` placeholders for custom lookup URLs, with a preview.
- A list of the selected sources above the source buttons.
- Editable reports, a Regenerate button, and query lines for SIEM searches.
- Six accent colors.
- A quick guide, keyboard shortcuts, and names for screen readers on every control.

### Changed
- Dark mode is neutral grey instead of navy. Text and buttons have a contrast of at least 4.5:1 in both themes.
- Extraction is stricter: file names such as `svchost.exe`, times, and code such as `Microsoft::Win32` are no longer listed.
- Sources that do not support an entity's type are skipped.
- Clear All asks first if there is something to lose.
- "Open Raw IOC" always asks first, and no preset or Select All includes it.

### Fixed
- Full URLs, including ports, queries, and defanged forms, are kept whole.
- Backups are checked before they are restored, and custom sources must use `http://` or `https://`.
- Copying shows an error if it fails, and works in more browsers.
- On phones, the top of the custom source form is no longer cut off, and the page can be zoomed.
