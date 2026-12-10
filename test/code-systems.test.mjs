// test/code-systems.test.mjs — curriculum code systems (core/codeSystems.js):
// which systems are on for each scope, and the chips each NESA code gets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CODE_SYSTEMS, CODE_SCOPES, codeVisible, anyCodeVisible, codeChipsFor } from '../core/codeSystems.js';
import { NESA_TO_AC } from '../core/acara.js';

const ALL_ON = {};
const NESA_OFF_WS = { codeVisibility: { nesa: { worksheet: false, sidebar: true } } };

test('the registry has unique ids and every hook a surface needs', () => {
    const ids = CODE_SYSTEMS.map(s => s.id);
    assert.equal(new Set(ids).size, ids.length, 'ids are unique');
    for (const s of CODE_SYSTEMS) {
        assert.equal(typeof s.name, 'string');
        assert.equal(typeof s.prefix, 'string');
        assert.equal(typeof s.chipClass, 'string');
        assert.equal(typeof s.codesFor, 'function');
        assert.equal(typeof s.label, 'function');
        assert.equal(typeof s.title, 'function');
    }
    assert.deepEqual(CODE_SCOPES, ['worksheet', 'sidebar']);
});

test('every system is on by default, in both scopes', () => {
    for (const s of CODE_SYSTEMS) {
        for (const scope of CODE_SCOPES) {
            assert.equal(codeVisible(ALL_ON, s.id, scope), true, `${s.id} ${scope}`);
        }
    }
});

test('a saved choice wins, and each scope is separate', () => {
    assert.equal(codeVisible(NESA_OFF_WS, 'nesa', 'worksheet'), false);
    assert.equal(codeVisible(NESA_OFF_WS, 'nesa', 'sidebar'), true);
    assert.equal(codeVisible(NESA_OFF_WS, 'acara', 'worksheet'), true, 'other systems untouched');
});

test('the old NESA-mode switch still turns NESA off until a choice is saved', () => {
    assert.equal(codeVisible({ nesaMode: false }, 'nesa', 'worksheet'), false);
    assert.equal(codeVisible({ nesaMode: false }, 'nesa', 'sidebar'), false);
    assert.equal(codeVisible({ nesaMode: false }, 'acara', 'worksheet'), true, 'ACARA was never tied to it');
    // A saved choice overrides the legacy flag.
    const s = { nesaMode: false, codeVisibility: { nesa: { worksheet: true, sidebar: true } } };
    assert.equal(codeVisible(s, 'nesa', 'worksheet'), true);
});

test('anyCodeVisible is false only when no system is on in that scope', () => {
    const none = { codeVisibility: { nesa: { worksheet: false }, acara: { worksheet: false } } };
    assert.equal(anyCodeVisible(none, 'worksheet'), false);
    assert.equal(anyCodeVisible(none, 'sidebar'), true);
    assert.equal(anyCodeVisible({ codeVisibility: { nesa: { worksheet: false } } }, 'worksheet'), true, 'ACARA still on');
});

test('both systems on: a coded focus area gets a NESA chip then its ACARA chip', () => {
    const code = Object.keys(NESA_TO_AC).find(c => NESA_TO_AC[c].length > 0);
    const chips = codeChipsFor(code, ALL_ON, 'worksheet', { nesaTitle: 'Stmt' });
    assert.deepEqual(chips.map(c => c.systemId), ['nesa', 'acara']);
    assert.equal(chips[0].text, code);
    assert.equal(chips[0].title, 'Stmt');
    assert.equal(chips[1].chipClass, '--ac');
    assert.equal(chips[1].text, NESA_TO_AC[code].join(' '));
});

test('NESA off on the worksheet leaves only the ACARA chip there, and NESA still shows in the sidebar', () => {
    const code = Object.keys(NESA_TO_AC).find(c => NESA_TO_AC[c].length > 0);
    assert.deepEqual(codeChipsFor(code, NESA_OFF_WS, 'worksheet').map(c => c.systemId), ['acara']);
    assert.deepEqual(codeChipsFor(code, NESA_OFF_WS, 'sidebar').map(c => c.systemId), ['nesa', 'acara']);
});

test('both systems off in a scope draws nothing there', () => {
    const off = { codeVisibility: { nesa: { sidebar: false }, acara: { sidebar: false } } };
    assert.deepEqual(codeChipsFor('MA4-INT-C-01', off, 'sidebar'), []);
});

test('an uncoded focus area keeps its NESA chip and gets no ACARA chip', () => {
    assert.equal(NESA_TO_AC['MAO-WM-01'].length, 0, 'MAO-WM-01 is uncoded in v9.0');
    const chips = codeChipsFor('MAO-WM-01', ALL_ON, 'worksheet');
    assert.deepEqual(chips.map(c => c.systemId), ['nesa']);
});

test('a new state system plugs in: it draws its chip and respects its own switch', () => {
    const vic = {
        id: 'vic', name: 'Victoria', prefix: 'VCAA', chipClass: '--vic',
        codesFor: code => (code === 'MA4-INT-C-01' ? ['VIC-N1'] : []),
        label: codes => codes.join(' '),
        title: () => 'Victorian code',
    };
    const systems = [...CODE_SYSTEMS, vic];
    const on = codeChipsFor('MA4-INT-C-01', ALL_ON, 'worksheet', { systems });
    assert.equal(on.at(-1).systemId, 'vic');
    assert.equal(on.at(-1).text, 'VIC-N1');
    assert.equal(on.at(-1).chipClass, '--vic');

    const off = { codeVisibility: { vic: { worksheet: false } } };
    const chips = codeChipsFor('MA4-INT-C-01', off, 'worksheet', { systems });
    assert.ok(!chips.some(c => c.systemId === 'vic'), 'switched off in the worksheet scope');
    assert.ok(anyCodeVisible(off, 'worksheet', systems), 'NESA and ACARA still count');
});
