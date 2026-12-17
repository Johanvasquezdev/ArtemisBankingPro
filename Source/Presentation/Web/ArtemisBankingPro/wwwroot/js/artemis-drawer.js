const sidebar = document.getElementById('main-sidebar');
const backdrop = document.getElementById('sidebar-backdrop');
const openButton = document.querySelector('[data-open-sidebar]');
const closeButton = sidebar.querySelector('[data-close-sidebar]');
const desktop = matchMedia('(min-width: 1024px)');

function setDrawer(open, returnFocus = false) {
    const visible = open && !desktop.matches;
    sidebar.classList.toggle('is-open', visible);
    sidebar.inert = !desktop.matches && !visible;
    backdrop.hidden = !visible;
    openButton.setAttribute('aria-expanded', String(visible));
    if (visible) {
        sidebar.setAttribute('role', 'dialog');
        sidebar.setAttribute('aria-modal', 'true');
        closeButton.focus();
    } else {
        sidebar.removeAttribute('role');
        sidebar.removeAttribute('aria-modal');
        if (returnFocus && !desktop.matches) openButton.focus();
    }
}
openButton.addEventListener('click', () => setDrawer(true));
closeButton.addEventListener('click', () => setDrawer(false, true));
backdrop.addEventListener('click', () => setDrawer(false, true));
desktop.addEventListener('change', () => setDrawer(false));
document.addEventListener('keydown', event => {
    if (!sidebar.classList.contains('is-open')) return;
    if (event.key === 'Escape') setDrawer(false, true);
    if (event.key !== 'Tab') return;
    const focusable = Array.from(sidebar.querySelectorAll('a[href], button:not(:disabled)')).filter(el => el.getClientRects().length);
    const next = event.shiftKey ? focusable.at(-1) : focusable[0];
    const boundary = event.shiftKey ? focusable[0] : focusable.at(-1);
    if (document.activeElement === boundary || !sidebar.contains(document.activeElement)) {
        event.preventDefault();
        next.focus();
    }
});
setDrawer(false);
