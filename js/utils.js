// === JS: Utils ===
function escapeHTML(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[&<>'"]/g, tag => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[tag]));
}

function ipToInt(ip) {
    const parts = ip.split('.');
    if (parts.length !== 4) return 0;
    return parts.reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
}

function sortEntities(a, b) {
    if (a.sub !== b.sub) return a.sub.localeCompare(b.sub);
    
    // Sort IPv4 naturally as IP addresses
    if (a.sub === 'IPv4') {
        const ipA = a.val.replace(/[\[\]\(\)]/g, ''); 
        const ipB = b.val.replace(/[\[\]\(\)]/g, '');
        return ipToInt(ipA) - ipToInt(ipB);
    }
    
    // Fallback natural sort for Domains, Hashes, and IPv6
    return a.val.localeCompare(b.val, undefined, { numeric: true, sensitivity: 'base' });
}

function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

function defang(s) {
    return s.replace(/\./g, '[.]').replace(/:/g, '[:]').replace(/@/g, '[@]').replace(/\[:\]\/\//g, '[://]')
        .replace(/(h)(tt)(?=p)/gi, (x, h, tt) => h + (tt === 'TT' ? 'XX' : 'xx'));
}
