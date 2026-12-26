#!/usr/bin/env node
// Sidebar behaviour, checked in a real browser — maths-suite only.
//
//   SKIP_SRI=1 bash build.sh && node tools/ui-check.mjs      (or: npm run check:ui)
//
// Serves dist/, opens the app in headless Chromium and uses the sidebar as a teacher
// would. The unit tests can only read the source for these. The checks were written for
// faults that had already merged. Works offline: nothing here needs the CDN files.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, statSync, createReadStream } from 'node:fs';
import { join, resolve, extname, normalize, sep } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = resolve('dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

const server = createServer((req, res) => {
    const file = join(ROOT, normalize(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(ROOT + sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
    createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/puzzle-suite.html`;
const browser = await chromium.launch();
let failed = 0;

async function check(name, [width, height], fn) {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.getElementById('loading-overlay')?.style.display === 'none', null, { timeout: 30000 });
        await fn(page);
        if (errors.length) throw new Error(`script error: ${errors.join(' | ')}`);
        console.log(`✓ ${name}`);
    } catch (e) {
        failed++;
        console.log(`✗ ${name}: ${e.message}`);
    } finally { await page.close(); }
}
const want = (actual, expected, what) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${what}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
};
const closed = page => page.evaluate(() => document.body.classList.contains('sidebar-closed'));
const settle = page => page.waitForTimeout(450);   // the drawer slides for 300 ms
async function openDrawer(page) {
    if (await closed(page)) await page.click('.toggle-sidebar');
    await settle(page);
}
async function saveSetup(page, name) {
    await page.evaluate(() => { document.getElementById('setup-name').closest('details').open = true; });
    await page.fill('#setup-name', name);
    await page.evaluate(() => window._puzzleApp.saveCurrentSetup());
}

const PHONE = [390, 844], TABLET = [820, 1180], DESKTOP = [1440, 900];

await check('phone: the drawer stays open while its own buttons are used', PHONE, async page => {
    await openDrawer(page);
    await saveSetup(page, 'Year 8');
    await page.click('#setup-delete');
    want(await closed(page), false, 'closed after Delete');
    await page.click('[aria-label="Save configuration"]');
    await settle(page);
    want(await closed(page), false, 'closed after Save config');
});

await check('phone: a tap on the dimmed page, or Escape, closes the drawer', PHONE, async page => {
    await openDrawer(page);
    want(await page.getAttribute('.toggle-sidebar', 'aria-expanded'), 'true', 'aria-expanded when open');
    await page.mouse.click(380, 600);
    want(await closed(page), true, 'closed after a tap outside');
    await openDrawer(page);
    await page.keyboard.press('Escape');
    want(await closed(page), true, 'closed after Escape');
    want(await page.getAttribute('.toggle-sidebar', 'aria-expanded'), 'false', 'aria-expanded when closed');
});

await check('phone: the closed drawer takes no keyboard focus', PHONE, async page => {
    await settle(page);
    for (let i = 0; i < 8; i++) {
        await page.keyboard.press('Tab');
        want(await page.evaluate(() => !!document.activeElement.closest('aside')), false, `Tab stop ${i + 1} is in the drawer`);
    }
});

for (const [name, size] of [['small phone', [320, 640]], ['phone', PHONE], ['tablet', TABLET], ['desktop', DESKTOP]]) {
    await check(`${name}: every topic's expand arrow is inside the sidebar`, size, async page => {
        await openDrawer(page);
        const out = await page.evaluate(() => {
            const area = document.querySelector('.scroll-area');
            const edge = area.getBoundingClientRect().right - parseFloat(getComputedStyle(area).paddingRight);
            document.querySelectorAll('.topic-expand-btn').forEach(b => { b.style.minWidth = '22px'; });   // its width with the icon font loaded
            return [...document.querySelectorAll('.topic-expand-btn')].filter(b => b.getBoundingClientRect().right > edge).length;
        });
        want(out, 0, 'arrows cut off');
    });
}

await check('the preset picker keeps its choice after a redraw', DESKTOP, async page => {
    const [before, after] = await page.evaluate(() => {
        const sel = document.getElementById('preset-select');
        sel.selectedIndex = 3;
        const id = sel.value;
        window.setTopicsAll(false);
        window._puzzleApp.undo();
        return [id, document.getElementById('preset-select').value];
    });
    want(after, before, 'chosen preset');
});

await check('no question counts stay once nothing is generated', DESKTOP, async page => {
    await page.evaluate(() => { window.setTopicsAll(false); window._puzzleApp.generateAll(); });
    want(await page.locator('.topic-qcount:not([hidden])').count(), 0, 'counts still shown');
});

await check('a second saved setup is a Pro feature', DESKTOP, async page => {
    await saveSetup(page, 'One');
    await saveSetup(page, 'Two');
    want(await page.$$eval('#setup-select option', els => els.map(e => e.textContent)), ['One'], 'saved setups');
    want(await page.locator('dialog[open]').count(), 1, 'Plan and usage opened');
});

await check('Confirm delete is disarmed when another setup is saved', DESKTOP, async page => {
    await page.goto(`${url}?admin=maths-admin-2026`, { waitUntil: 'domcontentloaded' });   // more than one setup is Pro
    await page.waitForFunction(() => document.getElementById('loading-overlay')?.style.display === 'none', null, { timeout: 30000 });
    await saveSetup(page, 'One');
    await page.click('#setup-delete');
    await saveSetup(page, 'Two');
    want((await page.innerText('#setup-delete')).trim(), 'Delete', 'button label');
});

await check('moving a page moves its preview tab', DESKTOP, async page => {
    await page.evaluate(() => window.switchTab('export'));
    const tabs = () => page.$$eval('.page-tabs .page-btn', els => els.map(e => e.dataset.page).filter(p => p <= 3));
    want(await tabs(), ['1', '2', '3'], 'tabs at the start');
    await page.click('[data-page="easy"] .sortable-move--down');
    want(await tabs(), ['2', '1', '3'], 'tabs after Move down');
    await page.click('[data-page="easy"] .sortable-move--up');
    want(await tabs(), ['1', '2', '3'], 'tabs after Move up');
    want(await page.evaluate(() => document.activeElement.className), 'sortable-move sortable-move--down', 'focus when Up is hidden');
});

// A picture file for the watermark, as a teacher would choose it. The SVG has no pixels of its own.
const crest = { name: 'crest.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><ellipse cx="150" cy="100" rx="140" ry="90" fill="#143c8c"/></svg>') };
const watermarks = page => page.$$eval('.watermark-img', els => els.map(e => e.style.display === 'block' && e.getAttribute('src').slice(0, 15)));

await check('a watermark previews where the PDF prints it, on every page', DESKTOP, async page => {
    await page.setInputFiles('#bgUpload', crest);
    await page.waitForFunction(() => document.querySelector('.file-upload-wrapper.has-watermark'));
    // An SVG is redrawn as a PNG, which the PDF can hold.
    want(await watermarks(page), Array(5).fill('data:image/png;'), 'pictures');
    const mm = await page.evaluate(() => {
        const sheet = document.getElementById('page1').getBoundingClientRect(), r = document.querySelector('#page1 .watermark-img').getBoundingClientRect(), k = 210 / sheet.width;
        return [r.width * k, r.height * k, (r.left + r.width / 2 - sheet.left) * k, (r.top + r.height / 2 - sheet.top) * k].map(v => Math.round(v * 2) / 2);
    });
    want(mm, [150, 200, 105, 148.5], 'box and centre in mm');
    await page.evaluate(() => document.getElementById('btnRemoveWatermark').click());   // its tab is closed
    want(await watermarks(page), Array(5).fill(false), 'pictures after Remove');
});

await check('a file that is not a picture is refused', DESKTOP, async page => {
    await page.setInputFiles('#bgUpload', { name: 'crest.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
    await page.waitForFunction(() => /can't be opened/.test(document.body.innerText));
    want(await watermarks(page), Array(5).fill(false), 'pictures');
});

for (const [how, change] of [
    ['topic', () => window._puzzleApp.setTopicsAll(false)],
    ['stage', () => window._puzzleApp.setStage('Stage 5')],
    ['saved setup', () => {
        // Saved with nothing but the last topic, then applied over the full selection.
        window._puzzleApp.setTopicsAll(false);
        [...document.querySelectorAll('input[id^="topic-"]')].at(-1).click();
        document.getElementById('setup-name').value = 'One topic';
        window._puzzleApp.saveCurrentSetup();
        window._puzzleApp.undo(); window._puzzleApp.undo();
        window._puzzleApp.loadSavedSetup();
    }],
]) {
    await check(`Undo brings back a question locked before a ${how} change`, DESKTOP, async page => {
        const locked = () => page.$$eval('.problem-item.is-locked .problem-clue', els => els.map(e => e.textContent));
        await page.evaluate(() => {   // a fixed seed, so the locked question is never from the last topic
            const seed = document.getElementById('seed-input');
            seed.value = '7';
            seed.dataset.auto = 'false';
            window._puzzleApp.generateAll();
            window._puzzleApp.toggleLockQuestion('Medium', 2);
        });
        const before = await locked();
        want(before.length, 1, 'locked at the start');
        await page.evaluate(change);
        // Leave one other topic ticked, so the sheet regenerates without the locked one.
        await page.evaluate(() => {
            const box = [...document.querySelectorAll('input[id^="topic-"]')].at(-1);
            if (!box.checked) box.click();
        });
        await page.waitForTimeout(700);
        await page.evaluate(() => window._puzzleApp.generateAll());   // topic ticks wait for Regenerate
        want((await locked()).includes(before[0]), false, 'still locked after the change');
        await page.evaluate(() => { while (!document.getElementById('btn-undo').disabled) window._puzzleApp.undo(); });
        want(await locked(), before, 'locked after Undo');
    });
}

await browser.close();
server.close();
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
