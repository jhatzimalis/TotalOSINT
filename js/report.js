// === JS: Reporting ===
function setLabelDisabledState(id, disabled) {
    const el = document.getElementById(id);
    if(el) {
        el.disabled = disabled;
        el.parentElement.style.opacity = disabled ? '0.5' : '1';
        el.parentElement.style.textDecoration = disabled ? 'line-through' : 'none';
        if(disabled) el.parentElement.classList.add('disabled-label');
        else el.parentElement.classList.remove('disabled-label');
    }
}

const REPORT_CONTROLS = {
    'rep-quote': 'quote', 'rep-sep-type': 'separator', 'rep-sep-count': 'sepCount', 'rep-list-style': 'listStyle',
    'rep-defang': 'defang', 'rep-refs': 'refs', 'rep-verdict': 'verdict', 'rep-space': 'space', 'rep-simple-refs': 'simpleRefs'
};

function saveReportPref(key, value) {
    app.settings.report = { ...app.settings.report, [key]: value };
    saveState();
}

// Puts the saved preferences back into the report controls. Defang follows the setting unless this report overrides it.
function applyReportPrefs() {
    const prefs = { ...REPORT_DEFAULTS, ...app.settings.report, defang: app.reportDefang ?? app.settings.defang };
    Object.entries(REPORT_CONTROLS).forEach(([id, key]) => {
        const el = document.getElementById(id);
        if(el.type === 'checkbox') el.checked = prefs[key];
        else el.value = prefs[key];
    });
    setRepFormat(prefs.format, false);
}

// save is false when the app picks the format. With Full disabled, Simple is forced, so it is not a preference either.
function setRepFormat(mode, save = true) {
    const changed = document.getElementById('rep-mode').value !== mode;
    if(save && changed && !discardReportEdit()) return;
    if(save && !document.getElementById('fmt-full-btn').disabled) saveReportPref('format', mode);
    document.getElementById('rep-mode').value = mode;
    const fBtn = document.getElementById('fmt-full-btn');
    const sBtn = document.getElementById('fmt-simple-btn');
    if(mode === 'full') { fBtn.classList.add('active'); sBtn.classList.remove('active'); } 
    else { sBtn.classList.add('active'); fBtn.classList.remove('active'); }
    fBtn.setAttribute('aria-pressed', mode === 'full');
    sBtn.setAttribute('aria-pressed', mode === 'simple');
    generateReport();
}

function openReportModal() {
    const isBookmarks = app.focusedType === 'bookmarks';

    if (isBookmarks) {
        const selCount = (app.selected.bookmarks || []).length;
        if (selCount === 0 && app.reportEdits.bookmarks === null) return showToast('No bookmarks selected.', 'warning');
        applyReportPrefs();
        
        document.getElementById('rep-inc-standard').classList.add('hidden');
        document.getElementById('rep-inc-bookmarks').classList.remove('hidden');
        
        setRepFormat('simple', false);
        document.getElementById('fmt-full-btn').disabled = true;
        
        // Disable useless options for bookmarks
        setLabelDisabledState('rep-defang', true);
        setLabelDisabledState('rep-refs', true);
        
        // Ensure simple refs toggle is active and locked since Bookmarks act as references
        document.getElementById('rep-simple-refs').checked = true;
        setLabelDisabledState('rep-simple-refs', true);
        
        setLabelDisabledState('rep-verdict', true);
        setLabelDisabledState('rep-space', true);
        
        document.getElementById('rep-quote').disabled = true;
        document.getElementById('rep-list-style').disabled = true;
        document.getElementById('rep-sep-type').disabled = true;
        document.getElementById('rep-sep-count').disabled = true;
        
        openDialog('report-modal');
        generateReport();
        
        return;
    }

    // Normal IOC Logic
    document.getElementById('rep-inc-standard').classList.remove('hidden');
    document.getElementById('rep-inc-bookmarks').classList.add('hidden');

    const hasItems = cat => app.data[cat].length > 0;
    const hasSources = cat => (app.selected[cat] || []).length > 0;
    const anySrcSel = ENTITY_CATS.some(hasSources);
    const noEnts = !ENTITY_CATS.some(hasItems);
    
    if (noEnts && !anySrcSel && app.reportEdits.ioc === null) {
        return showToast('No data or sources selected for report.', 'warning');
    }

    applyReportPrefs();
    openDialog('report-modal');
    
    if (noEnts) {
        setRepFormat('simple', false);
        document.getElementById('fmt-full-btn').disabled = true;
        document.getElementById('rep-simple-refs').checked = anySrcSel;
    } else {
        document.getElementById('fmt-full-btn').disabled = false;
    }
    
    ENTITY_CATS.forEach(cat => {
        // Preset 1 selects sources in every category, so sources alone only count when there are no entities at all.
        document.getElementById(`rep-inc-${cat}`).checked = noEnts ? hasSources(cat) : hasItems(cat);
        setLabelDisabledState(`rep-inc-${cat}`, !hasItems(cat) && !hasSources(cat));
    });
    
    setLabelDisabledState('rep-refs', !anySrcSel);
    setLabelDisabledState('rep-simple-refs', !anySrcSel);
    
    setLabelDisabledState('rep-verdict', noEnts);
    setLabelDisabledState('rep-space', noEnts);
    setLabelDisabledState('rep-defang', !(anySrcSel || !noEnts)); 
    
    document.getElementById('rep-quote').disabled = noEnts;
    document.getElementById('rep-sep-type').disabled = noEnts;
    document.getElementById('rep-list-style').disabled = noEnts;
    
    if (noEnts) document.getElementById('rep-sep-count').disabled = true;
    else toggleSepCount(); 
    
    generateReport();
}

