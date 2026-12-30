// === JS: UI Rendering ===
function renderRawLayout() { els.paneLeft.className = `pane-left size-${app.settings.rawLayoutState}`; }
function cycleRawLayout() { app.settings.rawLayoutState = app.settings.rawLayoutState >= 3 ? 1 : app.settings.rawLayoutState + 1; saveState(); renderRawLayout(); }

function renderSourceLayout() { els.paneRight.className = `pane-right size-${app.settings.srcLayoutState}`; els.ctxGrid.className = `sources-grid cols-${app.settings.srcLayoutState}`; }
function cycleSourceLayout() { app.settings.srcLayoutState = app.settings.srcLayoutState >= 3 ? 1 : app.settings.srcLayoutState + 1; saveState(); renderSourceLayout(); }

// Rebuilding a list removes the focused control. This moves focus to its replacement, found by data-key.
function keepFocus(container, build) {
    const old = document.activeElement;
    const key = container.contains(old) ? old.dataset.key : undefined;
    const focusVisible = key !== undefined && old.matches(':focus-visible');
    build();
    if(key !== undefined) focusKey(container, key, { preventScroll: true, focusVisible });
}

// Returns false if there is no such control.
function focusKey(container, key, options) {
    const el = [...container.querySelectorAll('[data-key]')].find(x => x.dataset.key === key);
    el?.focus(options);
    return !!el;
}

function renderStack() { keepFocus(els.stackList, buildStack); }

