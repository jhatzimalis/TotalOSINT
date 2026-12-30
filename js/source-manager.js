// === JS: Source Management ===
function toggleSourceEditMode() {
    app.editMode = !app.editMode;
    document.getElementById('ctx-edit-toggle').classList.toggle('active', app.editMode);
    document.getElementById('ctx-edit-toggle').setAttribute('aria-pressed', app.editMode);
    document.getElementById('add-src-trigger').style.display = app.editMode ? 'block' : 'none';
    closeSourceForm();
    renderContext();
}

document.addEventListener('click', function(e) {
    if(app.editMode && !els.paneRight.contains(e.target) && !e.target.closest('#ctx-edit-toggle')) {
        toggleSourceEditMode();
    }
});

function openAddSource() {
    closeSourceForm();
    document.getElementById('add-src-trigger').style.display = 'none';
    document.getElementById('add-source-panel').style.display = 'flex';
    document.getElementById('src-delete-btn').classList.add('hidden');
    document.getElementById('src-name').focus();
    setTimeout(() => els.paneRight.scrollTop = els.paneRight.scrollHeight, 50);
}

function openEditSource(cat, id) {
    const s = app.sources[cat].find(x => x.id === id);
    if(!s) return;
    document.getElementById('add-src-trigger').style.display = 'none';
    document.getElementById('add-source-panel').style.display = 'flex';
    document.getElementById('src-delete-btn').classList.remove('hidden');
    document.getElementById('src-name').value = s.name;
    document.getElementById('src-url').value = s.url;
    document.getElementById('src-lookup').value = s.lookupurl || '';
    document.getElementById('src-edit-id').value = s.id;
    updateLookupPreview();
    document.getElementById('src-name').focus();
    setTimeout(() => els.paneRight.scrollTop = els.paneRight.scrollHeight, 50);
}

// If the form had focus, it goes back to the button that opened the form.
function closeSourceForm() {
    const panel = document.getElementById('add-source-panel');
    const hadFocus = panel.contains(document.activeElement);
    const editId = document.getElementById('src-edit-id').value;
    panel.style.display = 'none';
    if(app.editMode) document.getElementById('add-src-trigger').style.display = 'block';
    document.getElementById('src-name').value = '';
    document.getElementById('src-url').value = '';
    document.getElementById('src-lookup').value = '';
    document.getElementById('src-edit-id').value = '';
    updateLookupPreview();
    if(hadFocus && app.editMode && !focusKey(els.ctxGrid, `edit:${editId}`)) document.querySelector('#add-src-trigger button').focus();
}

// Shows what the Lookup URL field opens for a sample value.
function updateLookupPreview() {
    const template = document.getElementById('src-lookup').value.trim();
    const cat = app.focusedType;
    const info = ENTITY_INFO[cat];
    let text = '';
    if(template && !info) text = 'Bookmarks only open the Home URL.';
    else if(template) {
        const url = buildSourceUrl({ lookupurl: template }, info.sample, info.types[0], cat, false);
        text = isHttpUrl(url) ? `Preview: ${url}` : 'The Lookup URL must start with http:// or https://';
    }
    document.getElementById('src-preview').innerText = text;
}

function saveSource() {
    const name = document.getElementById('src-name').value.trim();
    const url = document.getElementById('src-url').value.trim();
    const lookup = document.getElementById('src-lookup').value.trim();
    const editId = document.getElementById('src-edit-id').value;
    const cat = app.focusedType;

    if(!name || !url) return showToast("Name and Home URL required", "error");

    const id = editId || name.toUpperCase().replace(/[^A-Z]/g, '').slice(0,5) + Math.floor(Math.random()*10000);
    const source = { id, type: cat, name, url, lookupurl: lookup };
    const err = sourceError(source);
    if(err) return showToast(`Source ${err}`, "error");

    if(editId) {
        const cIdx = app.customSources.findIndex(x => x.id === editId);
        if(cIdx > -1) app.customSources[cIdx] = source;
    } else {
        if(app.customSources.length >= LIMITS.sources) return showToast(`Limit of ${LIMITS.sources} custom sources reached`, "error");
        app.customSources.push(source);
    }
    
    saveState(); buildSourceList(); renderContext(); closeSourceForm(); showToast("Source Saved", "success");
}

function deleteSource() {
    const id = document.getElementById('src-edit-id').value;
    if(!id || !confirm('Delete this custom source?')) return;
    app.customSources = app.customSources.filter(s => s.id !== id);
    saveState(); buildSourceList(); renderContext(); updateStats(); closeSourceForm();
}

function toggleFav(id) {
    const cat = app.focusedType;
    if(!app.favorites[cat]) app.favorites[cat] = [];
    if(app.favorites[cat].includes(id)) app.favorites[cat] = app.favorites[cat].filter(x => x !== id);
    else app.favorites[cat].push(id);
    saveState(); renderContext();
}

function togglePreset(id, num) {
    const sets = app.presets[app.focusedType];
    if(sets[num].includes(id)) sets[num] = sets[num].filter(x => x !== id);
    else sets[num].push(id);
    saveState(); renderContext();
}

// IDs of the sources in a preset. Raw IOC is never selected this way.
function presetIds(cat, num) {
    return app.sources[cat].filter(s => !s.isDirect && app.presets[cat][num].includes(s.id)).map(s => s.id);
}

// Preset 1 is the default selection of every category.
function applyDefaultSelection() {
    CATEGORIES.forEach(cat => { app.selected[cat] = presetIds(cat, 1); });
}

function selectPreset(num) {
    const cat = app.focusedType;
    if(PRESET_NUMS.every(n => app.presets[cat][n].length === 0)) return showToast('No Presets configured. Use Edit mode to setup Presets.', 'warning');
    app.selected[cat] = presetIds(cat, num);
    renderContext(); updateStats();
}

function toggleSelectAll() {
    const cat = app.focusedType;
    if(!app.sources[cat]) return;
    const allIds = app.sources[cat].filter(s => !s.isDirect).map(s => s.id);
    const currentlySelected = app.selected[cat] ||[];
    if(currentlySelected.length > 0) app.selected[cat] = [];
    else app.selected[cat] =[...allIds];
    renderContext(); updateStats();
}

function toggleSort() { app.sortDesc = !app.sortDesc; renderContext(); }
