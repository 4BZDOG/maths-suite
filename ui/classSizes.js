// ui/classSizes.js — the class sizes used before, as buttons beside a Copies of each field
// (core/classSizes.js). The same buttons serve the Output tab and the print overview.

/**
 * @param {HTMLElement|null} host
 * @param {number[]} sizes    the sizes to offer; none hides the row
 * @param {number} current    the copies set now: its button is pressed, and pressing it goes back to 1
 * @param {(n:number) => void} onPick
 */
export function drawClassSizes(host, sizes, current, onPick) {
    if (!host) return;
    host.hidden = !sizes.length;
    const key = sizes.join();
    if (host.dataset.sizes !== key) {
        host.dataset.sizes = key;
        const label = document.createElement('span');
        label.textContent = sizes.length > 1 ? 'Your class sizes' : 'Your class size';
        host.replaceChildren(label, ...sizes.map(n => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'size-btn';
            b.dataset.n = n;
            b.textContent = n;
            b.setAttribute('aria-label', `${n} copies`);
            return b;
        }));
    }
    // The buttons stay in place while the count changes, so the pressed one keeps the focus.
    for (const b of host.querySelectorAll('.size-btn')) {
        const n = Number(b.dataset.n);
        b.setAttribute('aria-pressed', String(n === current));
        b.onclick = () => onPick(n === current ? 1 : n);
    }
}