function buildStack() {
    els.stackList.innerHTML = '';
    if(ENTITY_CATS.every(cat => app.data[cat].length === 0)) {
        const hint = document.createElement('p');
        hint.className = 'empty-hint';
        hint.textContent = !els.input.value.trim() ? 'Paste logs, notes, or an alert into Raw Data. IPs, domains, URLs, hashes, emails, and CVEs are listed here.'
            : app.settings.showLocal ? 'No entities found in the raw data.' : 'No entities found in the raw data. Local entities are hidden.';
        els.stackList.appendChild(hint);
    }
    ENTITY_CATS.forEach(cat => {
        const items = app.data[cat] ||[];
        const isFocused = (app.focusedType === cat);
        const isEmpty = items.length === 0;
        
        const card = document.createElement('div');
        card.className = `stack-card ${isFocused ? 'focused' : ''} ${isEmpty ? 'empty' : ''}`;
        card.dataset.cat = cat;

        // The header button is the keyboard control. Its click bubbles up to here.
        card.onclick = function(e) { 
            if(this.contains(e.target) && !e.target.closest('.toggle-circle')) setFocus(cat); 
        };
        
        const title = ENTITY_INFO[cat].title;
        
        card.innerHTML = `
            <button class="stack-header" data-key="card:${cat}" aria-pressed="${isFocused}">
                <span class="stack-title">${title}</span>
                <span class="stack-count">${items.length}</span>
            </button>
            <div class="stack-body"></div>
        `;
        els.stackList.appendChild(card);
        const body = card.querySelector('.stack-body');

        const groups = {};
        items.forEach(item => { if(!groups[item.sub]) groups[item.sub] = []; groups[item.sub].push(item); });

        Object.keys(groups).sort().forEach(sub => {
            const isAllDisabled = groups[sub].every(x => app.disabled[x.val]);
            const newState = isAllDisabled ? false : true; 

            const subHeader = document.createElement('div');
            subHeader.style.cssText = "font-size:0.7rem; font-weight:700; color:var(--text-muted); background:rgba(0,0,0,0.1); padding:4px 12px; border-bottom:1px solid var(--border); text-transform:uppercase; display:flex; justify-content:space-between; align-items:center;";
            
            subHeader.innerHTML = `
                <span>${escapeHTML(sub)}</span>
                <button class="toggle-circle sub-header-toggle ${isAllDisabled ? '' : 'on'}" role="switch" aria-checked="${!isAllDisabled}" data-key="all:${escapeHTML(sub)}" title="Enable/Disable All" aria-label="Enable all ${TYPE_LABELS[sub]}"></button>
            `;
            
            const subToggle = subHeader.querySelector('.toggle-circle');
            subToggle.onclick = (e) => {
                e.stopPropagation();
                groups[sub].forEach(x => { app.disabled[x.val] = newState; });
                renderStack(); updateStats();
            };

            body.appendChild(subHeader);

            groups[sub].forEach(({ val, local, via }, i) => {
                const tags = [...(local ? ['local'] : []), ...via.map(x => `via ${x}`)];
                const displayVal = app.settings.defang ? defang(val) : val;
                const v = app.verdicts[val] || { status: 'Untriaged', note: '' };
                const disabled = app.disabled[val];
                const isExpanded = app.expanded.has(val);
                const vEmojis = { 'Malicious':'⛔','Suspicious':'⚠️','Low-Suspicion':'🟡','Clean':'✅','Unknown':'❓','Untriaged':'' };

                const name = escapeHTML(displayVal), key = escapeHTML(val), rowId = `ent-${sub}-${i}`;

                const row = document.createElement('div');
                row.className = `ent-row ${disabled ? 'disabled' : ''} ${isExpanded ? 'expanded' : ''}`;

                // Clicking anywhere on the row expands it. The expand button does the same for the keyboard.
                row.onclick = () => {
                    if(app.expanded.has(val)) app.expanded.delete(val);
                    else app.expanded.add(val);
                    renderStack();
                };

                row.innerHTML = `
                    <div class="ent-header">
                        <div class="ent-left">
                            <span class="ent-emoji" ${vEmojis[v.status] ? `role="img" aria-label="${v.status}"` : ''}>${vEmojis[v.status] || ''}</span>
                            <button class="ent-val" data-key="copy:${key}" title="Click to Copy" aria-label="Copy ${name}">${name}</button>
                            ${tags.map(t => `<span class="ent-tag">${t}</span>`).join('')}
                        </div>
                        <div class="ent-actions">
                            <button class="toggle-circle ${!disabled ? 'on' : ''}" role="switch" aria-checked="${!disabled}" data-key="toggle:${key}" title="${disabled?'Enable':'Disable'}" aria-label="Enable ${name}"></button>
                            <button class="ent-expand" data-key="expand:${key}" aria-expanded="${isExpanded}" aria-controls="${rowId}" title="Verdict and notes" aria-label="Verdict and notes for ${name}"><span class="ent-arrow"></span></button>
                        </div>
                    </div>
                    <div class="ent-triage-body" id="${rowId}">
                        <label class="sr-only" for="${rowId}-verdict">Verdict for ${name}</label>
                        <select class="form-select" id="${rowId}-verdict" data-key="verdict:${key}" style="width:140px;">
                            <option value="Untriaged">Untriaged</option>
                            <option value="Unknown">❓ Unknown</option>
                            <option value="Clean">✅ Clean</option>
                            <option value="Low-Suspicion">🟡 Low-Suspicion</option>
                            <option value="Suspicious">⚠️ Suspicious</option>
                            <option value="Malicious">⛔ Malicious</option>
                        </select>
                        <label class="sr-only" for="${rowId}-note">Notes for ${name}</label>
                        <input class="form-input" id="${rowId}-note" data-key="note:${key}" style="flex:1; min-width:150px; cursor:text;" placeholder="Notes..." spellcheck="false" autocomplete="off" data-gramm="false" value="${escapeHTML(v.note)}">
                        <button class="icon-btn" title="Copy" aria-label="Copy ${name}">📋</button>
                    </div>
                `;
                
                const valSpan = row.querySelector('.ent-val');
                valSpan.onclick = (e) => { e.stopPropagation(); copyText(val, true); setFocus(cat); };

                const toggleBtn = row.querySelector('.toggle-circle');
                toggleBtn.onclick = (e) => { e.stopPropagation(); toggleDisable(val); setFocus(cat); };

                const triageBody = row.querySelector('.ent-triage-body');
                triageBody.onclick = (e) => { e.stopPropagation(); };

                const select = row.querySelector('select');
                select.value = v.status;
                select.onchange = (e) => updateVerdictStatus(val, e.target.value);

                const input = row.querySelector('input');
                input.oninput = (e) => updateVerdictNote(val, e.target.value);

                const copyBtn = row.querySelector('.icon-btn');
                copyBtn.onclick = () => copyText(val, true);

                body.appendChild(row);
            });
        });
    });
}

function renderContext() { keepFocus(els.paneRight, buildContext); }