const reportKind = () => app.focusedType === 'bookmarks' ? 'bookmarks' : 'ioc';

// Shows the generated text, or the user's edited version while there is one.
function showReport(text) {
    app.reportText = text;
    const edited = app.reportEdits[reportKind()];
    document.getElementById('report-output').value = edited ?? text;
    document.getElementById('rep-edited').classList.toggle('hidden', edited === null);
    showDefangNotes();
}

// Says when the report does not follow the Defang setting, and when a query line would find nothing because of it.
function showDefangNotes() {
    const isIoc = reportKind() === 'ioc', on = document.getElementById('rep-defang').checked;
    const note = document.getElementById('rep-defang-note');
    note.classList.toggle('hidden', !isIoc || app.reportDefang === null);
    note.textContent = `Defang is ${on ? 'on' : 'off'} for this report only. The Defang setting is ${app.settings.defang ? 'on' : 'off'}.`;

    const isQuery = document.getElementById('rep-mode').value === 'simple' && document.getElementById('rep-list-style').value.startsWith('query-');
    // Hashes and CVEs are the same either way.
    const changed = ENTITY_CATS.some(cat => document.getElementById(`rep-inc-${cat}`).checked && app.data[cat].some(x => !app.disabled.has(x.val) && defang(x.val) !== x.val));
    document.getElementById('rep-query-note').classList.toggle('hidden', !(isIoc && on && isQuery && changed));
}

// The button next to the query line note. It hides itself, so focus goes to the option it changed.
function useRealValues() {
    const box = document.getElementById('rep-defang');
    box.click();
    box.focus();
}

function editReport(text) {
    app.reportEdits[reportKind()] = text === app.reportText ? null : text;
    document.getElementById('rep-edited').classList.toggle('hidden', text === app.reportText);
}

// Returns false if there are manual edits and the user wants to keep them.
function discardReportEdit() {
    const kind = reportKind();
    if(app.reportEdits[kind] !== null && !confirm('Changing this option rebuilds the report. Discard your edits?')) return false;
    app.reportEdits[kind] = null;
    return true;
}

function regenerateReport() {
    app.reportEdits[reportKind()] = null;
    generateReport();
}

// Every report option except Format, which has its own buttons.
function handleReportOption(e) {
    const el = e.target;
    if(el.id === 'report-output') return;
    const key = REPORT_CONTROLS[el.id];
    if(!discardReportEdit()) {
        if(el.type === 'checkbox') el.checked = !el.checked;
        else el.value = app.settings.report[key] ?? REPORT_DEFAULTS[key];
        return;
    }
    if(key === 'defang') app.reportDefang = el.checked === app.settings.defang ? null : el.checked;
    else if(key) saveReportPref(key, el.type === 'checkbox' ? el.checked : el.value);
    if(el.id === 'rep-sep-type') toggleSepCount();
    else generateReport();
}

function toggleSepCount() {
    const type = document.getElementById('rep-sep-type').value;
    const countEl = document.getElementById('rep-sep-count');
    countEl.disabled = document.getElementById('rep-sep-type').disabled || (type === 'newline' || type === 'comma');
    generateReport();
}

