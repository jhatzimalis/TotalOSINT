# 🕵️‍♂️ TotalOSINT

**The All-in-One, Privacy-First OSINT Investigation Toolkit.**

TotalOSINT is a client-side OSINT workbench designed for SOC analysts, threat hunters, and DFIR teams. Instantly extract indicators of compromise (IOCs) from raw logs and launch bulk investigations across dozens of threat intelligence sources. 

Built with OpSec in mind: **Zero data persistence. No backend APIs. No build step.**

[![Live Demo](https://img.shields.io/badge/demo-Live%20on%20GitHub%20Pages-brightgreen?style=for-the-badge&logo=github)](https://jhatzimalis.github.io/TotalOSINT/)
[![License](https://img.shields.io/badge/license-Elastic--2.0-blue.svg)](LICENSE)
![Security](https://img.shields.io/badge/Security-Client%20Side%20Only-green.svg)
![Deployment](https://img.shields.io/badge/Deployment-Static%20Files-orange.svg)

## ✨ Features

* **⚡ Smart Extraction:** Automatically parses raw text, notes, or logs to extract and deduplicate IPv4/IPv6, domains, URLs, hashes, emails, and CVEs. Defanged input such as `hxxps[://]evil[.]com` works too. Each domain inside a URL or email is listed once, with a tag showing where it came from.
* **🛡️ OPSEC First:** Zero data persistence. Inputs, verdicts, and notes are held in RAM only and wiped on page refresh. No data is sent to any backend server.
* **🚀 Bulk Investigation:** Select multiple sources (or apply a preset) and open them simultaneously in new tabs. Sources that don't support an entity's type are skipped.
* **🎯 Source Presets & Favorites:** Star your favorite tools (💙) and map sources to six presets (🟣 🔵 🟢 🟡 🟠 🔴) for tiered investigation workflows.
* **📝 Advanced Reporting:** Triage entities, add notes, and generate configurable, defanged text reports. You can edit the text before copying it, or put every entity on one line for a SIEM search.
* **🔗 Works with its siblings:** Send entities, verdicts, and notes to [TotalHunt](https://jhatzimalis.github.io/TotalHunt/) (log queries) or [TotalTriage](https://jhatzimalis.github.io/TotalTriage/) (guided investigation), and receive them back. Each app also works alone.
* **💾 Portability:** Export your Custom Sources, Settings, Favorites, and Presets to JSON text for easy backup or sharing across air-gapped workstations.
* **⌨️ Keyboard & Screen Readers:** Every control works from the keyboard and has a name for screen readers.
* **🌙 UI Customization:** Includes native Dark/Light modes, six accent colors, and customizable layout pane sizing.

## 📊 Supported Indicators

| Indicator | Support | Example |
| :--- | :--- | :--- |
| **IPv4 / IPv6** | ✅ | `1[.]1[.]1[.]1`, `2606[:]4700...` |
| **Domains** | ✅ | `example[.]com` |
| **URLs** | ✅ | `hxxps[://]example[.]com/path` |
| **Hashes** | ✅ | `MD5`, `SHA-1`, `SHA-256` |
| **Emails** | ✅ | `user[@]example[.]com` |
| **CVEs** | ✅ | `CVE-2024-3400` |

Local and private IPs (such as `10[.]0[.]0[.]5`) are tagged `local`. The **Local** switch in the Workbench hides them.

## 🚀 Usage

1. **Paste** logs, notes, or an alert into **Raw Data**.
2. **Check the entities** in the **Workbench**. Click a type, such as IP Addresses, to work with it. Click a value to copy it, use the round switch to leave it out, or expand it (⌄) to set a verdict and add notes.
3. **Choose sources** for that type, or click a colored preset. Preset 1 (🟣) is selected when the page loads.
4. **Open (🚀)** looks up every enabled entity of that type in each selected source, in new tabs. Your browser may ask you to allow pop-ups.
5. **Report (📜)** turns the entities, verdicts, and source links into text you can edit and copy.

The **?** button in the header shows these steps in the app.

**Open Raw IOC (DANGER)** opens the IP, domain, or URL itself in your browser. It always asks first, and no preset or Select All includes it.

### Sending to TotalHunt and TotalTriage

**Send (📤)** opens the other app in a new tab and hands over the enabled entities of one type or all types, with verdicts and notes. They are always sent as real values, also with Defang on. Nothing is used there until you choose **Use**.

Values sent to TotalOSINT are shown first as well. **Use** adds them to Raw Data, and keeps the verdicts and notes you already have. If the other app does not answer within 10 seconds, choose **Copy instead** and paste into it. Entities are never put into a web address.

### Query Lines and Defang

A report in **Simple** format can put all entities on one line for a SIEM search. With Defang on, that line matches nothing, because the log holds `1.1.1.1` and not `1[.]1[.]1[.]1`. The report says so, and **Use real values in this report** turns Defang off for that report only.

### Keyboard Shortcuts

| Keys | Action |
| :--- | :--- |
| `/` | Go to Raw Data |
| `Alt+Shift+1` to `Alt+Shift+6` | Apply preset 1 to 6 to the current type |
| `Esc` | Close the open window |
| `Tab`, `Enter`, `Space` | Move between controls and use them |

## 📦 Running TotalOSINT

### Option 1: Live Web App (GitHub Pages)
Visit the live deployment via GitHub Pages. Link 🠊 [jhatzimalis.github.io/TotalOSINT](https://jhatzimalis.github.io/TotalOSINT/)

### Option 2: Local / Air-Gapped (Recommended)
TotalOSINT is a static, zero-dependency web application. It runs entirely offline.
1. Download the repository (**Code > Download ZIP**, or the source ZIP of a release).
2. **Extract the ZIP first.** Opening `index.html` from inside the ZIP viewer leaves out the other files, so the app does not work.
3. Open `index.html` in any modern web browser (Chrome, Firefox, Edge, Safari).

Keep the folders together: `index.html` needs `css/`, `js/`, and `data/` next to it.

To open one app from another on disk, put the folders side by side and name them `TotalOSINT`, `TotalHunt`, and `TotalTriage`. GitHub's ZIPs add a suffix such as `-main`, so rename them or set the address in Settings. Copy and paste always works.

## 🗂️ Project Structure

```
index.html            Page layout. Loads everything below.
css/                  base, layout, dialogs, responsive
js/                   One file per area: extraction, lookups, sources, reports, handoff, storage, UI
data/sources.js       Built-in sources and bookmarks
data/defaults.js      What a new browser starts with
tools/                Development checks (see tools/README.md)
```

If you change or add files:

* Use relative paths (`./js/main.js`), never a leading slash. GitHub Pages serves the app from a subfolder.
* Keep file and folder names lowercase. GitHub Pages is case-sensitive, and Windows and macOS usually are not.
* Use plain `<script>` tags, not `type="module"`, and no `fetch()` of local files. Both fail when the page is opened from disk.
* Script order in `index.html` matters. A new file goes after the files it uses at load time, and `js/main.js` stays last.

## 🛠️ Configuration & Customization

TotalOSINT is designed to adapt to your specific workflow. Click the **Settings (⚙️)** icon in the top right for these options:

* **Theme:** Dark or light.
* **Accent Color:** Blue (default), teal, violet, amber, rose, or green.
* **Defang:** On by default. The switch in the Workbench is the same setting. A report can differ for itself.
* **Domains found in URLs and emails:** *Fold* lists each domain once with a tag (default), *Separate* lists only domains that are in the text on their own, and *Hide* leaves out domains a URL or email already covers.
* **Other Total apps:** Where TotalHunt and TotalTriage are, if not in folders of those names next to this one. Online, only an address on the same site is opened. From disk, only a local file.
* **Data Backup / Restore:** Copy your settings, custom sources, favorites, and presets as JSON, or paste a backup to restore it.
* **Reset Site:** Deletes everything TotalOSINT has saved in this browser. The shared settings stay unless you tick **Also reset Suite settings**.

Theme, accent color, and Defang are shared: on the same site, a change in one Total app applies to all of them.

### 1. Adding Custom Sources
Pick an entity type in the Workbench, click **Edit Sources (✏️)** in the Sources pane, then **Add Custom Source**.
* **Name:** Display name (e.g., `Internal Splunk`).
* **Home URL:** The base URL of the tool. It must start with `http://` or `https://`.
* **Lookup URL (Optional):** The URL used to execute a search. A preview shows the result for a sample value.

| In the Lookup URL | Replaced by | Example |
| :--- | :--- | :--- |
| `{ioc}` | The entity, URL-encoded | `https://intel-db.local/search?q={ioc}&days=30` |
| `{ioc_raw}` | The entity, exactly as it is | `https://intel-db.local/view/{ioc_raw}` |
| Neither | The entity is added at the end, URL-encoded | `https://intel-db.local/search?q=` |

### 2. Presets & Favorites
While in **Edit Mode (✏️)**, you can configure your toolset for each entity type:
* Click the **Heart (💙)** to pin a tool to the top of your list.
* Click the six **preset segments** along the bottom of a tool to add it to Preset 1 (Purple), 2 (Blue), 3 (Green), 4 (Yellow), 5 (Orange), or 6 (Red). A tool can be in several presets.

Preset 1 is your default selection. In a new browser it starts with a few common sources for IPs, domains, and hashes.

### 3. Data Files and Backups
The files in `data/` use the same format as **Generate Backup**: JSON, wrapped in one line of JavaScript so that it also loads from disk.

```js
totalosintData('defaults', {
  "schemaVersion": 3,
  "presets": { "ip": { "1": ["AIPDB", "VT"] } }
});
```

Keep the text between the parentheses strict JSON: double quotes, no comments, no trailing commas. After an edit, reload the page. If a file has a typo or a bad entry, the app says so.

| You want to | Do this |
|---|---|
| Add a tool for everyone who uses this copy | Add a record to `sources` in `data/sources.js` |
| Move your own custom sources into this copy | Copy `customSources` from your backup into `data/sources.js`, next to `sources` |
| Give new users your presets, favorites, and settings | Replace everything between `{` and `}` in `data/defaults.js` with your backup |
| Load a data file without editing anything | Paste all of `data/defaults.js`, or a copy of it, into the backup box and choose **Restore from Text** |

A record in `data/sources.js` looks like a custom source in a backup:

```json
{"id": "INTEL", "type": "domain", "name": "Intel DB", "url": "https://intel-db.local/", "lookupurl": "https://intel-db.local/search?q={ioc}"}
```

`id` is up to 40 letters, digits, `_`, or `-`, and unique within its `type`: `ip`, `domain`, `hash`, `email`, `cve`, or `bookmarks`. `lookupurl` accepts the placeholders above. Two optional fields: `"types": ["Domain"]` limits a source to some entity types, and `"transform": "host"` sends only the hostname of a URL.

`suite` holds the theme, accent, and defang settings, such as `"suite": { "theme": "light" }`. Restoring it changes them for every Total app. A backup made by another app is refused.

`data/defaults.js` applies only to what a browser has not saved yet. To apply a change to your own browser, use **Reset Site** (generate a backup first).

A data file is JavaScript, so it can run code. Only replace one with a file you trust. To use a file someone sent you, paste it into **Restore from Text**, which reads it as data only.

## 🔒 Security & Privacy

* **Client-Side Execution:** All logic runs locally in your browser context. Data extraction (RegEx) occurs entirely on your machine.
* **No Tracking:** No analytics, no cookies, no external fonts, and no API calls.
* **Fail-Safe Design:** Raw inputs are **not** stored in LocalStorage. If your browser crashes or the tab is closed, the data is permanently wiped from memory.
* **Global Defanging:** A built-in "Defang" toggle automatically neuters indicators (`1[.]1[.]1[.]1`, `hxxp[://]`) in the UI, clipboard copies, and generated reports to prevent accidental clicks.

## 📄 License

TotalOSINT is source-available under the [Elastic License 2.0](LICENSE) (ELv2) since version 2.0.0. In plain English:

* **You may** use it for free, for personal use and inside your company, and you may change it and share copies.
* **You may not** offer it to third parties as a hosted or managed service, or remove the license and copyright notices.
* If you share a copy, include the license. If you changed it, say so clearly.

ELv2 does not by itself prohibit selling copies. This summary is not the license. The [LICENSE](LICENSE) file is what counts.

Releases up to the tag `mit-final` are under the MIT License, and stay that way.

See the [changelog](CHANGELOG.md) for what changed in each version.

## 🏷️ Tags

`osint` `threat-intelligence` `cybersecurity` `soc` `blue-team` `incident-response` `investigation` `ioc-extraction` `opsec` `malware-analysis` `security-tools` `infosec` `digital-forensics` `threat-hunting` `ioc-parser` `ioc-lookup` `reconnaissance` `client-side` `zero-persistence` `secops`

---

*Disclaimer: TotalOSINT is a tool for aggregation and workflow optimization. The author is not responsible for how the linked third-party services are used or the results they provide.*
