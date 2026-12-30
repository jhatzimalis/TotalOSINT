// === JS: Source Catalog ===
// Turns the records in data/sources.js into sources[category]. A customSources list is read too, so the one from a
// backup can be pasted into that file as it is. Invalid records and repeated IDs are skipped and counted.
function buildCatalog(doc) {
    const catalog = perCategory(() => []);
    let skipped = 0;
    [doc?.sources, doc?.customSources].flatMap(list => Array.isArray(list) ? list : []).forEach(s => {
        // Raw IOC has no address of its own, so there is no Home URL to check.
        const isDirect = isObject(s) && s.isDirect === true;
        if(sourceError(isDirect ? { ...s, url: 'https://unused.invalid/' } : s)) { skipped++; return; }
        const { id, type, name, url, lookupurl, transform } = s;
        const all = ENTITY_INFO[type]?.types;
        const types = Array.isArray(s.types) ? s.types.filter(t => all?.includes(t)) : all;
        if((all && !types.length) || catalog[type].some(x => x.id === id)) { skipped++; return; }
        catalog[type].push({ id, name, url, ...(lookupurl && { lookupurl }), ...(types && { types }), ...(transform === 'host' && { transform }), ...(isDirect && { isDirect }) });
    });
    return { catalog, skipped };
}

const { catalog: sources, skipped: skippedSources } = buildCatalog(dataFiles.sources);

function buildSourceList() {
    app.sources = JSON.parse(JSON.stringify(sources));
    app.customSources.forEach(cs => {
        if(app.sources[cs.type] && !app.sources[cs.type].find(x=>x.id===cs.id)) {
            app.sources[cs.type].push({ ...cs, types: ENTITY_INFO[cs.type]?.types, isCustom: true });
        }
    });
    // Deleted sources must not stay selected.
    CATEGORIES.forEach(cat => { app.selected[cat] = app.selected[cat].filter(id => app.sources[cat].some(s => s.id === id)); });
}
