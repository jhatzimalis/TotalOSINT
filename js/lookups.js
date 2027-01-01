// === JS: Lookups ===
function fillTemplate(template, encoded, raw) {
    const full = /\{ioc(_raw)?\}/.test(template) ? template : template + '{ioc}';
    return full.replace(/\{ioc(_raw)?\}/g, (m, isRaw) => isRaw ? raw : encoded);
}

// Returns the URL a source opens for an entity, or '' if the source does not apply to it.
function buildSourceUrl(src, itemVal, itemSub, cat, doDefang) {
    if(src.types && !src.types.includes(itemSub)) return '';
    let u = src.url;
    if(src.isDirect) {
        u = itemVal;
        if(itemSub === 'IPv6') u = `[${u}]`;
        if(itemSub !== 'URL') u = (cat === 'ip' ? 'https://' : 'http://') + u;
    } else if(src.lookupurl) {
        let val = itemVal;
        if(itemSub === 'URL' && src.transform === 'host') {
            val = urlHost(itemVal);
            // The URL has an IP host. That IP has its own entry, and domain sources cannot look it up.
            if(['IPv4', 'IPv6'].includes(hostType(val))) return '';
        }
        // Colons are valid in a path or query, and some sources do not decode them.
        u = fillTemplate(src.lookupurl, itemSub === 'IPv6' ? val : encodeURIComponent(val), val);
    }
    return doDefang ? defang(u) : u;
}

// True if the opened site is chosen by the IOC, as with https://{ioc}/. That is as risky as Raw IOC.
function opensIoc(src) {
    if(src.isDirect) return true;
    if(!src.lookupurl) return false;
    // Browsers ignore extra slashes and read a backslash as a slash, as in https:///host.
    const host = fillTemplate(src.lookupurl, '{ioc}', '{ioc_raw}').match(/^https?:[\/\\]*([^\/\\?#]*)/i)?.[1] || '';
    return host.includes('{ioc_raw}') || /\{ioc\}(:\d*)?$/.test(host);
}

// --- Opening ---
// Without noopener, the opened site could send this tab to a fake copy of the app.
function openExternal(url) { window.open(url, '_blank', 'noopener,noreferrer'); }

// A URL whose query, fragment or user part may hold a token or password.
function mayHoldSecret(val) {
    try { const u = new URL(val); return !!(u.username || u.password || u.search || u.hash.includes('=')); } catch(e) { return false; }
}

function executeInvestigation() {
    const cat = app.focusedType;
    const selIds = app.selected[cat] ||[];
    
    if(cat === 'bookmarks') {
        if(selIds.length === 0) return showToast('Select bookmarks first.', 'error');
        const tools = app.sources.bookmarks.filter(s => selIds.includes(s.id));
        tools.forEach(t => openExternal(t.url));
        return;
    }

    if(selIds.length === 0) return showToast('Select sources first.', 'error');

    const items = app.data[cat].filter(x => !app.disabled.has(x.val));
    const uniqueUrls = new Set();
    const skipped = {}; // entity type -> IDs of the sources that don't apply to it
    let hasDirect = false;
    const sentLocal = new Set(), sentSecret = new Set();
    
    if (items.length > 0) {
        const groupedItems = {};
        items.forEach(obj => {
            if(!groupedItems[obj.sub]) groupedItems[obj.sub] = [];
            groupedItems[obj.sub].push(obj);
        });

        Object.keys(groupedItems).sort().forEach(sub => {
            groupedItems[sub].forEach(obj => {
                app.sources[cat].filter(s => selIds.includes(s.id)).forEach(src => {
                    const url = buildSourceUrl(src, obj.val, obj.sub, cat, false);
                    if(!url) { (skipped[sub] ??= new Set()).add(src.id); return; }
                    if(opensIoc(src)) hasDirect = true;
                    if(src.lookupurl && !src.isDirect) {
                        if(obj.local) sentLocal.add(obj.val);
                        if(obj.sub === 'URL' && src.transform !== 'host' && mayHoldSecret(obj.val)) sentSecret.add(obj.val);
                    }
                    uniqueUrls.add(url);
                });
            });
        });
    } else {
        app.sources[cat].filter(s => selIds.includes(s.id)).forEach(src => {
            if(!src.isDirect) uniqueUrls.add(src.url);
        });
    }

    const urls = Array.from(uniqueUrls);
    Object.entries(skipped).forEach(([sub, ids]) => showToast(`${ids.size} source${ids.size === 1 ? '' : 's'} skipped: not applicable to ${TYPE_LABELS[sub]}`, 'warning'));
    if(urls.length === 0) return showToast('No URLs generated.', 'error');
    
    let warnings =[];
    if(hasDirect) warnings.push("You selected <b>Open Raw IOC (DANGER)</b> or a source whose address is the IOC itself. This will directly open raw IPs/Domains in your browser, which is potentially dangerous and could expose you to malicious content.");
    if(sentLocal.size) warnings.push(`Local or private values to be sent to the selected sites: <b>${sentLocal.size}</b>. This can reveal your internal network. The Local switch hides them.`);
    if(sentSecret.size) warnings.push(`URLs with a query or login part to be sent in full: <b>${sentSecret.size}</b>. They may hold tokens, passwords, or email addresses.`);
    if(urls.length > 20) warnings.push(`You are about to open <b>${urls.length} tabs</b> at once. Your browser may block them or slow down significantly.`);

    if(warnings.length > 0) {
        showWarningModal(warnings.map(w => `<p style="margin-bottom:10px;">${w}</p>`).join(''), () => {
            urls.forEach(openExternal);
        });
        return;
    }
    urls.forEach(openExternal);
}
