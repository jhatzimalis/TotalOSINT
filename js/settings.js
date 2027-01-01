// === JS: Settings ===
function openSettings() { renderAddresses(); openDialog('settings-modal'); }

// --- Shared settings. set... is the user's choice and is saved for every Total app. show... only updates the page. ---
function setTheme(t) { app.settings.theme = t; saveSuite(); showTheme(); }
function setAccent(name) { app.settings.accent = name; saveSuite(); showAccent(); }

// Every Defang switch is this one setting. A report that differed follows it again.
function toggleGlobalDefang(checked) {
    app.settings.defang = checked;
    app.reportDefang = null;
    saveSuite();
    showDefang();
}

function showTheme() {
    const t = app.settings.theme;
    if(t==='light') document.body.classList.add('theme-light');
    else document.body.classList.remove('theme-light');
    ['dark', 'light'].forEach(x => {
        const card = document.getElementById(`theme-card-${x}`);
        card.classList.toggle('active', t === x);
        card.setAttribute('aria-pressed', t === x);
    });
}

function showAccent() {
    const name = app.settings.accent;
    document.body.dataset.accent = name;
    ACCENTS.forEach(x => {
        const btn = document.getElementById(`accent-${x}`);
        btn.classList.toggle('active', x === name);
        btn.setAttribute('aria-pressed', x === name);
    });
}

function showDefang() {
    ['set-defang', 'wb-defang'].forEach(id => { document.getElementById(id).checked = app.settings.defang; });
    document.getElementById('rep-defang').checked = app.reportDefang ?? app.settings.defang;
    renderStack();
    generateReport();
}

// Another tab or app changed the shared settings. Nothing is saved here: this tab may hold older values of the rest.
function syncSuite() {
    const { defang } = app.settings;
    Object.assign(app.settings, suiteDefaults, cleanSuite(readStored(SUITE_KEY), () => {}));
    showTheme();
    showAccent();
    if(app.settings.defang === defang) return;
    app.reportDefang = null;
    showDefang();
}

// --- Addresses of the sibling apps ---
function setAddress(id, value) {
    const { setting } = SIBLINGS[id], address = value.trim();
    if(address && !isAddress(address)) showToast('That address is not valid.', 'error');
    else {
        if(address) app.settings[setting] = address;
        else delete app.settings[setting];
        saveState();
    }
    renderAddresses();
}

function renderAddresses() {
    Object.entries(SIBLINGS).forEach(([id, { name, setting }]) => {
        document.getElementById(`${id}-url`).value = app.settings[setting] || '';
        document.getElementById(`${id}-url-note`).textContent = siblingUrl(name, app.settings[setting]) ? '' : 'This address cannot be opened from this page. Online, it must be on this site. From disk, it must be a local file.';
    });
}

// --- Switches that change what is extracted ---
function toggleShowLocal(checked) {
    app.settings.showLocal = checked;
    saveState();
    analyzeInput(false);
}

function setOverlap(mode) {
    app.settings.overlap = mode;
    saveState();
    analyzeInput(false);
}

function confirmClearAll() {
    const hasVerdicts = [...app.verdicts.values()].some(v => v.status !== 'Untriaged' || v.note);
    const hasEdits = Object.values(app.reportEdits).some(text => text !== null);
    if(!els.input.value && !hasVerdicts && !hasEdits) return hardReset();
    showWarningModal('<p style="margin:0;">Clear the raw data, verdicts, notes, and report edits? This cannot be undone.</p>', hardReset);
}

function hardReset() { 
    els.input.value = ''; 
    app.disabled = new Set();
    app.verdicts = new Map();
    app.expanded = new Set();
    app.reportEdits = { ioc: null, bookmarks: null };
    app.reportDefang = null;
    analyzeInput(); 
    els.input.focus();
}
