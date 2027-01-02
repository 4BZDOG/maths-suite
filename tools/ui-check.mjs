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
import { recordLocalExport, LOCAL_USAGE_KEY } from '../payments/usage.js';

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

await check('a school logo shows in the page header and is kept after a reload', DESKTOP, async page => {
    await page.setInputFiles('#logoUpload', crest);
    await page.waitForSelector('#page1 .page-header .head-logo', { state: 'attached' });
    await page.waitForTimeout(900);   // saveState() is debounced
    await page.reload();
    await page.waitForSelector('#page1 .page-header .head-logo', { state: 'attached', timeout: 30000 });
    await page.evaluate(() => document.getElementById('btnRemoveLogo').click());
    want(await page.$$eval('.head-logo', els => els.length), 0, 'logos after Remove');
});

await check('Stage 6: the mark labels and band guide switch off, and the guidelines switch shows', DESKTOP, async page => {
    await page.evaluate(() => { window.setStage('Stage 6'); window.setTopicsAll(true); window.generateAll(); });
    await page.waitForSelector('#page1 .problem-marks', { state: 'attached' });
    want(await page.evaluate(() => document.getElementById('row-guidelines').hidden), false, 'guidelines row hidden');
    await page.evaluate(() => { for (const id of ['showMarks', 'showBandGuide']) document.getElementById(id).click(); });
    want(await page.$$eval('#page1 .problem-marks, #page1 .grade-guide', els => els.length), 0, 'labels and guide');
});