// Defangs only the indicators inside free text, so sentences keep their full stops.
function defangText(text) {
    let out = '', pos = 0;
    tokenize(text).forEach(t => {
        if(t.start < pos) return; // inside the previous one
        out += text.slice(pos, t.start) + defang(cleanInput(text.slice(t.start, t.end)));
        pos = t.end;
    });
    return out + text.slice(pos);
}

// All values of all types on one line, ready to paste into a search. Returns '' if there are no entities.
function buildQueryLine(cats, listStyle, q, defangRep) {
    const joiner = { 'query-or': ' or ', 'query-and': ' and ', 'query-comma': ', ' }[listStyle];
    const entities = cats.flatMap(cat => app.data[cat].filter(x => !app.disabled.has(x.val)).map(x => ({ ...x, cat })));
    if(entities.length === 0) return '';
    const line = entities.map(({ val }) => `${q}${defangRep ? defang(val) : val}${q}`).join(joiner);
    if(!document.getElementById('rep-simple-refs').checked) return line;
    const refs = new Set(entities.flatMap(({ val, sub, cat }) => app.sources[cat].filter(s => app.selected[cat].includes(s.id))
        .map(src => buildSourceUrl(src, val, sub, cat, defangRep)).filter(Boolean)));
    return refs.size ? `${line}\n\nReferences:\n${[...refs].map(u => `- ${u}`).join('\n')}` : line;
}

