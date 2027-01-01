// === JS: Handoff ===
// Passes entities between the Total apps (TotalOSINT, TotalHunt, TotalTriage) from window to window, or through the
// clipboard. A packet is hostile until cleaned, and nothing in it is applied before the user chooses Use. Packets hold
// case data: they stay in memory, and never go into a URL or localStorage.
const PACKET_FROM = { totalosint: 'TotalOSINT', totaltriage: 'TotalTriage', totalhunt: 'TotalHunt' };
const PACKET_LIMITS = { size: 1000000, entities: 1000, value: 2048, note: 10000 };
const HANDOFF = { timeout: 10000 };

const countOf = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const displayText = (s, lines) => showCodes(app.settings.defang ? defangText(s) : s, lines);

// Text becomes a text node, so nothing in it is read as markup.
function makeElement(tag, className, ...children) {
    const el = document.createElement(tag);
    if(className) el.className = className;
    el.append(...children);
    return el;
}

// --- Checking ---
// The entity a value is, or null if the value is not exactly one entity of this type, written as it really is.
function packetEntity(type, sub, value) {
    if(typeof value !== 'string' || !value || value.length > PACKET_LIMITS.value || HIDDEN_CHARS.test(value)) return null;
    if(cleanInput(value) !== value || value.includes('(@)') || /^hxxp/i.test(value)) return null; // defanged
    const t = tokenize(value)[0];
    if(!t || t.start !== 0 || t.end !== value.length || t.cat !== type) return null;
    return sub === undefined || sub === '' || sub === t.sub ? { cat: t.cat, sub: t.sub, val: t.val } : null;
}

