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
}

function loadState() {
    const settings = readStored('totalosint_settings');
    const stored = migrate({
        settings,
        customSources: readStored('totalosint_custom_sources'),
        favorites: readStored('totalosint_favorites'),
        presets: readStored('totalosint_presets')
    }, isObject(settings) ? settings.schemaVersion : 1);

    // data/defaults.js is a backup that fills in whatever this browser has not saved.
    const file = isObject(dataFiles.defaults) ? JSON.parse(JSON.stringify(dataFiles.defaults)) : {};
    const defaults = migrate(file, file.schemaVersion);

    const skip = () => {};
    let badSources = false, badDefaults = false;
    const badDefault = () => { badDefaults = true; };
    const load = (key, clean, onStored) => stored[key] === undefined ? clean(defaults[key], badDefault) : clean(stored[key], onStored);
    app.settings = { ...app.settings, ...cleanSettings(defaults.settings, badDefault), ...cleanSettings(stored.settings, skip) };
    app.customSources = load('customSources', cleanSources, () => { badSources = true; });
    app.favorites = load('favorites', cleanFavorites, skip);
    app.presets = load('presets', cleanPresets, skip);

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
    setTheme(app.settings.theme);
    setAccent(app.settings.accent);
    document.getElementById('set-defang').checked = app.settings.defang;
    document.getElementById('wb-defang').checked = app.settings.defang;
    document.getElementById('wb-local').checked = app.settings.showLocal;
    document.getElementById('set-overlap').value = app.settings.overlap;
    applyReportPrefs();
}

// Starts pasted text on its own line, so two pasted logs never merge into one wrong IOC.
// Only the newline is added here. The browser then pastes at the caret, which keeps undo working.
function separatePaste(e) {
    const { value, selectionStart, selectionEnd } = els.input;
    const before = value.slice(0, selectionStart);
    if(!e.clipboardData || !e.clipboardData.getData('text/plain')) return;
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

    let modalMousedownObj = null;
    document.querySelectorAll('.modal-overlay').forEach(m => {
        m.addEventListener('mousedown', (e) => { modalMousedownObj = e.target; });
        m.addEventListener('mouseup', (e) => {
            if (e.target === m && modalMousedownObj === m) closeDialog(m.id);
            modalMousedownObj = null;
        });
    });
}
document.addEventListener('DOMContentLoaded', init);