function generateReport() {
    const isBookmarks = app.focusedType === 'bookmarks';
    const quoteMap = { "":"",'\'':"'",'"':'"', '`':'`' };
    const q = quoteMap[document.getElementById('rep-quote').value] || "";
    const listStyle = document.getElementById('rep-list-style').value;

    // Handle Bookmarks Special Report
    if (isBookmarks) {
        let text = "===== Bookmarks =====";
        const showRefs = document.getElementById('rep-simple-refs').checked;
        
        if (showRefs) {
            const sel = app.selected.bookmarks || [];
            const bms = app.sources.bookmarks.filter(s => sel.includes(s.id));
            if (bms.length > 0) {
                text += "\n\nReferences:\n";
                text += bms.map(b => `- ${b.url}`).join('\n');
            }
        }
        showReport(text);
        return;
    }

    const mode = document.getElementById('rep-mode').value;
    const isFull = mode === 'full';
    
    const fullOpts = document.getElementById('rep-opts-full');
    const simpleOpts = document.getElementById('rep-opts-simple');
    const sepStyle = document.getElementById('rep-style-sep');
    const listStyleDiv = document.getElementById('rep-style-list');

    if (isFull) {
        fullOpts.classList.remove('hidden'); simpleOpts.classList.add('hidden');
        sepStyle.classList.remove('hidden'); listStyleDiv.classList.add('hidden');
    } else {
        fullOpts.classList.add('hidden'); simpleOpts.classList.remove('hidden');
        sepStyle.classList.add('hidden'); listStyleDiv.classList.remove('hidden');
    }

    const defangRep = document.getElementById('rep-defang').checked;
    
    let blocks = [];
    const cats = ENTITY_CATS.filter(cat => document.getElementById(`rep-inc-${cat}`).checked);

    if(!isFull && listStyle.startsWith('query-')) {
        const line = buildQueryLine(cats, listStyle, q, defangRep);
        if(line) return showReport(line);
    }

    cats.forEach(cat => {
        const items = app.data[cat].filter(x => !app.disabled.has(x.val));
        const showRefsSimple = document.getElementById('rep-simple-refs').checked;
        const selIds = app.selected[cat] ||[];
        const onlyRefs = (items.length === 0 && mode === 'simple' && showRefsSimple);

        if(items.length === 0 && (!onlyRefs || selIds.length === 0)) return;
        
        const headerTitle = ENTITY_INFO[cat].title;
        let sectionText = "";
        
        if(isFull) {
            const showRefs = document.getElementById('rep-refs').checked;
            const showVerdict = document.getElementById('rep-verdict').checked;
            const useSpace = document.getElementById('rep-space').checked;
            const sepType = document.getElementById('rep-sep-type').value;
            const sepCount = parseInt(document.getElementById('rep-sep-count').value);
            
            sectionText += `===== ${headerTitle} =====\n\n`;

            let separator = "";
            let fullSep = "";
            
            if (sepType === 'newline') fullSep = useSpace ? "\n\n\n\n" : "\n\n"; 
            else if (sepType === 'comma') fullSep = useSpace ? "\n\n,\n\n" : "\n,\n";
            else {
                let char = '-';
                if(sepType === 'eq') char = '=';
                if(sepType === 'us') char = '_';
                separator = char.repeat(sepCount);
                fullSep = useSpace ? `\n\n${separator}\n\n` : `\n${separator}\n`;
            }

            let entryBlocks =[];

            items.forEach((obj) => {
                let entry = "";
                const val = defangRep ? defang(obj.val) : obj.val;
                const v = app.verdicts.get(obj.val) || { status: 'Untriaged' };
                
                entry += `${obj.sub}: ${q}${val}${q}`;
                if(showVerdict) {
                    entry += `\nVerdict: ${v.status}`;
                    if(v.note) entry += `\nNote: ${defangRep ? defangText(v.note) : v.note}`;
                }
                
                if(showRefs) {
                    const refs = app.sources[cat].filter(s => selIds.includes(s.id))
                        .map(src => buildSourceUrl(src, obj.val, obj.sub, cat, defangRep)).filter(Boolean);
                    if(refs.length > 0) entry += `\nReferences:\n${refs.map(u => `- ${u}`).join('\n')}`;
                }
                entryBlocks.push(entry);
            });
            sectionText += entryBlocks.join(fullSep);
            
        } else {
            sectionText += `===== ${headerTitle} =====`;
            
            if (items.length > 0) {
                sectionText += `\n\n`;
                const groups = {};
                items.forEach(item => { if(!groups[item.sub]) groups[item.sub] =[]; groups[item.sub].push(item.val); });

                let subBlocks =[];

                Object.keys(groups).sort().forEach(sub => {
                    let subBlock = `${TYPE_LABELS[sub]}:\n`; 
                    const subItems = groups[sub].map(val => {
                        const v = defangRep ? defang(val) : val;
                        return `${q}${v}${q}`;
                    });

                    if(listStyle === 'comma') subBlock += subItems.join(', ');
                    else if(listStyle === 'and') subBlock += subItems.join(' and ');
                    else if(listStyle === 'or') subBlock += subItems.join(' or ');
                    else {
                        let prefix = "";
                        if(listStyle === 'bullet-') prefix = "- ";
                        if(listStyle === 'bullet*') prefix = "* ";
                        subBlock += subItems.map(x => prefix + x).join('\n');
                    }
                    subBlocks.push(subBlock);
                });
                sectionText += subBlocks.join('\n\n');
            } else if (!onlyRefs) {
                sectionText += `\n\n(No Entities Extracted)`;
            }
            
            if(showRefsSimple) {
                const activeSrcs = app.sources[cat].filter(s => selIds.includes(s.id));
                
                if (items.length > 0) {
                    let refsBySub = {};
                    items.forEach(obj => {
                         if(!refsBySub[obj.sub]) refsBySub[obj.sub] = new Set();
                         activeSrcs.forEach(src => {
                            const url = buildSourceUrl(src, obj.val, obj.sub, cat, defangRep);
                            if(url) refsBySub[obj.sub].add(url);
                         });
                    });
                    
                    let seenUrls = new Set();
                    let finalUrls =[];
                    Object.keys(refsBySub).sort().forEach(sub => {
                        Array.from(refsBySub[sub]).forEach(u => {
                            if(!seenUrls.has(u)) { seenUrls.add(u); finalUrls.push(u); }
                        });
                    });
                    
                    if(finalUrls.length > 0) {
                        sectionText += "\n\nReferences:\n";
                        sectionText += finalUrls.map(u => `- ${u}`).join('\n');
                    }
                } else {
                    const allUrls = new Set();
                    activeSrcs.forEach(src => {
                        if(!src.isDirect) allUrls.add(defangRep ? defang(src.url) : src.url);
                    });
                    if(allUrls.size > 0) {
                        sectionText += "\n\nReferences:\n";
                        sectionText += Array.from(allUrls).map(u => `- ${u}`).join('\n');
                    }
                }
            }
        }
        blocks.push(sectionText.trim());
    });

    let finalText = blocks.join('\n\n\n');
    if(!finalText) finalText = "No entities selected or available.";
    showReport(finalText);
}

function copyReport() { copyText(document.getElementById('report-output').value); }
