// === JS: Validation ===
// Everything read from a backup or from localStorage goes through here. Cleaners copy known keys only.
// They report each problem to fail(message): an import throws on the first one, loading skips the bad value.
const SCHEMA_VERSION = 3;
const CATEGORIES = [...ENTITY_CATS, 'bookmarks'];
const ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;
const LIMITS = { backup: 1000000, sources: 500, ids: 1000, name: 80, url: 2048 };

const REPORT_DEFAULTS = { format: 'full', quote: '', separator: 'newline', sepCount: '3', listStyle: 'bullet-', refs: true, verdict: true, space: false, simpleRefs: false };
const REPORT_VALUES = {
    format: ['full', 'simple'],
    quote: ['', "'", '"', '`'],
    separator: ['newline', 'dash', 'eq', 'us', 'comma'],
    sepCount: ['3', '5', '10', '25', '50', '75'],
    listStyle: ['bullet-', 'bullet*', 'newline', 'comma', 'and', 'or', 'query-or', 'query-and', 'query-comma'],
    refs: [true, false], verdict: [true, false], space: [true, false], simpleRefs: [true, false]
};
const ACCENTS = ['blue', 'teal', 'violet', 'amber', 'rose', 'green']; // colors are in the CSS
// Shared by every Total app on this origin.
const SUITE_VALUES = { theme: ['dark', 'light'], accent: ACCENTS, defang: [true, false] };
const SETTINGS_VALUES = { srcLayoutState: [1, 2, 3], rawLayoutState: [1, 2, 3], overlap: ['separate', 'fold', 'hide'], showLocal: [true, false], guideSeen: [true, false] };

const isObject = v => typeof v === 'object' && v !== null && !Array.isArray(v);

// Control, zero-width, and bidirectional characters can make text look like something else.
const HIDDEN_CHARS = /[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/;
// Shows them as visible codes. Line breaks and tabs stay when lines is true.
const showCodes = (s, lines = false) => s.replace(new RegExp(HIDDEN_CHARS, 'g'),
    c => lines && (c === '\n' || c === '\t') ? c : `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

// Where a sibling app is. Only the shape is checked here: siblingUrl decides each time if it may be opened.
const isAddress = v => typeof v === 'string' && v !== '' && v.length <= 500 && !HIDDEN_CHARS.test(v);

function isHttpUrl(v) {
    if(typeof v !== 'string' || v.length > LIMITS.url || !/^https?:\/\//i.test(v) || /[\x00-\x1f\x7f]/.test(v)) return false;
    try { return ['http:', 'https:'].includes(new URL(v).protocol); } catch(e) { return false; }
}

// Returns what is wrong with a custom source, or '' if it is valid.
function sourceError(s) {
    if(!isObject(s)) return 'is not an object';
    if(typeof s.id !== 'string' || !ID_PATTERN.test(s.id)) return 'has an invalid ID';
    if(!CATEGORIES.includes(s.type)) return 'has an unknown type';
    if(typeof s.name !== 'string' || !s.name.trim() || s.name.length > LIMITS.name) return `needs a name of 1 to ${LIMITS.name} characters`;
    if(!isHttpUrl(s.url)) return 'needs a Home URL that starts with http:// or https://';
    if(s.lookupurl !== undefined && s.lookupurl !== null && s.lookupurl !== '' && !isHttpUrl(fillTemplate(s.lookupurl, 'x', 'x'))) return 'needs a Lookup URL that starts with http:// or https://';
    return '';
}

function cleanSources(list, fail) {
    if(list === undefined || list === null) return [];
    if(!Array.isArray(list)) { fail('Custom sources must be a list'); return []; }
    if(list.length > LIMITS.sources) fail(`More than ${LIMITS.sources} custom sources`);
    return list.slice(0, LIMITS.sources).filter((s, i) => {
        const err = sourceError(s);
        if(err) fail(`Custom source ${i + 1} ${err}`);
        return !err;
    }).map(({ id, type, name, url, lookupurl }) => ({ id, type, name, url, lookupurl: lookupurl || '' }));
}

function cleanIds(list, label, fail) {
    if(list === undefined) return [];
    if(!Array.isArray(list)) { fail(`${label} must be a list`); return []; }
    if(list.length > LIMITS.ids) fail(`${label} has more than ${LIMITS.ids} entries`);
    const ids = list.slice(0, LIMITS.ids).filter(id => typeof id === 'string' && ID_PATTERN.test(id));
    if(ids.length < Math.min(list.length, LIMITS.ids)) fail(`${label} has an invalid ID`);
    return [...new Set(ids)];
}

// Oldest format: one list shared by all categories.
function cleanFavorites(v, fail) {
    if(v !== undefined && v !== null && typeof v !== 'object') fail('Favorites must be an object');
    const get = cat => Array.isArray(v) ? v : isObject(v) ? v[cat] : undefined;
    return Object.fromEntries(CATEGORIES.map(cat => [cat, cleanIds(get(cat), `Favorites (${cat})`, fail)]));
}

// Oldest format: one set of presets shared by all categories.
function cleanPresets(v, fail) {
    if(v !== undefined && v !== null && !isObject(v)) fail('Presets must be an object');
    const root = isObject(v) ? v : {};
    const shared = PRESET_NUMS.some(n => root[n] !== undefined);
    return Object.fromEntries(CATEGORIES.map(cat => {
        let sets = shared ? root : root[cat];
        if(sets !== undefined && !isObject(sets)) fail(`Presets (${cat}) must be an object`);
        if(!isObject(sets)) sets = {};
        return [cat, Object.fromEntries(PRESET_NUMS.map(n => [n, cleanIds(sets[n], `Preset ${n} (${cat})`, fail)]))];
    }));
}

function pickAllowed(v, allowed, label, fail) {
    const res = {};
    Object.keys(allowed).forEach(key => {
        if(v[key] === undefined) return;
        if(allowed[key].includes(v[key])) res[key] = v[key];
        else fail(`${label} "${key}" has an invalid value`);
    });
    return res;
}

function cleanSettings(v, fail) {
    if(v === undefined || v === null) return {};
    if(!isObject(v)) { fail('Settings must be an object'); return {}; }
    const old = { ...v };
    if(old.twoCol !== undefined) old.srcLayoutState = old.twoCol ? 2 : 1;
    if(old.sourceLayoutState !== undefined) old.srcLayoutState = old.sourceLayoutState;
    const res = pickAllowed(old, SETTINGS_VALUES, 'Setting', fail);
    if(isObject(v.report)) res.report = pickAllowed(v.report, REPORT_VALUES, 'Report setting', fail);
    else if(v.report !== undefined) fail('Report settings must be an object');
    Object.values(SIBLINGS).forEach(({ setting, name }) => {
        if(v[setting] === undefined) return;
        if(isAddress(v[setting])) res[setting] = v[setting];
        else fail(`The ${name} address is not valid`);
    });
    return res;
}

function cleanSuite(v, fail) {
    if(v === undefined || v === null) return {};
    if(!isObject(v)) { fail('Suite settings must be an object'); return {}; }
    return pickAllowed(v, SUITE_VALUES, 'Suite setting', fail);
}
