// === JS: Dialogs & Keyboard ===
const openDialogs = []; // { id, opener }, the topmost last

function openDialog(id) {
    if(openDialogs.some(d => d.id === id)) return;
    openDialogs.push({ id, opener: document.activeElement });
    const overlay = document.getElementById(id);
    overlay.classList.add('open');
    (overlay.querySelector('[data-autofocus]') || dialogControls(id)[0]).focus();
}

// Every way of closing a dialog ends here. Focus returns to the control that opened it.
function closeDialog(id) {
    const index = openDialogs.findIndex(d => d.id === id);
    if(index === -1) return;
    const [{ opener }] = openDialogs.splice(index, 1);
    document.getElementById(id).classList.remove('open');
    if(id === 'guide-modal') {
        app.settings.guideSeen = document.getElementById('guide-hide').checked;
        saveState();
    }
    (opener?.isConnected ? opener : els.input).focus();
}

// The controls Tab can reach in a dialog.
function dialogControls(id) {
    return [...document.getElementById(id).querySelectorAll('button, input, select, textarea, a[href]')]
        .filter(el => !el.disabled && el.type !== 'hidden' && el.getClientRects().length > 0);
}

function trapTab(e, id) {
    const controls = dialogControls(id), first = controls[0], last = controls[controls.length - 1];
    const active = document.activeElement;
    const inside = document.getElementById(id).contains(active);
    if(inside && active !== (e.shiftKey ? first : last)) return;
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
}

function handleGlobalKey(e) {
    if(e.isComposing) return;
    const dialog = openDialogs[openDialogs.length - 1];
    if(dialog) {
        if(e.key === 'Escape') { e.preventDefault(); closeDialog(dialog.id); }
        else if(e.key === 'Tab') trapTab(e, dialog.id);
        return;
    }
    if(e.ctrlKey || e.metaKey) return;
    // e.code is the physical key, so this works in every keyboard layout.
    const digit = /^Digit([1-6])$/.exec(e.code);
    if(e.altKey && e.shiftKey && digit) {
        e.preventDefault();
        if(!e.repeat) selectPreset(Number(digit[1]));
    } else if(e.key === '/' && !e.altKey && !e.target.closest?.('textarea, select, input:not([type="checkbox"])')) {
        e.preventDefault();
        els.input.focus();
    }
}

// The box starts ticked, so by default the guide shows once.
function openGuide() {
    document.getElementById('guide-hide').checked = app.settings.guideSeen ?? true;
    openDialog('guide-modal');
}

// --- Warning dialog ---
function showWarningModal(htmlContent, confirmCallback) {
    document.getElementById('warning-modal-body').innerHTML = htmlContent;
    openDialog('warning-modal');
    document.getElementById('warning-modal-confirm').onclick = () => {
        closeDialog('warning-modal');
        confirmCallback();
    };
}