function buildContext() {
    const cat = app.focusedType;
    els.ctxTitle.innerText = cat === 'bookmarks' ? 'Bookmarks' : `Sources (${cat.toUpperCase()})`;
    els.ctxGrid.innerHTML = '';
    
    let srcs = app.sources[cat] ||[];
    srcs.sort((a,b) => {
        if(a.isDirect) return 1;
        if(b.isDirect) return -1;
        const favA = app.favorites[cat] && app.favorites[cat].includes(a.id);
        const favB = app.favorites[cat] && app.favorites[cat].includes(b.id);
        if(favA && !favB) return -1;
        if(!favA && favB) return 1;
        
        const nA = a.name.toLowerCase();
        const nB = b.name.toLowerCase();
        return app.sortDesc ? nB.localeCompare(nA) : nA.localeCompare(nB);
    });
    
    srcs.forEach((s) => {
        // In edit mode the icons are the controls, so the box around them is only a group.
        const btn = document.createElement(app.editMode ? 'div' : 'button');
        const isSel = app.selected[cat] && app.selected[cat].includes(s.id);
        const isFav = app.favorites[cat] && app.favorites[cat].includes(s.id);
        const isLookup = !!s.lookupurl;
        
        btn.className = `source-btn ${isSel ? 'selected' : ''} ${app.editMode ? 'edit-mode' : ''}`;
        const id = escapeHTML(s.id), name = escapeHTML(s.name);
        if(app.editMode) {
            btn.setAttribute('role', 'group');
            btn.setAttribute('aria-label', s.name);
        } else {
            btn.dataset.key = `src:${s.id}`;
            btn.setAttribute('aria-pressed', !!isSel);
        }

        let editHtml = '';
        if(app.editMode && s.isCustom) {
            editHtml = `<button class="src-edit-btn" data-action="edit" data-id="${id}" data-key="edit:${id}" title="Edit source" aria-label="Edit ${name}">✏️</button>`;
        }

        const dots = PRESET_NUMS.map(n => {
            const active = !!app.presets[cat]?.[n]?.includes(s.id);
            const cls = `src-preset-dot p${n} ${active ? 'active' : ''}`, label = `Preset ${n}, ${PRESET_COLORS[n]}`;
            return app.editMode
                ? `<button class="${cls}" title="${label}" aria-label="${label}" aria-pressed="${active}" data-action="preset" data-id="${id}" data-preset="${n}" data-key="preset${n}:${id}"></button>`
                : `<span class="${cls}"></span>`;
        });
        const presetHtml = `<div class="src-preset-bar" ${app.editMode ? '' : 'aria-hidden="true"'}>${dots.join('')}</div>`;
        
        let favHtml = '';
        if (app.editMode) favHtml = `<button class="src-fav-icon ${isFav ? '' : 'faded'}" title="Favorite" aria-label="Favorite" aria-pressed="${!!isFav}" data-action="fav" data-id="${id}" data-key="fav:${id}">💙</button>`;
        else if (isFav) favHtml = `<div class="src-fav-icon" role="img" aria-label="Favorite">💙</div>`;
        else favHtml = `<div class="src-fav-icon" aria-hidden="true" style="opacity:0; pointer-events:none;">💙</div>`;

        btn.innerHTML = `
            <span class="src-name" title="${name}">${name}</span>
            <div class="src-icons">
                <div class="src-lookup-icon" aria-hidden="true" style="${isLookup ? '' : 'opacity:0; pointer-events:none;'}">🔍</div>
                ${favHtml}
            </div>
            ${editHtml}
            ${presetHtml}
        `;
        
        if(!app.editMode) {
             btn.onclick = () => {
                if(!app.selected[cat]) app.selected[cat] =[];
                const arr = app.selected[cat];
                if(arr.includes(s.id)) app.selected[cat] = arr.filter(x => x !== s.id);
                else arr.push(s.id);
                renderContext();
                updateStats();
            };
        }
        els.ctxGrid.appendChild(btn);
    });
    renderSelected();
}

// Shows the selected sources as chips. Small screens show the summary line, which opens the chips.
function renderSelected() {
    const cat = app.focusedType;
    const names = app.selected[cat].map(id => app.sources[cat].find(s => s.id === id)).filter(Boolean);
    const count = `${names.length} selected`;
    const hint = names.length ? '' : '<span class="sel-hint">Pick sources below, or a preset above.</span>';
    els.selChips.innerHTML = `<span class="sel-count">${count}</span>${hint}` + names.map(s =>
        `<button class="sel-chip" data-id="${escapeHTML(s.id)}" data-key="chip:${escapeHTML(s.id)}" title="Deselect ${escapeHTML(s.name)}" aria-label="Deselect ${escapeHTML(s.name)}">${escapeHTML(s.name)}</button>`).join('');
    const shown = names.slice(0, 2).map(s => s.name).join(', ');
    els.selSummary.innerHTML = `<span class="sel-names">${escapeHTML(shown ? `${count}: ${shown}` : `${count}. Pick sources or a preset.`)}</span>${names.length > 2 ? `<span>, +${names.length - 2}</span>` : ''}`;
    els.selSummary.disabled = names.length === 0;
    if(names.length === 0) toggleSelectedList(false);
}

function toggleSelectedList(open = !els.selBar.classList.contains('open')) {
    els.selBar.classList.toggle('open', open);
    els.selSummary.setAttribute('aria-expanded', open);
}

