// === JS: App State ===
// Entity categories in stack and report order. types are the values an entity's sub can have.
const ENTITY_INFO = {
    ip: { title: 'IP Addresses', types: ['IPv4', 'IPv6'], sample: '8.8.8.8' },
    domain: { title: 'Domain / URLs', types: ['Domain', 'URL'], sample: 'example.com' },
    hash: { title: 'Hashes', types: ['MD5', 'SHA-1', 'SHA-256'], sample: 'd41d8cd98f00b204e9800998ecf8427e' },
    email: { title: 'Emails', types: ['Email'], sample: 'user@example.com' },
    cve: { title: 'CVEs', types: ['CVE'], sample: 'CVE-2024-3400' }
};
const TYPE_LABELS = {
    IPv4: 'IPv4 addresses', IPv6: 'IPv6 addresses', Domain: 'Domains', URL: 'URLs',
    MD5: 'MD5 hashes', 'SHA-1': 'SHA-1 hashes', 'SHA-256': 'SHA-256 hashes', Email: 'Email addresses', CVE: 'CVEs'
};
const ENTITY_CATS = Object.keys(ENTITY_INFO);
const perCategory = make => Object.fromEntries([...ENTITY_CATS, 'bookmarks'].map(cat => [cat, make(cat)]));

const VERDICTS = new Set(['Untriaged', 'Malicious', 'Suspicious', 'Low-Suspicion', 'Clean', 'Unknown']);

// The other Total apps. setting holds their address, if they are not in a folder of that name next to this one.
const SIBLINGS = {
    totalhunt: { name: 'TotalHunt', setting: 'huntUrl' },
    totaltriage: { name: 'TotalTriage', setting: 'triageUrl' }
};

const PRESET_COLORS = { 1: 'purple', 2: 'blue', 3: 'green', 4: 'yellow', 5: 'orange', 6: 'red' };
const PRESET_NUMS = Object.keys(PRESET_COLORS).map(Number);

const app = {
    data: Object.fromEntries(ENTITY_CATS.map(cat => [cat, []])),
    prevCounts: {},
    verdicts: new Map(), // value -> { status, note }
    disabled: new Set(), // values
    sources: {},          
    customSources: [],    
    favorites: perCategory(() => []),
    presets: perCategory(() => ({})), // filled by loadState
    expanded: new Set(),
    selected: perCategory(() => []),
    focusedType: 'bookmarks', 
    editMode: false,
    sortDesc: false,
    reportEdits: { ioc: null, bookmarks: null }, // manually edited report text. Kept in memory only.
    reportText: '', // the report as generated, without edits
    reportDefang: null, // overrides the Defang setting for the report. Kept in memory only, so it cannot stay off by accident.
    // theme, accent, and defang are shared with the sibling apps and stored apart (SUITE_KEY in storage.js).
    settings: { theme: 'dark', accent: 'blue', defang: true, srcLayoutState: 2, rawLayoutState: 2, overlap: 'fold', showLocal: true, report: {} }
};

const els = {
    input: document.getElementById('raw-input'),
    backdrop: document.getElementById('input-backdrop'),
    stackList: document.getElementById('stack-list'),
    ctxGrid: document.getElementById('ctx-grid'),
    selBar: document.getElementById('sel-bar'),
    selSummary: document.getElementById('sel-summary'),
    selChips: document.getElementById('sel-chips'),
    ctxTitle: document.getElementById('ctx-header-title'),
    paneLeft: document.getElementById('pane-left'),
    paneRight: document.getElementById('pane-right')
};