await check('one press exports versions A to D with their keys', DESKTOP, async page => {
    const saved = page.waitForEvent('download', { timeout: 60000 });
    await page.evaluate(() => { window.exportVersions(); });
    await saved;
    await page.waitForFunction(() => /4 worksheets/.test(document.body.innerText), null, { timeout: 30000 });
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

// ── Sidebar review, December 2026 ────────────────────────────────────────────────
const ticked = page => page.$$eval('input[id^="topic-"]:checked', els => els.map(e => e.id));
const byId = (page, id, prop) => page.$eval(`#${id}`, (el, p) => el[p], prop);
const ready = page => page.waitForFunction(() => document.getElementById('loading-overlay')?.style.display === 'none', null, { timeout: 30000 });

await check('Only this ticks the topics for an outcome and unticks the rest', DESKTOP, async page => {
    await page.evaluate(() => { window.toggleTopicExpand('Decimals'); });
    await page.click('#subs-Decimals [data-outcome-key="focus-MA4-FRC-C-01"]');
    want(await ticked(page), ['topic-Decimals', 'topic-Rounding', 'topic-Fractions', 'topic-Percentages', 'topic-Financial-Maths'], 'ticked topics');
    want(await page.evaluate(() => document.activeElement.dataset.outcomeKey), 'focus-MA4-FRC-C-01', 'keyboard focus');
});

await check('a visit to Stage 6 keeps the ticks, Path switch and outcome filter', DESKTOP, async page => {
    await page.evaluate(() => document.getElementById('topic-Integers').click());   // unticked by the teacher
    const four = await ticked(page);
    await page.evaluate(() => { window.setStage('Stage 6'); window.setStage('Stage 4'); });
    want(await ticked(page), four, 'Stage 4 ticks after the visit');
    await page.evaluate(() => {
        window.setStage('Stage 5');
        document.getElementById('include-path-toggle').click();
        window.toggleOutcomeFilter('MA5-IND-C-01', true);
    });
    const five = await ticked(page);
    await page.evaluate(() => { window.setStage('Stage 6'); window.setStage('Stage 5'); });
    want(await ticked(page), five, 'Stage 5 ticks after the visit');
    want(await byId(page, 'include-path-toggle', 'checked'), true, 'Path switch');
    want(await page.locator('.outcome-filter-notice').count(), 1, 'filter notice');
});

await check('a reload on Stage 6 still gives back the last stage as it was left', DESKTOP, async page => {
    await page.evaluate(() => {
        window.setStage('Stage 5');
        document.getElementById('include-path-toggle').click();
        window.toggleOutcomeFilter('MA5-IND-C-01', true);
    });
    const five = await ticked(page);
    await page.evaluate(() => window.setStage('Stage 6'));
    await page.waitForFunction(() => Object.values(localStorage).some(v => v.includes('"leftStage":{"stage":"Stage 5"')));
    await page.reload();
    await page.waitForSelector('#course-picker:not([hidden])', { state: 'attached' });
    await page.waitForSelector('#topic-Std-11-Formulas', { state: 'attached' });
    await page.evaluate(() => window.setStage('Stage 5'));
    want(await ticked(page), five, 'Stage 5 ticks');
    want(await byId(page, 'include-path-toggle', 'checked'), true, 'Path switch');
    want(await page.locator('.outcome-filter-notice').count(), 1, 'filter notice');
});

const TWELVE = { own: '#topic-Std-2-Probability', review: '#topic-Std-11-Formulas' };
await check('Year 12 Standard lists Year 11 as review, ticked apart from Year 11 itself', DESKTOP, async page => {
    await page.evaluate(() => { window.setStage('Stage 6'); window.setTopicsAll(false); document.getElementById('topic-Std-11-Formulas').click(); window.setCourse('std2-12'); });
    want(await page.textContent('#topic-toggles .strand-group:last-child .strand-name'), 'Year 11 Standard review', 'last group');
    want((await ticked(page)).filter(id => /Std-11/.test(id)), [], 'the review starts unticked');
    await page.evaluate(() => window.setTopicsAll(false));
    await page.evaluate(() => window.setTopicsAll(true));
    want([await page.isChecked(TWELVE.own), await page.isChecked(TWELVE.review)], [true, false], 'All leaves the review alone');
    await page.evaluate(() => { window.setTopicsAll(false); document.getElementById('topic-Std-2-Probability').click(); document.getElementById('topic-Std-11-Networks')?.click(); window.generateAll(); });
    await page.waitForFunction(() => /Year 12 Standard 2/.test(document.getElementById('page1').textContent) && !document.getElementById('export-btn-main').disabled);
    const both = await ticked(page);
    await page.evaluate(() => window.setCourse('std-11'));
    want(await ticked(page), ['topic-Std-11-Formulas'], 'Year 11 has its own ticks back');
    await page.evaluate(() => window.setCourse('std2-12'));
    want(await ticked(page), both, 'and so has Year 12');
});

await check('Year 11 Standard is ticked, worked and printed like any stage, and only in its own course', DESKTOP, async page => {
    await page.evaluate(() => window.setStage('Stage 6'));
    want(await page.isChecked('input[name="course-selector"][value="std-11"]'), true, 'Standard comes first');
    want(await page.locator('#topic-Std-11-Formulas').count(), 1, 'tick box');
    await page.evaluate(() => { window.setTopicsAll(false); document.getElementById('topic-Std-11-Formulas').click(); window.generateAll(); });
    await page.waitForFunction(() => /Year 11 Standard · Formulas and equations/.test(document.getElementById('page1').textContent) && !document.getElementById('export-btn-main').disabled);
    want(await page.locator('#p1-area > *').count() > 0 && !/No Easy questions/.test(await page.textContent('#p1-area')), true, 'a page of questions');
    want(await page.isVisible('#difficulty-key'), true, 'difficulty key');
    await page.evaluate(() => window.setCourse('adv-11'));
    want((await ticked(page)).every(id => id.startsWith('topic-Adv-11-')), true, 'Advanced has only its own topics');
    await page.evaluate(() => window.setCourse('std-11'));
    want(await ticked(page), ['topic-Std-11-Formulas'], 'tick kept for the trip back');
});

// Numeracy and Life Skills have no questions. Use another course here if they ever get some.
await check('a course with no questions is greyed out and cannot be chosen', DESKTOP, async page => {
    await page.evaluate(() => window.setStage('Stage 6'));
    const closed = '.course-btn:has(input[value="num-11"])';
    want(await page.isDisabled(`${closed} input`), true, 'Numeracy is disabled');
    want(await page.textContent(`${closed} small`), 'No questions', 'the reason in words');
    await page.click(closed, { force: true });
    want(await page.isChecked('input[value="std-11"]'), true, 'a click changes nothing');
    const open = await page.$$eval('input[name="course-selector"]:not([disabled])', els => els.map(e => e.value));
    await page.focus('input[value="std-11"]');
    for (const id of [...open.slice(1), open[0]]) {   // the arrow keys go round the open courses only
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(v => document.querySelector(`input[name="course-selector"][value="${v}"]`).checked, id);
    }
    want(await page.locator('#topic-toggles input:not([disabled])').count() > 0, true, 'topics to tick');
});

await check('a saved worksheet for a course with no questions opens the nearest one and says so', DESKTOP, async page => {
    const config = { stage: 'Stage 6', course: 'num-12', selectedTopics: {}, selectedOutcomes: {}, settings: {} };
    await page.setInputFiles('#file-input', { name: 'mine.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(config)) });
    await page.waitForFunction(() => /Year 12 Numeracy has no questions/.test(document.getElementById('course-note').textContent));
    want(await page.isChecked('input[value="std2-12"]'), true, 'Standard 2 in its place');
    await page.evaluate(() => window.setCourse('std1-12'));
    want(/Numeracy/.test(await page.textContent('#course-note')), false, 'the note goes with the next choice');
});

await check('a loaded config moves every control, and Undo takes it back', DESKTOP, async page => {
    await page.evaluate(() => window.toggleOutcomeFilter('MA4-FRC-C-01', true));
    const config = { stage: 'Stage 5', selectedTopics: { Indices: true }, selectedOutcomes: {}, questionsPerSet: 2,
        settings: { globalFontScale: 1.2, titleScale: 0.8, paperSize: 'letter' } };
    await page.setInputFiles('#file-input', { name: 'mine.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(config)) });
    await page.waitForFunction(() => /Config loaded/.test(document.body.innerText));
    want(await page.$eval('#preset-select', el => /Stage 5/.test(el.innerHTML)), true, 'presets for the new stage');
    want(await page.textContent('#globalFontScaleVal'), '1.20x', 'text size number');
    want(await page.evaluate(() => document.documentElement.style.getPropertyValue('--page-width')), '215.9mm', 'paper width');
    want(await byId(page, 'questionsPerSet', 'value'), '1', 'two pages stays a Pro choice');
    want(await page.locator('.outcome-filter-notice').count(), 0, 'old filter gone');
    while (await page.isEnabled('#btn-undo') && await page.isChecked('input[value="Stage 5"]')) await page.click('#btn-undo');
    want(await page.isChecked('input[value="Stage 4"]'), true, 'back in Stage 4 after Undo');
});

await check('Undo keeps the open topic open', DESKTOP, async page => {
    await page.evaluate(() => { window.toggleTopicExpand('Fractions'); document.getElementById('topic-Rounding').click(); });
    await page.click('#btn-undo');
    want(await page.isVisible('#subs-Fractions'), true, 'Fractions panel');
    want(await page.getAttribute('#subs-Fractions', 'style'), 'display: block;', 'panel style');
});

await check('All and None act on the topics the filter shows', DESKTOP, async page => {
    await page.click('#topics-none');
    await page.fill('#topic-filter', 'MA4-FRC');
    await page.click('#topics-all');
    want((await ticked(page)).length, 5, 'topics ticked through the filter');
    await page.fill('#topic-filter', '');
    want((await ticked(page)).length, 5, 'topics ticked once the filter clears');
});

await check('ticking a question type ticks its topic and lists its outcomes', DESKTOP, async page => {
    await page.click('#topics-none');
    await page.evaluate(() => window.toggleTopicExpand('Decimals'));
    await page.click('#subs-Decimals .sub-op-row input');
    want(await page.locator('#outcomes-for-Decimals .outcome-row').count() > 0, true, 'outcomes listed');
});

await check('a typed file name stays when the topics change', DESKTOP, async page => {
    await page.evaluate(() => window.switchTab('export'));
    await page.fill('#exportFilename', 'Week 3 quiz');
    await page.evaluate(() => { window.setTopicsAll(false); document.getElementById('topic-Decimals').click(); });
    want(await byId(page, 'exportFilename', 'value'), 'Week 3 quiz', 'file name');
    await page.fill('#exportFilename', '');
    await page.evaluate(() => document.getElementById('topic-Rounding').click());
    want(await byId(page, 'exportFilename', 'value') !== '', true, 'an emptied name follows the title again');
});

await check('a formula hint switch changes the questions on the page', DESKTOP, async page => {
    await page.evaluate(() => {
        window.setTopicsAll(false);
        document.getElementById('topic-Volume').click();
        window.setAllFormulaHints('all', false);
        window.generateAll();
    });
    // Longer questions can leave fewer on the page, so count the hints ("Use V = …"), not the words.
    const text = () => page.$eval('#p1-area', el => (el.textContent.match(/Use /g) || []).length);
    const before = await text();
    await page.evaluate(() => window.setAllFormulaHints('all', true));
    want(await text() > before, true, 'hints appear without Regenerate');
    await page.evaluate(() => window.setAllFormulaHints('all', false));
    want(await text(), before, 'and go again');
});

await check('the grade guide sits at the foot of the page, its sentence level with its arrows', DESKTOP, async page => {
    for (const stage of ['Stage 1', 'Stage 4']) {
        await page.evaluate(s => window.setStage(s), stage);
        await page.waitForFunction(n => document.querySelectorAll('#page1 .guide-step').length === n, stage === 'Stage 1' ? 3 : 5);
        const r = await page.evaluate(() => {
            const box = sel => document.querySelector(sel).getBoundingClientRect();
            const sheet = box('#page1'), mm = sheet.width / 210, svg = box('#page1 .guide-steps'), text = box('#page1 .guide-text');
            return { foot: Math.round((sheet.bottom - svg.bottom) / mm * 2) / 2, height: Math.round(svg.height / mm * 10) / 10, left: Math.round((svg.left - sheet.left) / mm),
                level: Math.abs((svg.top + svg.bottom - text.top - text.bottom) / 2 / mm) < 0.3 };
        });
        want(r, { foot: 12.5, height: 5, left: 10, level: true }, `${stage} guide`);   // mm, as the PDF draws it
    }
});

await check('the export summary, the tabs and the page foot agree', DESKTOP, async page => {
    await page.evaluate(() => window.switchTab('export'));
    want(await page.textContent('#export-pages-text'), '4 pages.', 'pages above Export PDF');
    want(await page.textContent('#page4 .sheet-foot--page'), 'Page 4 of 4', 'key page foot');
    await page.uncheck('#sel-hard');
    want(await page.textContent('#export-pages-text'), '3 pages.', 'with Hard off');
    want(await page.textContent('#page3 .sheet-foot--page'), 'Not in this PDF', 'Hard page foot');
    want(await page.textContent('.page-btn[data-page="3"] .off-tag'), 'Off', 'Hard tab');
    await page.selectOption('#workedPlacement', 'end');
    // The questions are drawn afresh on each visit, so their worked answers take 2 pages or 3.
    const worked = parseInt(await page.textContent('#export-pages-text'), 10) - 3;
    want(worked > 0, true, 'worked answers add pages');
    await page.fill('#bulkCount', '3');
    await page.selectOption('#blankPageMode', 'odd');
    // 3 pages and a blank for each of 3 copies, then 3 worked copies; an odd one has a blank between copies.
    want(await page.textContent('#export-pages-text'), `${12 + 3 * worked + (worked % 2 ? 2 : 0)} pages.`, 'three copies with blanks and worked answers');
    want(await page.isVisible('#row-blank-empty'), true, 'the blank page choice shows');
});

const SESSION = 'puzzleSuiteSession_v1';
/** Reload the app on a plan, with some of the quota used in this browser. */
async function onPlan(page, tier, usage) {
    await page.evaluate(([k, t, uk, u]) => {
        localStorage.setItem(k, JSON.stringify({ userId: null, token: null, expiresAt: null, featureOverrides: null, tier: t }));
        if (u) localStorage.setItem(uk, u);
    }, [SESSION, tier, LOCAL_USAGE_KEY, usage ?? null]);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.getElementById('loading-overlay')?.style.display === 'none', null, { timeout: 30000 });
}

for (const [name, size] of [['phone', PHONE], ['desktop', DESKTOP]]) {
    await check(`${name}: Pro class copies: the overview, the page count and the quota agree`, size, async page => {
        await onPlan(page, 'pro', recordLocalExport(null, { copies: 12 }));
        await page.evaluate(() => window.switchTab('export'));
        await page.evaluate(() => { const e = document.getElementById('sameCount'); e.value = 30; e.oninput(); });
        want(await page.textContent('#export-pages-text'), '91 pages.', '30 × 3 pages and one key');
        want(await page.textContent('#page1 .sheet-foot--page'), 'Page 1 of 3', 'student page foot');
        want(await page.textContent('#page4 .sheet-foot--page'), 'Page 1 of 1', 'key page foot');
        await page.evaluate(() => window.startExport());
        await page.waitForSelector('#print-overview[open]');
        want(await page.textContent('#po-lead'), '30 copies of 1 worksheet, 91 pages in all.', 'lead');
        want(await page.$$eval('.po-times', els => els.map(e => e.textContent)), ['× 30', '× 1'], 'how many of each');
        want(await page.textContent('#po-units'), '4', 'quota');
        want(await page.textContent('#po-week .quota-num'), '44', 'left this week after it');
        want(await page.$$eval('.po-frame', els => els.every(e => e.querySelector('.page')?.getBoundingClientRect().width <= e.getBoundingClientRect().width + 1)), true, 'little pages fit their frames');
        want(await page.evaluate(() => { const d = document.getElementById('print-overview'); return [d.scrollWidth <= d.clientWidth + 1, d.getBoundingClientRect().bottom <= innerHeight, new Set([...document.querySelectorAll('[id]')].map(e => e.id)).size === document.querySelectorAll('[id]').length]; }), [true, true, true], 'fits sideways, fits the height, no id twice');
        await page.fill('#po-each', '12');
        want(await page.textContent('#po-units'), '3', 'quota after a change');
        want(await byId(page, 'sameCount', 'value'), '12', 'the Output tab follows');
        want(await page.isVisible('#po-duplex'), true, 'odd copies offer blank backs');
        await page.click('#po-duplex-btn');
        want(/48 of them|12 of them blank/.test(await page.textContent('#po-pages-list')), true, 'blank backs added');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.querySelector('.po-frame'));   // the little pages go when it closes (its close event comes a moment later)
    });
}

for (const [name, size] of [['phone', PHONE], ['desktop', DESKTOP]]) {
    await check(`${name}: the overview draws the worked answers and formula sheet, and mixes worksheets in turn`, size, async page => {
        await onPlan(page, 'pro', recordLocalExport(null, { copies: 12 }));
        await page.evaluate(() => {
            window.switchTab('export');
            document.getElementById('showFormulaSheet').click();
            const w = document.getElementById('workedPlacement'); w.value = 'each'; w.onchange();
            document.getElementById('quick-worked').click();   // the preview shows the answers: the students' pages must not
        });
        want(await page.isVisible('#row-copies-turn'), false, 'no choice of order for one worksheet');
        await page.evaluate(() => { document.getElementById('sameCount').value = 10; document.getElementById('bulkCount').value = 3; window.renderExportPreview(); });
        await page.evaluate(() => window.showPrintOverview());
        await page.waitForSelector('#print-overview[open]');
        want(await page.locator('.po-frame-icon').count(), 0, 'every part has real pages');
        want(await page.locator('.po-frame .fc-card').count() > 0, true, 'formula cards');
        want(await page.$$eval('.po-group', els => els.map(g => g.querySelectorAll('.problem-worked-answer').length > 0)), [false, true], 'answers on the teacher pages only');
        want(await page.$$eval('.po-stamp', els => els.length > 0 && els.filter(e => e.offsetParent).every(e => e.textContent === 'Worked answers')), true, 'worked pages are stamped');
        want(await page.evaluate(() => { const d = document.getElementById('print-overview'); return [d.scrollWidth <= d.clientWidth + 1, document.querySelector('.po-body').scrollWidth <= document.querySelector('.po-body').clientWidth + 1]; }), [true, true], 'fits sideways');
        await page.check('#po-turn');
        want(/^Worksheets 1 to 3 in turn, 10 times over/.test(await page.textContent('.po-note')), true, 'in turn');
        want(await byId(page, 'copiesInTurn', 'checked'), true, 'the Output tab follows');
        await page.fill('#po-different', '1');
        want(await page.isVisible('#po-turn-row'), false, 'the choice goes with one worksheet');
    });
    await check(`${name}: after a class set prints, the message says what is left and the class size stays`, size, async page => {
        await onPlan(page, 'pro', recordLocalExport(null, { copies: 12 }));
        await page.evaluate(() => { window.switchTab('export'); document.getElementById('sameCount').value = 28; window.renderExportPreview(); });
        want(await page.isVisible('#same-sizes'), false, 'no class size yet');
        await page.evaluate(() => window.showPrintOverview());
        await page.waitForSelector('#print-overview[open]');
        const saved = page.waitForEvent('download', { timeout: 30000 });
        await page.click('#po-export');
        await saved;
        await page.waitForSelector('.toast.success', { timeout: 10000 });
        want((await page.textContent('.toast.success')).trim(), 'Exported 28 copies of 1 worksheet · 85 pages. It used 4 of your quota, and 184 are left this month.', 'message');
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.getElementById('loading-overlay')?.style.display === 'none', null, { timeout: 30000 });
        want(await byId(page, 'sameCount', 'value'), '1', 'a new visit starts at one copy');
        await page.evaluate(() => { window.switchTab('export'); document.querySelector('#same-sizes .size-btn').click(); });
        want([await byId(page, 'sameCount', 'value'), await page.getAttribute('#same-sizes .size-btn', 'aria-pressed')], ['28', 'true'], 'one press brings the class back');
        await page.evaluate(() => window.showPrintOverview());
        await page.click('#po-sizes .size-btn');
        want(await byId(page, 'sameCount', 'value'), '1', 'and a second press takes it off');
    });
}

await check('Free: copies of each is locked, and the overview still opens and can be turned off', DESKTOP, async page => {
    await page.evaluate(() => window.switchTab('export'));
    want(await page.getAttribute('#sameCount', 'aria-disabled'), 'true', 'locked');
    want(await page.isVisible('.pro-badge[data-feature="same_copies"]'), true, 'PRO pill');
    await page.evaluate(() => { document.getElementById('sameCount').value = 30; window.renderExportPreview(); });
    want(await page.textContent('#export-pages-text'), '4 pages.', 'a typed-in count makes no copies');
    await page.fill('#sameCount', '1', { force: true }).catch(() => page.evaluate(() => { document.getElementById('sameCount').value = 1; }));
    await page.click('#export-btn-main');
    await page.waitForSelector('#print-overview[open]');
    want(await page.textContent('#po-units'), '1', 'one worksheet uses 1');
    want(await page.$$eval('.po-group', els => els.length), 1, 'one group for one worksheet');
    await page.uncheck('#po-first');
    await page.click('#po-back');
    await page.evaluate(() => { window._ran = 0; window._puzzleApp.exportPDF = () => { window._ran++; }; });
    await page.click('#export-btn-main');
    want(await page.evaluate(() => [window._ran, document.getElementById('print-overview').open]), [1, false], 'exports at once');
    await page.fill('#bulkCount', '3');
    await page.click('#export-btn-main');
    await page.waitForSelector('#print-overview[open]');
    await page.click('#po-export');
    want(await page.evaluate(() => [window._ran, document.getElementById('print-overview').open]), [2, false], 'exports from the overview');
});

await check('Output fields put themselves right', DESKTOP, async page => {
    await page.evaluate(() => window.switchTab('export'));
    await page.fill('#bulkCount', '999');
    await page.press('#bulkCount', 'Tab');
    want(await byId(page, 'bulkCount', 'value'), '50', 'copies over the most');
    await page.fill('#bulkCount', '');
    await page.press('#bulkCount', 'Tab');
    want(await byId(page, 'bulkCount', 'value'), '1', 'copies left empty');
    await page.fill('#exportFilename', '');
    await page.press('#exportFilename', 'Tab');
    want(await byId(page, 'exportFilename', 'value') !== '', true, 'file name left empty');
    await page.evaluate(() => { document.getElementById('answers-card').open = false; window.switchTab('content'); window.showWorkedSetting(); });
    want(await page.evaluate(() => document.activeElement.id), 'workedPlacement', 'Change opens the folded card');
});

for (const [name, size] of [['phone', PHONE], ['tablet', TABLET], ['desktop', DESKTOP]]) {
    await check(`${name}: the toolbar stays on the screen and zoom stops at its limits`, size, async page => {
        const [w, right] = await page.evaluate(() => [innerWidth, Math.max(...[...document.querySelectorAll('.toolbar-tools button')].map(b => b.getBoundingClientRect().right))]);
        want(right <= w, true, 'tools inside the window');
        want(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no sideways scroll');
        for (let i = 0; i < 25; i++) await page.evaluate(() => document.getElementById('zoom-in').click());
        want(await page.getAttribute('#zoom-in', 'aria-disabled'), 'true', 'zoom in at the most');
        want(await page.getAttribute('#zoom-out', 'aria-disabled'), 'false', 'zoom out still works');
    });
}

await check('the footer guide fits its line in every font, and the sidebar key says the same', DESKTOP, async page => {
    for (const stage of ['Stage 1', 'std1-12', 'adv-12', 'Stage 4']) {
        await page.evaluate(s => {
            window.setStage(s.startsWith('Stage') ? s : 'Stage 6');
            if (!s.startsWith('Stage')) { window.setCourse(s); window.setTopicsAll(true); }
            window.generateAll();
        }, stage);
        const leads = await page.$$eval('.p-spectrum strong', els => els.map(e => e.textContent));
        want(leads.length, 3, `${stage} guides`);
        want(await page.$$eval('#difficulty-key dd > span:last-child', els => els.map(e => e.textContent)), leads, `${stage} key`);
    }
    const fonts = await page.$$eval('#fontSelect option', els => els.map(e => e.value));
    for (const font of fonts) {
        await page.evaluate(f => { const s = document.getElementById('fontSelect'); s.value = f; s.dispatchEvent(new Event('change')); }, font);
        for (const n of [1, 2, 3]) {
            await page.evaluate(k => window.showPage(k), n);
            const over = await page.$eval(`#page${n} .grade-guide`, el => el.querySelector('.guide-text').offsetLeft + el.querySelector('.guide-text').offsetWidth - el.offsetLeft - el.offsetWidth);
            want(over <= 0, true, `${font} page ${n} runs over by ${over}px`);
        }
    }
});

await check('phone: every page tab shows, with the tools in one row under them', PHONE, async page => {
    const [w, key, height] = await page.evaluate(() => [innerWidth, document.querySelector('.page-btn[data-page="4"]').getBoundingClientRect().right, document.querySelector('.preview-toolbar').offsetHeight]);
    want(key <= w, true, 'Key tab inside the window');
    want(height < 130, true, `toolbar height ${height}`);
});

await check('Settings: the hint table shows only where hints exist, and every field has a name', DESKTOP, async page => {
    await page.evaluate(() => { window.switchTab('design'); document.querySelectorAll('#panel-design details').forEach(d => { d.open = true; }); });
    want(await page.isVisible('#formula-table'), true, 'Stage 4 table');
    want(await page.evaluate(() => [...document.querySelectorAll('#panel-design :is(input, select), #panel-export :is(input, select)')].filter(e => !e.labels?.length && !e.getAttribute('aria-label')).map(e => e.id)), [], 'fields with no label');
    await page.evaluate(() => window.setStage('Stage 2'));
    want(await page.isVisible('#formula-table'), false, 'Stage 2 table');
    want(await page.textContent('#formula-none-hint'), 'Stage 2 questions have no formula hints.', 'note');
});

await check('each tab keeps its own scroll position', DESKTOP, async page => {
    const top = () => page.$eval('.scroll-area', el => el.scrollTop);
    await page.$eval('.scroll-area', el => { el.scrollTop = 300; });
    await page.click('#tab-design');
    want(await top(), 0, 'Settings opens at its top');
    await page.click('#tab-content');
    want(await top(), 300, 'Editor where it was left');
});

await check('question counts stay when a code switch changes', DESKTOP, async page => {
    const before = await page.locator('.topic-qcount:not([hidden])').count();
    want(before > 0, true, 'counts at the start');
    await page.evaluate(() => { document.querySelector('[data-code-system][data-scope="sidebar"]').click(); });
    want(await page.locator('.topic-qcount:not([hidden])').count(), before, 'counts after');
});

await check('Path question types sit under their Path heading', DESKTOP, async page => {
    await page.evaluate(() => { window.setStage('Stage 5'); document.getElementById('include-path-toggle').click(); window.toggleTopicExpand('Indices'); });
    want(await page.isVisible('#subs-Indices .subop-path-divider'), true, 'Path heading');
});

await check('the AI button stays hidden while AI drafting is off', DESKTOP, async page => {
    want(await page.isVisible('#btn-ai-generate'), false, 'visible');
});

await check('every sidebar control has a name', DESKTOP, async page => {
    for (const id of ['subs-Decimals', 'panel-design', 'panel-export']) {
        const names = await page.evaluate(panel => {
            if (panel.startsWith('subs')) window.toggleTopicExpand('Decimals');
            else { window.switchTab(panel.slice(6)); document.querySelectorAll(`#${panel} details`).forEach(d => { d.open = true; }); }
            return [...document.querySelectorAll(`#${panel} :is(input, select, button)`)]
                .filter(el => el.getAttribute('aria-hidden') !== 'true' && !el.getAttribute('aria-label') && !el.textContent.trim()
                    && ![...(el.labels ?? [])].some(l => l.textContent.trim()))
                .map(el => el.id || el.className);
        }, id);
        want(names, [], `controls with no name in ${id}`);
    }
});

await check('the sidebar edge is resized from the keyboard', DESKTOP, async page => {
    const width = () => page.$eval('aside', el => Math.round(el.getBoundingClientRect().width));
    const start = await width();
    await page.focus('#sidebar-resizer');
    await page.keyboard.press('ArrowLeft');
    want(await width(), start - 20, 'width after Left');
    await page.dblclick('#sidebar-resizer');
    want(await width(), 480, 'width after a double-click');
});

await check('phone: the hamburger says the drawer is closed at the start', PHONE, async page => {
    want(await page.getAttribute('.toggle-sidebar', 'aria-expanded'), 'false', 'aria-expanded');
    await openDrawer(page);
    want(await page.$eval('main', el => el.inert), true, 'the dimmed page takes no focus');
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.waitForTimeout(100);
    want(await page.$eval('main', el => el.inert), false, 'the page works again on a wide screen');
});

for (const [name, size, rows] of [['phone', PHONE, 5], ['desktop', DESKTOP, 10]]) {
    await check(`${name}: the topic list gets the room (at least ${rows} topics in view)`, size, async page => {
        await openDrawer(page);
        const seen = await page.evaluate(() => {
            const box = document.querySelector('.scroll-area').getBoundingClientRect();
            return [...document.querySelectorAll('.topic-toggle-row')].filter(r => r.getBoundingClientRect().bottom <= box.bottom).length;
        });
        console.log(`  ${seen} topics in view`);
        want(seen >= rows, true, `${seen} in view`);
    });
    await check(`${name}: the topic bar stays in view and nothing runs off the side`, size, async page => {
        await openDrawer(page);
        const r = await page.evaluate(() => {
            const area = document.querySelector('.scroll-area');
            const wide = [];
            for (const s of ['Stage 1', 'Stage 3', 'Stage 5', 'Stage 6']) {
                window.setStage(s);
                document.querySelector('#topic-toggles .topic-expand-btn').click();
                if (area.scrollWidth > area.clientWidth) {
                    const edge = area.getBoundingClientRect().left + area.clientWidth;
                    const out = [...area.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > edge + 0.5);
                    wide.push(`${s} by ${area.scrollWidth - area.clientWidth}: ${out.slice(0, 4).map(e => e.id || e.className || e.tagName).join(', ')}`);
                }
            }
            window.setStage('Stage 5');
            area.scrollTop = 420;
            return { wide, gap: Math.round(document.querySelector('.topic-bar').getBoundingClientRect().top - area.getBoundingClientRect().top) };
        });
        want(r, { wide: [], gap: 0 }, 'overflow and bar');
    });
}

await check('phone: fingers have room (44 px topic rows, 40 px arrows)', PHONE, async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await ready(page);
        const min = sel => page.$$eval(sel, els => Math.min(...els.map(e => e.getBoundingClientRect().height)));
        await openDrawer(page);
        want(await min('.topic-toggle-row') >= 44, true, 'topic rows');
        want(await min('.topic-expand-btn') >= 40, true, 'arrows');
        want(await page.$eval('#topic-filter', el => getComputedStyle(el).fontSize), '16px', 'filter text');
    } finally { await ctx.close(); }
});

await browser.close();
server.close();
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