// Stops the event for the same reason as handleSourceAction. Focus moves to the next chip for keyboard users.
function handleChipClick(e) {
    const chip = e.target.closest('.sel-chip');
    if(!chip) return;
    e.stopPropagation();
    const cat = app.focusedType;
    const index = app.selected[cat].indexOf(chip.dataset.id);
    app.selected[cat] = app.selected[cat].filter(id => id !== chip.dataset.id);
    renderContext(); updateStats();
    const chips = els.selChips.querySelectorAll('.sel-chip');
    (chips[Math.min(index, chips.length - 1)] || els.ctxGrid.querySelector('button'))?.focus();
}

// One listener for the icons inside source buttons. It stops the event because each action re-renders
// the grid, and the document listener would take the detached target for a click outside the pane.
function handleSourceAction(e) {
    const el = e.target.closest('[data-action]');
    if(!el) return;
    e.stopPropagation();
    const { action, id, preset } = el.dataset;
    if(action === 'edit') openEditSource(app.focusedType, id);
    else if(action === 'fav') toggleFav(id);
    else if(action === 'preset') togglePreset(id, Number(preset));
}

function setFocus(cat) {
    app.focusedType = cat;
    document.querySelectorAll('.stack-card').forEach(c => {
        c.classList.toggle('focused', c.dataset.cat === cat);
        c.querySelector('.stack-header').setAttribute('aria-pressed', c.dataset.cat === cat);
    });
    renderContext();
    updateStats();
    updateLookupPreview();
}

function updateVerdictStatus(val, status) {
    if(!app.verdicts[val]) app.verdicts[val] = { status: 'Untriaged', note: '' };
    app.verdicts[val].status = status;
    app.expanded.add(val);
    renderStack();
}

function updateVerdictNote(val, note) {
    if(!app.verdicts[val]) app.verdicts[val] = { status: 'Untriaged', note: '' };
    app.verdicts[val].note = note;
}

function toggleDisable(val) {
    app.disabled[val] = !app.disabled[val];
    renderStack();
    updateStats();
}

function toggleGlobalDefang(checked) {
    app.settings.defang = checked;
    const sd = document.getElementById('set-defang');
    if(sd) sd.checked = checked;
    const wd = document.getElementById('wb-defang');
    if(wd) wd.checked = checked;
    const rd = document.getElementById('rep-defang');
    if(rd) rd.checked = checked;
    app.settings.report = { ...app.settings.report, defang: checked };
    saveState();
    renderStack();
    generateReport(); 
}

function copyInput() { copyText(els.input.value); }

async function copyText(txt, isEntity = false) {
    if(isEntity && app.disabled[txt]) return showToast('This entity is disabled. Enable it to copy.', 'warning');
    const copied = await writeClipboard(isEntity && app.settings.defang ? defang(txt) : txt);
    showToast(copied ? 'Copied!' : 'Copy failed', copied ? 'success' : 'error');
}

// Resolves to true if the text was copied. The fallback covers http pages and denied permission.
async function writeClipboard(txt) {
    try { await navigator.clipboard.writeText(txt); return true; } catch(e) {}
    const focused = document.activeElement;
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.readOnly = true;
    ta.style.cssText = 'position:fixed; top:0; left:-9999px;';
    document.body.appendChild(ta);
    ta.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch(e) {}
    ta.remove();
    if(focused) focused.focus({ preventScroll: true });
    return copied;
}

function showToast(msg, type) {
    const container = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<span aria-hidden="true">${type==='success'?'✅':type==='warning'?'⚠️':'❌'}</span> <span>${escapeHTML(msg)}</span>`;
    container.appendChild(t);
    
    requestAnimationFrame(() => {
        requestAnimationFrame(() => { t.classList.add('visible'); });
    });
    
    setTimeout(() => {
        t.classList.remove('visible');
        setTimeout(() => t.remove(), 300);
    }, 3000);
}

function updateStats() {
    let totalEnts = 0;
    ENTITY_CATS.forEach(cat => {
        const active = app.data[cat].filter(x=>!app.disabled[x.val]);
        totalEnts += active.length;
    });
    
    document.getElementById('stat-ent').innerText = totalEnts;
    const selIds = app.selected[app.focusedType] ||[];
    document.getElementById('stat-sel').innerText = selIds.length;
    announceCounts();
}

// Tells screen readers the new counts once changes have paused, so typing does not trigger a stream of messages.
let announcedCounts = '';
function countsText() {
    const ents = Number(document.getElementById('stat-ent').innerText), sel = Number(document.getElementById('stat-sel').innerText);
    return `${ents} ${ents === 1 ? 'entity' : 'entities'}. ${els.ctxTitle.textContent}: ${sel} selected.`;
}
const announceCounts = debounce(() => {
    const text = countsText();
    if(text === announcedCounts) return;
    announcedCounts = text;
    document.getElementById('live-counts').textContent = text;
}, 1000);
