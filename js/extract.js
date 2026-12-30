// === JS: IOC Patterns ===
// Each pattern accepts plain and defanged separators. A match is only a candidate: its parse function in
// TOKEN_TYPES decides whether it is an entity.
const SEP = String.raw`(?:\.|\[\.\]|\(\.\))`;
const COLON = String.raw`(?::|\[:\])`;
const OCTET = '(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)';
const IPV4 = `(?:${OCTET}${SEP}){3}${OCTET}`;
const HOSTNAME = String.raw`(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?${SEP})+(?:xn--[a-z0-9-]{1,58}[a-z0-9]|[a-z]{2,63})\b`;
const URL_USER = String.raw`(?:(?:[\w.~%!$&*+=:-]|\[[.:]\]|\(\.\)){1,100}(?:@|\[@\]))?`;
const URL_HOST = String.raw`(?:\[(?:[0-9a-f:.]|\[[:.]\])+\]|(?:[a-z0-9_-]|${SEP})+)`;

const R = {
    ipv4: new RegExp(String.raw`\b${IPV4}\b`, 'g'),
    // Must not start or end inside a word or next to "::", so code such as Microsoft::Win32 is not a candidate.
    ipv6: new RegExp(String.raw`(?:(?<!\w|::|\[:\]\[:\])(?=[0-9a-f])|(?<![\w:\]])(?=${COLON}))(?:[0-9a-f]{0,4}${COLON}){2,}(?:${IPV4}|[0-9a-f]{1,4}(?!::|\[:\]\[:\])|(?!${COLON}))(?!\w)`, 'gi'),
    // Group 1 is everything before the path.
    url: new RegExp(String.raw`(h(?:tt|xx)ps?(?::\/\/|\[:\/\/\]|\[:\]\/\/)${URL_USER}${URL_HOST}(?:${COLON}\d{1,5})?)(?:[\/?#][^\s<>"'${'`'}]*)?`, 'gi'),
    email: new RegExp(String.raw`(?<![\w.%+-])[a-z0-9_](?:[\w.%+-]|\[\.\]|\(\.\)){0,63}(?:@|\[@\]|\(@\))${HOSTNAME}`, 'gi'),
    domain: new RegExp(String.raw`(?<![\w@.\-\/])(?:${HOSTNAME}|localhost(?![\w-]))`, 'gi'),
    hash: /\b[a-fA-F0-9]{32}\b|\b[a-fA-F0-9]{40}\b|\b[a-fA-F0-9]{64}\b/g,
    cve: /(?<![a-z0-9])CVE-\d{4}-\d{4,19}(?!\d)/gi
};

// === JS: Tokenizer ===
// Undoes defanging of separators. The http scheme is handled in parseUrl.
function cleanInput(val) {
    return val.replace(/\[\.\]|\(\.\)/g, '.').replace(/\[:\/\/\]/g, '://').replace(/\[:\]/g, ':').replace(/\[@\]/g, '@');
}

// Canonical form of an IPv6 address, or '' if it is not one. A bare :: is not an indicator.
function parseIPv6(val) {
    if(val.length > 45) return '';
    try { return new URL(`http://[${val}]/`).hostname.slice(1, -1).replace(/^::$/, ''); } catch(e) { return ''; }
}

function isDomain(val) {
    const tld = val.slice(val.lastIndexOf('.') + 1);
    return val.length <= 253 && (val === 'localhost' || (val.includes('.') && (TLDS.has(tld) || LOCAL_TLDS.includes(tld))));
}

// The entity type of a hostname, or '' if it is not an entity.
function hostType(host) {
    if(/^\d+(\.\d+){3}$/.test(host)) return 'IPv4';
    if(host.includes(':')) return parseIPv6(host) ? 'IPv6' : '';
    return isDomain(host) ? 'Domain' : '';
}

function urlHost(val) {
    try { return new URL(val).hostname.replace(/^\[|\]$|\.$/g, ''); } catch(e) { return ''; }
}

// RFC 1918, loopback, link-local, CGNAT and documentation ranges, as [network, prefix length].
const LOCAL_IPV4 = [['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16], ['127.0.0.0', 8], ['169.254.0.0', 16], ['100.64.0.0', 10],
    ['192.0.2.0', 24], ['198.51.100.0', 24], ['203.0.113.0', 24]].map(([net, bits]) => [ipToInt(net) >>> (32 - bits), 32 - bits]);

function isLocalHost(host) {
    const type = hostType(host);
    if(type === 'IPv4') return LOCAL_IPV4.some(([net, shift]) => ipToInt(host) >>> shift === net);
    if(type === 'IPv6') {
        const ip = parseIPv6(host);
        const mapped = ip.match(/^::ffff:([0-9a-f]+):([0-9a-f]+)$/);
        if(mapped) {
            const [hi, lo] = mapped.slice(1).map(x => parseInt(x, 16));
            return isLocalHost([hi >> 8, hi & 255, lo >> 8, lo & 255].join('.'));
        }
        // ::1, ULA fc00::/7, link-local fe80::/10, documentation 2001:db8::/32
        return ip === '::1' || /^f[cd][0-9a-f]{2}:|^fe[89ab][0-9a-f]:|^2001:db8:/.test(ip);
    }
    return /(^|\.)(localhost|local|internal|lan|home\.arpa)$/.test(host);
}

// Drops punctuation that belongs to the sentence. A closing bracket stays if it was opened inside the URL.
function trimUrl(raw) {
    const count = c => raw.split(c).length - 1;
    const extra = { ')': count(')') - count('('), ']': count(']') - count('['), '}': count('}') - count('{') };
    let end = raw.length;
    while(end > 0) {
        const ch = raw[end - 1];
        if(['[.]', '[:]', '(.)'].includes(raw.slice(end - 3, end))) end -= 3;
        else if('.,;?!:'.includes(ch)) end--;
        else if(extra[ch] > 0) { extra[ch]--; end--; }
        else break;
    }
    return raw.slice(0, end);
}

function parseUrl(m) {
    const raw = trimUrl(m[0]);
    let val = cleanInput(raw);
    if(/^hxxp/i.test(val)) val = val.replace(/(h)(xx)(?=p)/gi, (x, h, xx) => h + (xx === 'XX' ? 'TT' : 'tt'));
    val = val.replace(/^https?/i, scheme => scheme.toLowerCase());
    const host = urlHost(val);
    // An explicit scheme is enough for unlisted TLDs, so internal names such as srv.corp are kept.
    if(!hostType(host) && !/\.[a-z]{2,}$/.test(host)) return null;
    return { sub: 'URL', val, host, length: raw.length, claim: Math.min(raw.length, m[1].length) };
}

function parseEmail(m) {
    const val = cleanInput(m[0]).replace('(@)', '@').toLowerCase();
    const host = val.slice(val.indexOf('@') + 1);
    return isDomain(host) ? { sub: 'Email', val, host } : null;
}

function parseIPv6Match(m) {
    let raw = m[0], val = cleanInput(raw).toLowerCase();
    // "2001:db8::1: text" ends in a colon that is not part of the address.
    if(/[^:]:$/.test(val)) { val = val.slice(0, -1); raw = raw.replace(/(:|\[:\])$/, ''); }
    return parseIPv6(val) ? { sub: 'IPv6', val, host: val, length: raw.length } : null;
}

function parseDomain(m) {
    const val = cleanInput(m[0]).toLowerCase();
    return isDomain(val) ? { sub: 'Domain', val, host: val } : null;
}

// In priority order: a match is dropped if an earlier type claimed part of its text. A URL claims only the part before
// its path, so IOCs in the path or query are found too. Hashes and CVEs count even inside a file name or hostname.
const TOKEN_TYPES = [
    { cat: 'domain', rx: R.url, parse: parseUrl },
    { cat: 'email', rx: R.email, parse: parseEmail },
    { cat: 'ip', rx: R.ipv6, parse: parseIPv6Match },
    { cat: 'domain', rx: R.domain, parse: parseDomain },
    { cat: 'ip', rx: R.ipv4, parse: m => ({ sub: 'IPv4', val: cleanInput(m[0]), host: cleanInput(m[0]) }) },
    { cat: 'hash', rx: R.hash, nested: true, parse: m => ({ sub: { 32: 'MD5', 40: 'SHA-1', 64: 'SHA-256' }[m[0].length], val: m[0].toLowerCase() }) },
    { cat: 'cve', rx: R.cve, nested: true, parse: m => ({ sub: 'CVE', val: m[0].toUpperCase() }) }
];

// Returns every entity in the text as { cat, sub, val, host?, start, end }, in text order. Outer tokens come before
// the tokens inside them. Extraction and highlighting both use this.
function tokenize(text) {
    const claimed = new Uint8Array(text.length);
    const tokens = [];
    TOKEN_TYPES.forEach(({ cat, rx, nested, parse }) => {
        for(const m of text.matchAll(rx)) {
            const start = m.index;
            if(!nested && claimed.subarray(start, start + m[0].length).includes(1)) continue;
            const found = parse(m);
            if(!found) continue;
            const { length = m[0].length, claim = length, ...token } = found;
            if(!nested) claimed.fill(1, start, start + claim);
            tokens.push({ cat, ...token, start, end: start + length });
        }
    });
    return tokens.sort((a, b) => a.start - b.start || b.end - a.end);
}

// Groups tokens into unique entities per category. derived marks entries that exist only because of a URL or email.
function collectEntities(tokens) {
    const { overlap, showLocal } = app.settings;
    const found = Object.fromEntries(ENTITY_CATS.map(cat => [cat, new Map()]));
    const add = (cat, sub, val, host, via) => {
        if(!found[cat].has(val)) found[cat].set(val, { val, sub, local: !!host && isLocalHost(host), via: [], derived: !!via });
        const item = found[cat].get(val);
        if(!via) item.derived = false;
        else if(overlap === 'fold' && !item.via.includes(via)) item.via.push(via);
    };
    tokens.forEach(t => add(t.cat, t.sub, t.val, t.host));
    tokens.filter(t => t.sub === 'URL' || t.sub === 'Email').forEach(({ sub, host }) => {
        const via = sub === 'URL' ? 'URL' : 'email';
        const type = hostType(host);
        // An IP host is always listed: IP sources cannot look up the URL.
        if(type === 'IPv4' || type === 'IPv6') add('ip', type, host, host, via);
        else if(type && overlap === 'fold') add('domain', type, host, host, via);
        else if(type && overlap === 'hide') found.domain.delete(host);
    });
    return Object.fromEntries(ENTITY_CATS.map(cat => [cat, [...found[cat].values()].filter(x => showLocal || !x.local).sort(sortEntities)]));
}

// autoFocus: switch to the category that just gained entities.
function analyzeInput(autoFocus = true) {
    const text = els.input.value;
    const tokens = tokenize(text);
    app.data = collectEntities(tokens);
    highlightInput(text, tokens);

    setTimeout(() => { els.backdrop.scrollTop = els.input.scrollTop; }, 0);

    // Derived entries don't count, so pasting an email focuses Emails and not Domains.
    const counts = Object.fromEntries(ENTITY_CATS.map(cat => [cat, app.data[cat].filter(x => !x.derived).length]));
    if(text.trim()) {
        const newlyAddedType = autoFocus ? ENTITY_CATS.find(cat => counts[cat] > (app.prevCounts[cat] || 0)) : null;
        if (newlyAddedType && newlyAddedType !== app.focusedType) {
            setFocus(newlyAddedType);
        } else if (app.focusedType !== 'bookmarks' && app.data[app.focusedType].length === 0) {
            // Fallback: If currently focused type becomes completely empty, switch to another available type
            const available = ENTITY_CATS.find(cat => app.data[cat].length > 0);
            if (available) setFocus(available);
        }
    }
    app.prevCounts = counts;

    renderStack();
    updateStats();
}

// Builds the backdrop from token offsets. Every piece of text is escaped on its own.
function highlightInput(text, tokens) {
    let html = '', pos = 0;
    tokens.forEach(t => {
        if(t.start < pos) return; // inside the previous mark
        html += `${escapeHTML(text.slice(pos, t.start))}<mark class="type-${t.cat}">${escapeHTML(text.slice(t.start, t.end))}</mark>`;
        pos = t.end;
    });
    els.backdrop.innerHTML = text ? (html + escapeHTML(text.slice(pos))).replace(/\n/g, '<br>') + '<br>' : '';
}
