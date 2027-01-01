// === JS: Initialization ===
function init() {
    loadState();
    applyDefaultSelection();
    setupListeners();
    renderRawLayout();
    renderSourceLayout();
    renderStack();
    renderContext();
    updateStats();
    announcedCounts = countsText(); // the starting state is not news
    els.input.focus();
    if(!app.settings.guideSeen) openGuide();
    startReceiving(); // last, so a handoff opens above the guide
}

let suiteDefaults = {}; // the shared settings of a browser that has not saved any

function loadState() {
    const settings = readStored('totalosint_settings');
    const hasSuite = localStorage.getItem(SUITE_KEY) !== null;
    const stored = migrate({
        settings,
        customSources: readStored('totalosint_custom_sources'),
        favorites: readStored('totalosint_favorites'),
        presets: readStored('totalosint_presets'),
        suite: hasSuite ? readStored(SUITE_KEY) ?? {} : undefined // damaged, it still counts as there, so the defaults apply
    }, isObject(settings) ? settings.schemaVersion : 1);

    // data/defaults.js is a backup that fills in whatever this browser has not saved.
    const file = isObject(dataFiles.defaults) ? JSON.parse(JSON.stringify(dataFiles.defaults)) : {};
    const defaults = migrate(file, file.schemaVersion);

    const skip = () => {};
    let badSources = false, badDefaults = false;
    const badDefault = () => { badDefaults = true; };
    const load = (key, clean, onStored) => stored[key] === undefined ? clean(defaults[key], badDefault) : clean(stored[key], onStored);
    suiteDefaults = { theme: 'dark', accent: 'blue', defang: true, ...cleanSuite(defaults.suite, badDefault) };
    const suite = cleanSuite(stored.suite, skip);
    app.settings = { ...app.settings, ...cleanSettings(defaults.settings, badDefault), ...cleanSettings(stored.settings, skip), ...suiteDefaults, ...suite };
    // Saved before the settings they came from, which no longer hold them.
    if(!hasSuite && Object.keys(suite).length) saveSuite();
    app.customSources = load('customSources', cleanSources, () => { badSources = true; });
    app.favorites = load('favorites', cleanFavorites, skip);
    app.presets = load('presets', cleanPresets, skip);
    saveState();

    buildSourceList(); // before applySettings, which builds the report
    applySettings();
    if(badSources) showToast('Some saved custom sources were invalid and were removed.', 'warning');
    if(badDefaults) showToast('Some values in data/defaults.js are invalid and were skipped.', 'warning');
    if(skippedSources) showToast(`Invalid or repeated entries skipped in data/sources.js: ${skippedSources}`, 'warning');
    // A typo stops the whole file from running.
    ['sources', 'defaults'].filter(name => !isObject(dataFiles[name]))
        .forEach(name => showToast(`data/${name}.js did not load. Check it for a typo.`, 'error'));
}

// Shows app.settings in the UI.
function applySettings() {
    showTheme();
    showAccent();
    showDefang();
    document.getElementById('wb-local').checked = app.settings.showLocal;
    document.getElementById('set-overlap').value = app.settings.overlap;
    renderAddresses();
    applyReportPrefs();
}

// Starts pasted text on its own line, so two pasted logs never merge into one wrong IOC.
// Only the newline is added here. The browser then pastes at the caret, which keeps undo working.
function separatePaste(e) {
    const { value, selectionStart, selectionEnd } = els.input;
    const before = value.slice(0, selectionStart);
    const text = e.clipboardData?.getData('text/plain');
    if(!text) return;
    // A handoff copied from another app is not raw data. It is checked, and shown before it is used.
    if(looksLikePacket(text)) { e.preventDefault(); return receivePacket(text); }
    if(!before || before.endsWith('\n') || value.endsWith('\n')) return;
    if(!document.execCommand('insertText', false, '\n')) els.input.setRangeText('\n', selectionStart, selectionEnd, 'end');
}

function setupListeners() {
    const input = els.input;
    const backdrop = els.backdrop;
    
    input.addEventListener('input', debounce(() => analyzeInput(), 300));
    input.addEventListener('paste', separatePaste);
    els.ctxGrid.addEventListener('click', handleSourceAction);
    els.selChips.addEventListener('click', handleChipClick);
    document.getElementById('report-modal').addEventListener('change', handleReportOption);
    input.addEventListener('scroll', () => { backdrop.scrollTop = input.scrollTop; backdrop.scrollLeft = input.scrollLeft; });
    
    document.addEventListener('keydown', handleGlobalKey);
    window.addEventListener('storage', e => { if(e.key === SUITE_KEY || e.key === null) syncSuite(); });

    let modalMousedownObj = null;
    document.querySelectorAll('.modal-overlay').forEach(m => {
        m.addEventListener('mousedown', (e) => { modalMousedownObj = e.target; });
        m.addEventListener('mouseup', (e) => {
            // A handoff is only dismissed on purpose.
            if (e.target === m && modalMousedownObj === m && m.id !== 'packet-modal') closeDialog(m.id);
            modalMousedownObj = null;
        });
    });
}
window.app = app;
document.addEventListener('DOMContentLoaded', init);
