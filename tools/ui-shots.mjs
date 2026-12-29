#!/usr/bin/env node
// UI screenshots for review — maths-suite only (not one of the shared shell tools).
//
//   SKIP_SRI=1 bash build.sh && node tools/ui-shots.mjs [outDir=ui-shots] [--log]
//
// Serves dist/, opens the app in headless Chromium at desktop and tablet widths,
// and saves a PNG of each state worth looking at before a UI change merges: the
// sidebar with the usage meter, the Plan and usage dialog (free, nearly full,
// Pro, dark), on desktop and tablet. CI runs it after the contrast check and
// uploads the folder as the "ui-screenshots" artifact of the run. With --log it
// also prints each picture as a JPEG in the job log ("UISHOT <name> <base64>"),
// for a reviewer who can read the run's log but not download its artifacts:
//   gh api repos/OWNER/REPO/actions/jobs/JOB/logs | grep UISHOT
import { CLASS_SIZES_KEY } from '../core/classSizes.js';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, statSync, createReadStream } from 'node:fs';
import { join, resolve, extname, normalize, sep } from 'node:path';
import { recordLocalExport, LOCAL_USAGE_KEY } from '../payments/usage.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const LOG = args.includes('--log');
const OUT = args.find(a => !a.startsWith('--')) || 'ui-shots';
const ROOT = resolve('dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };

function serve() {
    const server = createServer((req, res) => {
        let path;
        try { path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)); } catch { res.writeHead(400); res.end(); return; }
        const file = join(ROOT, path);
        if (!file.startsWith(ROOT + sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
        createReadStream(file).pipe(res);
    });
    return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

const SESSION_KEY = 'puzzleSuiteSession_v1';
const used = (copies, worked = 0) => recordLocalExport(null, { copies, worked });

// name, viewport, stored data, steps in the page after load
const OPEN = "if (document.body.classList.contains('sidebar-closed')) toggleSidebar()";
const SHOTS = [
    { name: 'desktop-editor', vw: [1440, 900], usage: used(2), steps: [] },
    { name: 'desktop-editor-topic', vw: [1440, 900], usage: used(2), steps: ["toggleTopicExpand('Decimals')"] },
    { name: 'desktop-page-foot', vw: [1440, 900], usage: used(2), steps: ["document.querySelector('.scroll-area').scrollTop = 9999", "document.querySelector('.viewport').scrollTop = 9999"] },
    { name: 'desktop-stage1-page-foot', vw: [1440, 900], usage: used(2), steps: ["setStage('Stage 1')", "generateAll()", "showPage(2)", "document.querySelector('.scroll-area').scrollTop = 9999", "document.querySelector('.viewport').scrollTo({ top: 9999, behavior: 'instant' })"] },
    { name: 'phone-editor-end', vw: [390, 844], touch: true, usage: used(2), steps: [OPEN, "document.querySelector('.scroll-area').scrollTop = 9999"] },
    { name: 'desktop-editor-scrolled', vw: [1440, 900], usage: used(2), steps: ["setStage('Stage 5')", "document.querySelector('.scroll-area').scrollTop = 9999"] },
    { name: 'desktop-dark-editor', vw: [1440, 900], dark: true, usage: used(2), steps: ["setStage('Stage 5')", "setIncludePath(true)", "toggleTopicExpand('Indices')", "toggleOutcomeFilter('MA5-IND-C-01', true)"] },
    { name: 'desktop-settings', vw: [1440, 900], usage: used(2), steps: ["switchTab('design')"] },
    { name: 'desktop-settings-formulas', vw: [1440, 900], usage: used(2), steps: ["switchTab('design')", "[...document.querySelectorAll('#panel-design details')].forEach((d, i) => { d.open = i === 2; })", "resetZoom()"] },
    { name: 'desktop-settings-fonts', vw: [1440, 900], usage: used(2), steps: ["switchTab('design')", "[...document.querySelectorAll('#panel-design details')].forEach((d, i) => { d.open = i === 1 || i === 3; })", "showPage(4)", "resetZoom()"] },
    { name: 'desktop-output-end', vw: [1440, 1300], usage: used(2), steps: ["switchTab('export')", "document.getElementById('sel-hard').click()", "document.getElementById('sel-blank').click()", "const w = document.getElementById('workedPlacement'); w.value = 'end'; onWorkedPlacementChange()", "const b = document.getElementById('blankPageMode'); b.value = 'always'; b.onchange()", "document.getElementById('bulkCount').value = 3; renderExportPreview()", "document.querySelector('.scroll-area').scrollTop = 9999", "showPage(6)", "resetZoom()"] },
    { name: 'desktop-dark-settings', vw: [1440, 900], dark: true, usage: used(2), steps: ["switchTab('design')", "[...document.querySelectorAll('#panel-design details')].forEach((d, i) => { d.open = i === 2; })"] },
    { name: 'phone-preview', vw: [390, 844], touch: true, usage: used(2), steps: ["document.getElementById('sel-hard').click()"] },
    { name: 'phone-settings', vw: [390, 844], touch: true, usage: used(2), steps: [OPEN, "switchTab('design')", "[...document.querySelectorAll('#panel-design details')].forEach((d, i) => { d.open = i === 2; })"] },
    { name: 'tablet-preview', vw: [820, 1180], touch: true, usage: used(2), steps: ["resetZoom()"] },
    { name: 'phone-editor', vw: [390, 844], touch: true, usage: used(2), steps: [OPEN] },
    { name: 'phone-editor-topic', vw: [390, 844], touch: true, usage: used(2), steps: [OPEN, "toggleTopicExpand('Decimals')"] },
    { name: 'phone-output', vw: [390, 844], touch: true, usage: used(2), steps: [OPEN, "switchTab('export')"] },
    { name: 'phone-stage6', vw: [390, 844], touch: true, usage: used(2), steps: [OPEN, "setStage('Stage 6')"] },
    { name: 'desktop-year11-standard', vw: [1440, 900], usage: used(2), steps: ["setStage('Stage 6')", "setTopicsAll(false)", "document.getElementById('topic-Std-11-Formulas').click()", "toggleTopicExpand('Std 11 Formulas')", "generateAll()"] },
    { name: 'desktop-output-tab', vw: [1440, 900], usage: used(3, 3), steps: ["switchTab('export')"] },
    { name: 'desktop-output-3-copies', vw: [1440, 900], usage: used(3), steps: ["switchTab('export')", "document.getElementById('bulkCount').value = 3; renderExportPreview()"] },
    { name: 'desktop-meter-open', vw: [1440, 900], usage: used(3), steps: ["switchTab('export')", "document.getElementById('bulkCount').value = 2; renderExportPreview()", "document.getElementById('usage-dock-toggle').click()"] },
    { name: 'desktop-meter-pro', vw: [1440, 900], session: { tier: 'pro' }, usage: used(37), steps: ["switchTab('export')", "document.getElementById('sameCount').value = 30; renderExportPreview()", "document.getElementById('usage-dock-toggle').click()", "document.querySelector('.scroll-area').scrollTop = 420"] },
    { name: 'phone-meter-open', vw: [390, 844], touch: true, session: { tier: 'pro' }, usage: used(37), steps: [OPEN, "switchTab('export')", "document.getElementById('usage-dock-toggle').click()"] },
    { name: 'desktop-overview-free', vw: [1440, 900], usage: used(3), steps: ['showPrintOverview()'] },
    { name: 'desktop-overview-class', vw: [1440, 900], session: { tier: 'pro' }, usage: used(37), steps: ["document.getElementById('sameCount').value = 30", 'showPrintOverview()'] },
    { name: 'desktop-dark-overview', vw: [1440, 900], dark: true, session: { tier: 'pro' }, usage: used(50), steps: ["document.getElementById('sameCount').value = 28; document.getElementById('bulkCount').value = 3", "const w = document.getElementById('workedPlacement'); w.value = 'file'; onWorkedPlacementChange()", "document.getElementById('showFormulaSheet').click()", 'showPrintOverview()'] },
    { name: 'phone-overview', vw: [390, 844], touch: true, session: { tier: 'pro' }, usage: used(37), steps: ["document.getElementById('sameCount').value = 30", 'showPrintOverview()'] },
    { name: 'desktop-overview-worked', vw: [1440, 1000], session: { tier: 'pro' }, usage: used(37), sizes: [28, 24], steps: ["document.getElementById('sameCount').value = 28; document.getElementById('bulkCount').value = 3", "const w = document.getElementById('workedPlacement'); w.value = 'each'; onWorkedPlacementChange()", "document.getElementById('showFormulaSheet').click()", "document.getElementById('copiesInTurn').click()", 'showPrintOverview()'] },
    { name: 'phone-overview-worked', vw: [390, 844], touch: true, session: { tier: 'pro' }, usage: used(37), sizes: [28, 24], steps: ["document.getElementById('sameCount').value = 28; document.getElementById('bulkCount').value = 3", "const w = document.getElementById('workedPlacement'); w.value = 'each'; onWorkedPlacementChange()", "document.getElementById('showFormulaSheet').click()", 'showPrintOverview()', "document.querySelector('#print-overview .pd-body').scrollTop = 420"] },
    { name: 'desktop-output-sizes', vw: [1440, 900], session: { tier: 'pro' }, usage: used(37), sizes: [28, 24], steps: ["switchTab('export')", "document.getElementById('sameCount').value = 28; document.getElementById('bulkCount').value = 3; renderExportPreview()", "document.getElementById('row-copies-turn').scrollIntoView({ block: 'center' })"] },
    { name: 'phone-overview-over', vw: [390, 844], touch: true, usage: used(4), steps: ["document.getElementById('bulkCount').value = 3", 'showPrintOverview()'] },
    { name: 'desktop-over-week', vw: [1440, 900], usage: used(4), steps: ["switchTab('export')", "document.getElementById('bulkCount').value = 3; renderExportPreview()"] },
    { name: 'desktop-dialog-free', vw: [1440, 900], usage: used(4, 2), steps: ['openPlanDialog()'] },
    { name: 'desktop-dialog-yearly', vw: [1440, 900], usage: used(9), steps: ['openPlanDialog()', "setPlanInterval('yearly')"] },
    { name: 'desktop-dialog-pro', vw: [1440, 900], session: { tier: 'pro' }, usage: used(37, 12), steps: ['openPlanDialog()'] },
    { name: 'desktop-dark-dialog', vw: [1440, 900], dark: true, usage: used(6), steps: ['openPlanDialog()'] },
    { name: 'desktop-dark-sidebar', vw: [1440, 900], dark: true, usage: used(6), steps: ["switchTab('export')"] },
    { name: 'desktop-pro-sidebar', vw: [1440, 900], session: { tier: 'pro' }, usage: used(37), steps: ["switchTab('export')"] },
    { name: 'desktop-locked-feature', vw: [1440, 900], usage: used(2), steps: ["switchTab('design')", "document.querySelector('.is-locked[data-feature=\"custom_font\"]')?.click()"] },
    { name: 'desktop-export-refused', vw: [1440, 900], usage: used(5), steps: ["openPlanDialog({ notice: 'You have used all your worksheets for this week. Your weekly allowance resets on Monday 21 December. Pro allows 60 a week.' })"] },
    { name: 'desktop-stage2-editor', vw: [1440, 900], usage: used(0), steps: ["setStage('Stage 2')", "generateAll()", "togglePlannedExpand('s2-ar')"] },
    { name: 'desktop-dark-stage3-editor', vw: [1440, 900], dark: true, usage: used(0), steps: ["setStage('Stage 3')", "generateAll()", "togglePlannedExpand('s3-rqf')"] },
    { name: 'tablet-portrait-stage1-editor', vw: [820, 1180], usage: used(0), steps: ["if (document.body.classList.contains('sidebar-closed')) toggleSidebar()", "setStage('Stage 1')", "generateAll()", "togglePlannedExpand('s1-csq')"] },
    { name: 'desktop-stage6-editor', vw: [1440, 900], usage: used(0), steps: ["setStage('Stage 6')", "setCourse('ls-11')", "generateAll()", "togglePlannedExpand('s6-ls-number')"] },
    { name: 'desktop-dark-stage6-editor', vw: [1440, 900], dark: true, usage: used(0), steps: ["setStage('Stage 6')", "setCourseYear(12)", "setCourse('ext2-12')", "generateAll()", "togglePlannedExpand('s6-ext2-complex')"] },
    { name: 'tablet-landscape', vw: [1024, 768], usage: used(3), steps: ["switchTab('export')"] },
    { name: 'tablet-portrait-sidebar', vw: [820, 1180], usage: used(3), steps: ["if (document.body.classList.contains('sidebar-closed')) toggleSidebar()", "switchTab('export')"] },
    { name: 'tablet-portrait-dialog', vw: [820, 1180], usage: used(3), steps: ['openPlanDialog()'] },
];

mkdirSync(OUT, { recursive: true });
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}/puzzle-suite.html`;
const browser = await chromium.launch();
let failed = 0;
for (const shot of SHOTS) {
    const ctx = await browser.newContext({ viewport: { width: shot.vw[0], height: shot.vw[1] }, ...(shot.touch && { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }) });
    await ctx.addInitScript(([k, v, sk, s, ck, c]) => {
        if (c) localStorage.setItem(ck, JSON.stringify(c));
        localStorage.setItem(k, v);
        if (s) localStorage.setItem(sk, JSON.stringify({ userId: null, token: null, expiresAt: null, featureOverrides: null, ...s }));
    }, [LOCAL_USAGE_KEY, shot.usage ?? '', SESSION_KEY, shot.session ?? null, CLASS_SIZES_KEY, shot.sizes ?? null]);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base);
    await page.waitForFunction(() => !document.getElementById('loading-overlay') || getComputedStyle(document.getElementById('loading-overlay')).display === 'none' || document.getElementById('loading-overlay').style.opacity === '0', null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1200);
    if (shot.dark) await page.evaluate(() => { if (document.body.dataset.theme !== 'dark') window.toggleDarkMode(); });
    for (const step of shot.steps) { await page.evaluate(step); await page.waitForTimeout(250); }
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(OUT, `${shot.name}.png`) });
    if (LOG) {
        const jpg = await page.screenshot({ type: 'jpeg', quality: 70 });
        console.log(`UISHOT ${shot.name} ${jpg.toString('base64')}`);
    }
    if (errors.length) { failed++; console.log(`✗ ${shot.name}: ${errors.join(' | ')}`); } else console.log(`✓ ${shot.name}`);
    await ctx.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
