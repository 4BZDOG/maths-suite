// Search and sharing setup: the <head> tags, the sitemap and the static files
// they point to. Guards against a tag going missing in an edit, the site
// address drifting between files, and the build not shipping a file the
// <head> links to.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const exists = rel => existsSync(new URL(`../${rel}`, import.meta.url));

const SITE = 'https://4bzdog.github.io/maths-suite/';
const APP = `${SITE}puzzle-suite.html`;

const html = read('puzzle-suite.html');
const head = html.slice(0, html.indexOf('</head>'));
const index = read('index.html');
const sitemap = read('static/sitemap.xml');

const meta = (attr, name) => {
    const m = head.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`));
    return m ? m[1] : null;
};
const decode = s => s.replace(/&amp;/g, '&');

test('the page is marked as Australian English', () => {
    assert.match(html, /<html lang="en-AU">/);
    assert.match(index, /<html lang="en-AU">/);
});

test('title and description are a useful length for search results', () => {
    const title = decode(head.match(/<title>([^<]*)<\/title>/)[1]);
    assert.ok(title.length >= 30 && title.length <= 65, `title is ${title.length} chars: ${title}`);
    assert.match(title, /NSW/);
    assert.match(title, /Worksheet/i);
    const desc = meta('name', 'description');
    assert.ok(desc, 'missing meta description');
    assert.ok(desc.length >= 120 && desc.length <= 230, `description is ${desc.length} chars`);
    assert.match(desc, /Stage 4/);
    assert.match(desc, /NESA/);
});

test('every page and share tag gives the same years, and says which senior course is covered', () => {
    const files = ['index.html', 'puzzle-suite.html', 'static/nsw-maths-worksheets.html'];
    for (const f of files) {
        const page = read(f), top = page.slice(0, page.indexOf('</head>') + 1 || page.length);
        for (const [, t] of top.matchAll(/(?:<title>|(?:og|twitter):title" content=")([^<"]*)/g)) assert.match(t, /Years 1(?:–| to )12/, `${f}: ${t}`);
        for (const [, d] of top.matchAll(/(?:name="|og:|twitter:)description" content="([^"]*)/g)) assert.match(d, /Mathematics Standard and Advanced (?:in |\()Years 11 and 12\)? and Extension 1 (?:in |\()Year 11/, `${f}: ${d}`);
    }
    assert.match(JSON.parse(read('static/site.webmanifest')).description, /Mathematics Standard and Advanced in Years 11 and 12 and Extension 1 in Year 11/);
});

test('the app page and the root both point search engines at one address', () => {
    const canon = head.match(/<link rel="canonical" href="([^"]+)">/)[1];
    assert.equal(canon, APP);
    assert.equal(index.match(/<link rel="canonical" href="([^"]+)">/)[1], APP);
    assert.equal(meta('property', 'og:url'), APP);
});

test('every absolute address on this site uses the one site base', () => {
    const urls = [head, index, sitemap]
        .flatMap(s => [...s.matchAll(/https:\/\/4bzdog\.github\.io[^"<\s]*/g)].map(m => m[0]));
    assert.ok(urls.length > 5);
    for (const u of urls) assert.ok(u.startsWith(SITE), `${u} is not under ${SITE}`);
});

test('share tags are complete', () => {
    for (const p of ['og:type', 'og:title', 'og:description', 'og:image', 'og:image:alt', 'og:locale']) {
        assert.ok(meta('property', p), `missing ${p}`);
    }
    for (const n of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) {
        assert.ok(meta('name', n), `missing ${n}`);
    }
    assert.equal(meta('name', 'twitter:card'), 'summary_large_image');
    assert.equal(meta('property', 'og:image'), `${SITE}og-image.png`);
});

test('the structured data parses and describes a free education web app', () => {
    const m = head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(m, 'missing JSON-LD');
    const data = JSON.parse(m[1]);
    assert.equal(data['@context'], 'https://schema.org');
    assert.equal(data['@type'], 'WebApplication');
    assert.equal(data.url, APP);
    assert.equal(data.applicationCategory, 'EducationalApplication');
    assert.equal(data.offers.price, '0');
    assert.equal(data.inLanguage, 'en-AU');
});

test('every local file the <head> links to is in static/ and so ships in the build', () => {
    const local = [...head.matchAll(/<link rel="(?:icon|apple-touch-icon|manifest)" href="([^"]+)"/g)].map(m => m[1]);
    assert.ok(local.length >= 4);
    for (const f of [...local, 'og-image.png', 'sitemap.xml']) {
        assert.ok(exists(`static/${f}`), `static/${f} is missing`);
    }
    assert.match(read('build.sh'), /cp -R static\/\. "\$OUT\/"/);
});

test('the share image is a 1200 x 630 PNG', () => {
    const buf = readFileSync(new URL('../static/og-image.png', import.meta.url));
    assert.equal(buf.toString('latin1', 1, 4), 'PNG');
    assert.equal(buf.readUInt32BE(16), 1200);
    assert.equal(buf.readUInt32BE(20), 630);
});

test('the web app manifest parses and its icons exist', () => {
    const mf = JSON.parse(read('static/site.webmanifest'));
    assert.equal(mf.short_name, 'Maths Suite');
    for (const icon of mf.icons) assert.ok(exists(`static/${icon.src}`), icon.src);
});

test('the sitemap lists the app page and only pages that exist', () => {
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    assert.ok(locs.includes(APP));
    const shipped = new Set([...readdirSync(new URL('../static/', import.meta.url)), 'puzzle-suite.html', 'index.html']);
    for (const loc of locs) {
        const file = loc.slice(SITE.length) || 'index.html';
        assert.ok(shipped.has(file), `${loc} is not a page the build ships`);
    }
});

test('no preconnect hint points at a host the SRI stamper would try to hash', () => {
    // tools/stamp-sri.mjs hashes every <link href="https://cdn.jsdelivr.net/…">
    // and cdnjs link, so a bare preconnect to those hosts would break the build.
    for (const m of head.matchAll(/<link rel="(?:preconnect|dns-prefetch)" href="([^"]+)"/g)) {
        assert.ok(!/cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/.test(m[1]), m[1]);
    }
});

// ---- The guide page: plain text search engines can read without the app ----
const guide = read('static/nsw-maths-worksheets.html');
const guideHead = guide.slice(0, guide.indexOf('</head>'));
const GUIDE = `${SITE}nsw-maths-worksheets.html`;

test('the guide page has its own title, description and canonical address', () => {
    const title = decode(guideHead.match(/<title>([^<]*)<\/title>/)[1]);
    assert.ok(title.length >= 30 && title.length <= 65, `title is ${title.length} chars`);
    const desc = guideHead.match(/<meta name="description" content="([^"]*)"/)[1];
    assert.ok(desc.length >= 120 && desc.length <= 230, `description is ${desc.length} chars`);
    assert.equal(guideHead.match(/<link rel="canonical" href="([^"]+)">/)[1], GUIDE);
    assert.match(guide, /<html lang="en-AU">/);
    for (const u of guideHead.matchAll(/https:\/\/4bzdog\.github\.io[^"<\s]*/g)) {
        assert.ok(u[0].startsWith(SITE), u[0]);
    }
    JSON.parse(guideHead.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
});

test('the guide page has one h1 and links to the app', () => {
    assert.equal((guide.match(/<h1[\s>]/g) || []).length, 1);
    assert.match(guide, /href="puzzle-suite.html"/);
});

test('the guide page lists every topic the app offers, in any stage', async () => {
    const { STAGE_TOPICS } = await import('../core/outcomes.js');
    const text = decode(guide);
    for (const topic of new Set(Object.values(STAGE_TOPICS).flat())) {
        assert.ok(text.includes(`<li>${topic}</li>`), `"${topic}" is not listed on the guide page`);
    }
});

test('the terms page ships, stays out of search while unfinished, and is linked where Pro is offered', async () => {
    assert.match(read('static/legal/terms.html'), /<meta name="robots" content="noindex">/);
    for (const page of [html, guide, read('static/privacy.html')]) assert.match(page, /href="legal\/terms.html"/);
    const { renderTerms } = await import('../static/legal/terms.js');
    const { default: settings } = await import('../static/legal/settings.js');
    const page = renderTerms(settings);
    assert.match(page, /Australian Consumer Law/);
    assert.match(page, /id="refunds"/);
    assert.match(page, /\[Refund rule to come\]/);
});

test('the shared terms wording takes every site detail from the settings', async () => {
    const { renderTerms } = await import('../static/legal/terms.js');
    const page = renderTerms({
        siteName: 'Puzzle <Site>', privacyUrl: 'p.html', businessName: 'Acme', abn: '1', contactEmail: 'a@b.example',
        materials: 'puzzles', permittedUse: 'your classes', onSale: true, planName: 'Plus', billing: 'yearly',
        priceShownIn: 'Pricing', cancelHow: 'in Account', hasAccountDeletion: false,
        refundRule: 'None for part years', priceNotice: '30 days', updated: 'today',
    });
    assert.doesNotMatch(page, /to come|Maths|worksheet|not on sale|Deleting your account/i);
    assert.match(page, /Puzzle &#60;Site&#62;/);
    assert.match(page, /None for part years/);
});

test('a site that sells nothing gets no plan or refund wording, and no missing privacy link', async () => {
    const { renderTerms } = await import('../static/legal/terms.js');
    const page = renderTerms({ siteName: 'Free Site', materials: 'puzzles', permittedUse: 'class use', planName: '', privacyUrl: '', updated: 'today' });
    assert.match(page, /nothing to refund/);
    assert.doesNotMatch(page, /subscription|id="refunds"|privacy/i);
});

test('the sitemap lists the guide page and the app links to it', () => {
    assert.ok(sitemap.includes(`<loc>${GUIDE}</loc>`));
    assert.match(html, /<noscript>[\s\S]*href="nsw-maths-worksheets.html"[\s\S]*<\/noscript>/);
});
