// === JS: Storage ===
const STORAGE_KEYS = ['totalosint_settings', 'totalosint_custom_sources', 'totalosint_favorites', 'totalosint_presets'];
// Theme, accent, and defang. Every Total app on this origin reads and writes this key, so it is saved only when the
// user changes one of them.
const SUITE_KEY = 'totalsuite_settings';

// MIGRATIONS[n] upgrades stored data in place from version n to n + 1. Each one must be safe to run twice.
const MIGRATIONS = {
    // Three presets became six, and each old one moved to the number that has its color. Migrated sets always have
    // a Preset 6, so they are left alone. Presets can be one set per category, or in the oldest format one shared set.
    2: data => {
        const move = set => {
            if(!isObject(set) || Object.hasOwn(set, 6)) return set;
            const { 1: green = [], 2: yellow = [], 3: red = [] } = set;
            return { 1: [], 2: [], 3: green, 4: yellow, 5: [], 6: red };
        };
        if(!isObject(data.presets)) return;
        if(PRESET_NUMS.some(n => Object.hasOwn(data.presets, n))) data.presets = move(data.presets);
        else Object.keys(data.presets).forEach(cat => { data.presets[cat] = move(data.presets[cat]); });
    }
};

function migrate(data, version) {
    const from = Number.isInteger(version) && version > 0 ? version : 1;
    for(let v = from; v < SCHEMA_VERSION; v++) if(MIGRATIONS[v]) MIGRATIONS[v](data);
    moveSuite(data);
    return data;
}

// Before 2.1, settings held the shared values. This looks at the data and not at the version, so version 2.0 can
// still read backups from 2.1. A suite that is already there wins as a whole.
function moveSuite(data) {
    if(!isObject(data.settings)) return;
    const old = {};
    Object.keys(SUITE_VALUES).forEach(key => {
        if(data.settings[key] !== undefined) old[key] = data.settings[key];
        delete data.settings[key];
    });
    if(data.suite === undefined && Object.keys(old).length) data.suite = old;
}

// The two halves of app.settings: this app's own, and the shared ones.
function splitSettings() {
    const { theme, accent, defang, ...own } = app.settings;
    return { own, suite: { theme, accent, defang } };
}

function readStored(key) {
    try { return JSON.parse(localStorage.getItem(key)) ?? undefined; } catch(e) { return undefined; }
}

// Settings go last. They carry the schema version, which must not be stored before the data it describes.
function saveState() {
    localStorage.setItem('totalosint_custom_sources', JSON.stringify(app.customSources));
    localStorage.setItem('totalosint_favorites', JSON.stringify(app.favorites));
    localStorage.setItem('totalosint_presets', JSON.stringify(app.presets));
    localStorage.setItem('totalosint_settings', JSON.stringify({ ...splitSettings().own, schemaVersion: SCHEMA_VERSION }));
}

function saveSuite() {
    localStorage.setItem(SUITE_KEY, JSON.stringify({ schemaVersion: 1, ...splitSettings().suite }));
}

// === JS: Backup & Reset ===
async function generateBackup() {
    const { own, suite } = splitSettings();
    const backup = { app: 'totalosint', schemaVersion: SCHEMA_VERSION, customSources: app.customSources, favorites: app.favorites, presets: app.presets, settings: own, suite };
    const backupStr = JSON.stringify(backup, null, 2);
    document.getElementById('backup-area').value = backupStr;
    if(await writeClipboard(backupStr)) showToast("Backup Generated & Copied!", "success");
    else showToast("Backup Generated. Copy failed.", "warning");
}

// Returns clean backup data, or throws an Error with a message for the user.
function parseBackup(text) {
    const fail = msg => { throw new Error(`Backup not restored: ${msg}`); };
    if(text.length > LIMITS.backup) fail('it is too large');
    // A data file can be pasted as it is: its comments and wrapper are dropped.
    const wrapped = text.replace(/^(\s*\/\/.*(\r?\n|$))+/, '').match(/^\s*totalosintData\(\s*'[\w-]+'\s*,([\s\S]*)\)\s*;?\s*$/);
    let j;
    try { j = JSON.parse(wrapped ? wrapped[1] : text); } catch(e) { throw new Error('Invalid JSON format'); }
    if(isObject(j) && j.kind === 'handoff') fail('this is a handoff from another app. Paste it into Raw Data');
    if(isObject(j) && j.app !== undefined && j.app !== 'totalosint') fail('it was made by another app');
    if(isObject(j) && j.sources) fail('this is a source list. Copy it into data/sources.js');
    if(!isObject(j) || !['customSources', 'favorites', 'presets', 'settings', 'suite'].some(k => j[k])) fail('no TotalOSINT data found');
    const version = j.schemaVersion === undefined ? 1 : j.schemaVersion;
    if(!Number.isInteger(version) || version < 1) fail('invalid schema version');
    if(version > SCHEMA_VERSION) fail('it was made by a newer version of TotalOSINT');

    migrate(j, version);
    const res = {};
    if(j.customSources) res.customSources = cleanSources(j.customSources, fail);
    if(j.favorites) res.favorites = cleanFavorites(j.favorites, fail);
    if(j.presets) res.presets = cleanPresets(j.presets, fail);
    if(j.settings) res.settings = cleanSettings(j.settings, fail);
    if(j.suite) res.suite = cleanSuite(j.suite, fail);
    return res;
}

function restoreBackup() {
    let data;
    try { data = parseBackup(document.getElementById('backup-area').value); }
    catch(e) { return showToast(e.message, 'error'); }

    const { settings, suite = {}, ...lists } = data;
    Object.assign(app, lists);
    if(suite.defang !== undefined && suite.defang !== app.settings.defang) app.reportDefang = null;
    app.settings = { ...app.settings, ...settings, ...suite };
    saveState();
    if(Object.keys(suite).length) saveSuite();
    buildSourceList();
    applySettings();
    renderRawLayout(); renderSourceLayout();
    analyzeInput(false); renderContext();
    showToast("Restored successfully!", "success");
}

function confirmResetSite() {
    showWarningModal('<p style="margin:0;">Are you sure you want to completely reset the site? This will delete all custom sources, favorites, and settings.</p>'
        + '<label class="flex-gap" style="margin-top:14px;"><input type="checkbox" id="reset-suite"> Also reset Suite settings (theme, accent, and defang in every Total app)</label>', () => {
        resetSite(document.getElementById('reset-suite').checked);
        location.reload();
    });
}

// Removes keys by name, never localStorage.clear(): the sibling apps store their data here too.
function resetSite(alsoSuite) {
    STORAGE_KEYS.forEach(key => localStorage.removeItem(key));
    if(alsoSuite) localStorage.removeItem(SUITE_KEY);
}
