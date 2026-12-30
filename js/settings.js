// === JS: Settings ===
function openSettings() { openDialog('settings-modal'); }
function setTheme(t) {
    app.settings.theme = t;
    if(t==='light') document.body.classList.add('theme-light');
    else document.body.classList.remove('theme-light');
    ['dark', 'light'].forEach(x => {
        const card = document.getElementById(`theme-card-${x}`);
        card.classList.toggle('active', t === x);
        card.setAttribute('aria-pressed', t === x);
    });
    saveState();
}

function setAccent(name) {
    app.settings.accent = name;
    document.body.dataset.accent = name;
    ACCENTS.forEach(x => {
        const btn = document.getElementById(`accent-${x}`);
        btn.classList.toggle('active', x === name);
        btn.setAttribute('aria-pressed', x === name);
    });
    saveState();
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
    const hasVerdicts = Object.values(app.verdicts).some(v => v.status !== 'Untriaged' || v.note);
    const hasEdits = Object.values(app.reportEdits).some(text => text !== null);
    if(!els.input.value && !hasVerdicts && !hasEdits) return hardReset();
    showWarningModal('<p style="margin:0;">Clear the raw data, verdicts, notes, and report edits? This cannot be undone.</p>', hardReset);
}

function hardReset() { 
    els.input.value = ''; 
    app.disabled = {};
    app.verdicts = {};
    app.expanded = new Set();
    app.reportEdits = { ioc: null, bookmarks: null };
    analyzeInput(); 
    els.input.focus();
}