// A clean copy of a packet (an object, or its JSON text), or an Error that says why it is refused. Known keys only.
function cleanPacket(data) {
    const fail = msg => { throw new Error(`The handoff was refused: ${msg}.`); };
    let text, j;
    try { text = typeof data === 'string' ? data : JSON.stringify(data); } catch(e) { fail('it cannot be read'); }
    if(typeof text !== 'string') fail('it cannot be read');
    if(text.length > PACKET_LIMITS.size) fail('it is too large (limit 1 MB)');
    try { j = JSON.parse(text); } catch(e) { fail('it is not valid JSON'); }
    if(!isObject(j) || j.app !== 'total' || j.kind !== 'handoff') fail('it is not a handoff packet');
    if(j.v !== 1) fail('its version is not one this copy of TotalOSINT knows');
    if(typeof j.from !== 'string' || !Object.hasOwn(PACKET_FROM, j.from)) fail('the sender is not a known app');
    const isNote = n => n === undefined || (typeof n === 'string' && n.length <= PACKET_LIMITS.note);
    if(!isNote(j.note)) fail('its note is not valid');
    if(!Array.isArray(j.entities) || j.entities.length > PACKET_LIMITS.entities) fail(`entities must be a list of at most ${PACKET_LIMITS.entities}`);

    const res = { from: j.from, note: j.note || '', entities: [], skipped: 0, rejected: 0 };
    const seen = new Set();
    j.entities.forEach(e => {
        if(!isObject(e) || typeof e.type !== 'string') return res.rejected++;
        if(!Object.hasOwn(ENTITY_INFO, e.type)) return res.skipped++;
        const found = packetEntity(e.type, e.sub, e.value);
        const verdict = e.verdict === undefined || e.verdict === '' ? 'Untriaged' : e.verdict;
        if(!found || !VERDICTS.has(verdict) || !isNote(e.note)) return res.rejected++;
        if(seen.has(found.val)) return;
        seen.add(found.val);
        // On one line, so a note cannot add lines of its own to a report.
        res.entities.push({ ...found, verdict, note: showCodes((e.note || '').replace(/\s+/g, ' ').trim()) });
    });
    return res;
}
const looksLikePacket = text => /^\s*\{/.test(text) && /"app"\s*:\s*"total"/.test(text);

// --- Receiving ---
let packet = null; // the one waiting for Use or Ignore

function receivePacket(data) {
    packet = null;
    let clean;
    try { clean = cleanPacket(data); } catch(e) { return showToast(e.message, 'error'); }
    if(!clean.entities.length) return showToast('The handoff held nothing TotalOSINT can use.', 'warning');
    packet = clean;
    renderPacket();
    openDialog('packet-modal');
}

function renderPacket() {
    const { from, note, entities, skipped, rejected } = packet, byId = id => document.getElementById(id);
    byId('packet-from').textContent = `It says it is from ${PACKET_FROM[from]}. That is not proof. Nothing is added until you choose Use.`;
    const problems = [];
    if(rejected) problems.push(`Values refused because they are not valid: ${rejected}`);
    if(skipped) problems.push(`Values skipped because TotalOSINT does not know their type: ${skipped}`);
    byId('packet-problems').replaceChildren(...problems.map(text => makeElement('li', '', text)));
    byId('packet-entities').replaceChildren(...entities.map(e => {
        const li = makeElement('li', '', makeElement('span', 'ent-tag', e.sub), ' ', makeElement('code', '', showCodes(app.settings.defang ? defang(e.val) : e.val)));
        if(e.verdict !== 'Untriaged') li.append(' ', makeElement('b', '', e.verdict));
        if(e.note) li.append(makeElement('div', 'text-muted', displayText(e.note)));
        return li;
    }));
    byId('packet-note').textContent = note.trim() ? `Note, shown only here: ${displayText(note.trim(), true)}` : '';
}

// Adds the values that are not in Raw Data yet. Verdicts and notes the user already has stay.
function usePacket() {
    if(!packet) return;
    const { entities } = packet;
    packet = null;
    closeDialog('packet-modal');

    const have = new Set(tokenize(els.input.value).map(t => t.val));
    const added = entities.filter(e => !have.has(e.val)).map(e => e.val);
    if(added.length) {
        const before = els.input.value;
        els.input.value = `${before}${before && !before.endsWith('\n') ? '\n' : ''}${added.join('\n')}\n`;
    }
    entities.forEach(({ val, verdict, note }) => {
        const mine = app.verdicts.get(val);
        if(verdict !== 'Untriaged' && (!mine || mine.status === 'Untriaged')) verdictOf(val).status = verdict;
        if(note && !mine?.note.trim()) verdictOf(val).note = note;
    });
    analyzeInput();

    const hidden = entities.filter(e => !app.data[e.cat].some(x => x.val === e.val)).length;
    if(hidden) showToast(`Received ${countOf(entities.length, 'value')}. Not listed because of the Local switch or the domain setting: ${hidden}.`, 'warning');
    else showToast(`Received ${countOf(entities.length, 'value')}.`, 'success');
}

function ignorePacket() {
    packet = null;
    closeDialog('packet-modal');
}

// Over http(s) both sides must be on this origin. From disk the origin is "null", and messages are posted to "*".
const fromDisk = () => location.protocol === 'file:';
const originOk = origin => fromDisk() ? origin === 'null' || origin === 'file://' : origin === location.origin;
const targetOrigin = () => fromDisk() ? '*' : location.origin;

// Listens for one packet from the window that opened this one, for a short time.
function startReceiving() {
    const opener = window.opener;
    if(!opener) return;
    let timer = 0;
    const stop = () => {
        window.removeEventListener('message', receive);
        clearTimeout(timer);
        window.opener = null;
    };
    const receive = e => {
        if(e.source !== opener || !originOk(e.origin) || !isObject(e.data) || e.data.kind !== 'handoff') return;
        stop();
        receivePacket(e.data);
    };
    window.addEventListener('message', receive);
    timer = setTimeout(stop, HANDOFF.timeout);
    opener.postMessage({ app: 'total', v: 1, kind: 'ready' }, targetOrigin());
}

// --- Sending ---
// Where a sibling is, or null if the address in Settings must not be opened. It is checked every time.
function siblingUrl(name, setting, base = location.href) {
    const page = new URL(base), disk = page.protocol === 'file:';
    let url;
    try { url = new URL(setting || `../${name}/${disk ? 'index.html' : ''}`, page); } catch(e) { return null; }
    url.hash = '';
    if(url.protocol !== page.protocol) return null;
    // From disk the packet is posted to "*", so never a web address, and not a network share either.
    if(disk) return url.host ? null : url.href;
    return url.origin === page.origin ? url.href : null;
}

function openSibling(id) {
    const { name, setting } = SIBLINGS[id], url = siblingUrl(name, app.settings[setting]);
    if(!url) return showToast(`The ${name} address in Settings cannot be opened from this page.`, 'error');
    openExternal(url);
}

const enabledIn = cats => cats.flatMap(cat => app.data[cat].filter(x => !app.disabled.has(x.val)).map(x => ({ ...x, cat })));

// Always real values, whatever the Defang setting is. tooMany counts what does not fit in one packet.
function makePacket(cats) {
    const all = enabledIn(cats), fits = all.filter(x => x.val.length <= PACKET_LIMITS.value).slice(0, PACKET_LIMITS.entities);
    const entities = fits.map(({ cat, sub, val }) => {
        const { status = 'Untriaged', note = '' } = app.verdicts.get(val) || {};
        return { type: cat, sub, value: val, ...(status !== 'Untriaged' && { verdict: status }), ...(note.trim() && { note: note.trim().slice(0, PACKET_LIMITS.note) }) };
    });
    return { data: { app: 'total', v: 1, kind: 'handoff', from: 'totalosint', entities, note: '' }, tooMany: all.length - fits.length };
}

function openSendDialog() {
    const total = enabledIn(ENTITY_CATS).length, cat = app.focusedType;
    if(!total) return showToast('There are no enabled entities to send.', 'warning');
    const options = [['all', `All types (${total})`]];
    if(cat !== 'bookmarks' && enabledIn([cat]).length) options.push([cat, `${ENTITY_INFO[cat].title} (${enabledIn([cat]).length})`]);
    document.getElementById('send-scope').replaceChildren(...options.map(([value, text]) => {
        const option = makeElement('option', '', text);
        option.value = value;
        return option;
    }));
    sendStatus('');
    openDialog('send-modal');
}

// Says what happened to a handoff. With a packet, it offers the clipboard.
function sendStatus(message, name, data) {
    const copy = document.getElementById('send-copy');
    document.getElementById('send-note').textContent = message;
    copy.classList.toggle('hidden', !data);
    copy.onclick = !data ? null : async () => {
        const copied = await writeClipboard(JSON.stringify(data));
        showToast(copied ? `Copied. Paste it into ${name}.` : 'Copy failed', copied ? 'success' : 'error');
    };
}

// Opens a sibling, waits until it says it is ready, and hands over the entities.
function sendTo(id) {
    const { name, setting } = SIBLINGS[id], scope = document.getElementById('send-scope').value;
    const { data, tooMany } = makePacket(scope === 'all' ? ENTITY_CATS : [scope]), n = countOf(data.entities.length, 'value');
    if(!data.entities.length || JSON.stringify(data).length > PACKET_LIMITS.size) return sendStatus('This does not fit in one handoff. Shorten the notes, turn some entities off, or send one type at a time.');
    const left = tooMany ? ` Left out because they do not fit in one handoff: ${tooMany}.` : '';
    const url = siblingUrl(name, app.settings[setting]);
    if(!url) return sendStatus(`The ${name} address in Settings cannot be opened from this page. Open ${name} yourself and paste the values there.${left}`, name, data);
    // The one window.open without noopener: the two apps talk through it.
    const child = window.open(url, '_blank');
    if(!child) return sendStatus(`The browser did not open ${name}. Allow pop-ups for this page, or copy the values.${left}`, name, data);
    sendStatus(`Waiting for ${name} to take ${n}…${left}`, name, data);

    let timer = 0;
    const stop = () => { window.removeEventListener('message', receive); clearTimeout(timer); };
    const receive = e => {
        if(e.source !== child || !originOk(e.origin) || e.data?.app !== 'total' || e.data.v !== 1 || e.data.kind !== 'ready') return;
        stop();
        child.postMessage(data, targetOrigin());
        sendStatus(`Sent ${n} to ${name}. Choose Use there.${left}`);
    };
    window.addEventListener('message', receive);
    timer = setTimeout(() => {
        stop();
        sendStatus(`${name} did not answer, so nothing was sent. It may be missing, or too old to receive.${left}`, name, data);
        if(!openDialogs.some(d => d.id === 'send-modal')) showToast(`${name} did not answer, so nothing was sent.`, 'error');
    }, HANDOFF.timeout);
}
