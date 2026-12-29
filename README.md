# 🕵️‍♂️ TotalOSINT

**The All-in-One, Privacy-First OSINT Investigation Toolkit.**

TotalOSINT is a client-side OSINT workbench designed for SOC analysts, threat hunters, and DFIR teams. Instantly extract indicators of compromise (IOCs) from raw logs and launch bulk investigations across dozens of threat intelligence sources. 

Built with OpSec in mind: **Zero data persistence. No backend APIs. Single-file deployment.**

[![Live Demo](https://img.shields.io/badge/demo-Live%20on%20GitHub%20Pages-brightgreen?style=for-the-badge&logo=github)](https://jhatzimalis.github.io/totalosint/)
[![License](https://img.shields.io/badge/license-Elastic--2.0-blue.svg)](LICENSE)
![Security](https://img.shields.io/badge/Security-Client%20Side%20Only-green.svg)
![Deployment](https://img.shields.io/badge/Deployment-Single%20HTML%20File-orange.svg)

## ✨ Features

* **⚡ Smart Extraction:** Automatically parses raw text, notes, or logs to extract and deduplicate IPv4/IPv6, domains, URLs, hashes, emails, and CVEs. Defanged input such as `hxxps[://]evil[.]com` works too. Each domain inside a URL or email is listed once, with a tag showing where it came from.
* **🛡️ OPSEC First:** Zero data persistence. Inputs, verdicts, and notes are held in RAM only and wiped on page refresh. No data is sent to any backend server.
* **🚀 Bulk Investigation:** Select multiple sources (or apply a preset) and open them simultaneously in new tabs. Sources that don't support an entity's type are skipped.
* **🎯 Source Presets & Favorites:** Star your favorite tools (💙) and map sources to six presets (🟣 🔵 🟢 🟡 🟠 🔴) for tiered investigation workflows.
* **📝 Advanced Reporting:** Triage entities, add notes, and generate configurable, defanged text reports. You can edit the text before copying it, or put every entity on one line for a SIEM search.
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

### Keyboard Shortcuts

| Keys | Action |
| :--- | :--- |
| `/` | Go to Raw Data |
| `Alt+Shift+1` to `Alt+Shift+6` | Apply preset 1 to 6 to the current type |
| `Esc` | Close the open window |
| `Tab`, `Enter`, `Space` | Move between controls and use them |

## 📦 Running TotalOSINT

### Option 1: Live Web App (GitHub Pages)
Visit the live deployment via GitHub Pages. Link 🠊 [jhatzimalis.github.io/totalosint](https://jhatzimalis.github.io/totalosint/)

The address is all lowercase since version 2.0.0. The old `/TotalOSINT/` address no longer works, so update your bookmarks. Settings saved in your browser carry over.

### Option 2: Local / Air-Gapped (Recommended)
TotalOSINT is a static, zero-dependency web application. It runs entirely offline.
1. Download the latest `index.html` file.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Edge, Safari).

## 🛠️ Configuration & Customization

TotalOSINT is designed to adapt to your specific workflow. Click the **Settings (⚙️)** icon in the top right for these options:

* **Theme:** Dark or light.
* **Accent Color:** Blue (default), teal, violet, amber, rose, or green.
* **Defang:** On by default. Also available as a switch in the Workbench.
* **Domains found in URLs and emails:** *Fold* lists each domain once with a tag (default), *Separate* lists only domains that are in the text on their own, and *Hide* leaves out domains a URL or email already covers.
* **Data Backup / Restore:** Copy your settings, custom sources, favorites, and presets as JSON, or paste a backup to restore it.
* **Reset Site:** Deletes everything TotalOSINT has saved in this browser.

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

### 3. Hardcoding Sources (For Self-Hosted Deployments)
If you are deploying TotalOSINT for a team and want to permanently embed default internal tools, simply open `index.html` in a text editor, locate the `const sources = { ... }` block, and add your endpoints directly to the JavaScript object. `lookupurl` accepts the same placeholders as above.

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
