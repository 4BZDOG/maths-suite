// Entitlements: the single feature → minimum-tier map and what the access API
// derives from it. Pure Node; a small in-memory localStorage stands in for the browser.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
    TIER, FEATURE, FEATURE_MIN_TIER, FEATURE_META, TIER_FEATURES, TIER_RANK,
    PRICING, buildTierFeatures,
} from '../payments/config.js';
import {
    hasFeature, featureMinTier, paidFeatureKeys, featureComparison, lockedMessage,
    requireFeature, setFeatureOverrides,
} from '../payments/access.js';

const SESSION_KEY = 'puzzleSuiteSession_v1';
const store = new Map();
Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
        getItem: k => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => { store.set(k, String(v)); },
        removeItem: k => { store.delete(k); },
    },
});

function setTier(tier, extra = {}) {
    store.set(SESSION_KEY, JSON.stringify({ tier, userId: null, token: null, expiresAt: null, featureOverrides: null, ...extra }));
}

beforeEach(() => store.clear());
afterEach(() => store.clear());

const ALL_FEATURES = Object.values(FEATURE);

test('every feature has a minimum tier and display metadata', () => {
    for (const key of ALL_FEATURES) {
        assert.ok(FEATURE_MIN_TIER[key], `${key} has no entry in FEATURE_MIN_TIER`);
        assert.ok(FEATURE_META[key]?.label, `${key} has no label in FEATURE_META`);
        assert.ok(FEATURE_META[key]?.desc, `${key} has no description in FEATURE_META`);
    }
    assert.deepEqual(Object.keys(FEATURE_MIN_TIER).sort(), [...ALL_FEATURES].sort(),
        'FEATURE_MIN_TIER must not name unknown features');
});

test('minimum tiers are real tiers, and admin is never a minimum', () => {
    for (const [key, min] of Object.entries(FEATURE_MIN_TIER)) {
        assert.ok(min in TIER_RANK, `${key} names unknown tier ${min}`);
        assert.notEqual(min, TIER.ADMIN, `${key} must not require admin`);
    }
});

test('tier sets match the product as it stands: Free has seven features, Pro and Admin have all', () => {
    assert.deepEqual([...TIER_FEATURES[TIER.FREE]].sort(),
        [FEATURE.ALL_TOPICS, FEATURE.EXPORT_CONFIG, FEATURE.IMPORT_CSV, FEATURE.BULK_EXPORT,
            FEATURE.HEADER_LOGO, FEATURE.VERSIONS, FEATURE.MARKING_GUIDES].sort());
    assert.deepEqual([...TIER_FEATURES[TIER.PRO]].sort(), [...ALL_FEATURES].sort());
    assert.deepEqual([...TIER_FEATURES[TIER.ADMIN]].sort(), [...ALL_FEATURES].sort());
});

test('a feature moves between tiers by changing one entry in the map', () => {
    // Hypothetical: move Export Config from Free to Pro.
    const moved = { ...FEATURE_MIN_TIER, [FEATURE.EXPORT_CONFIG]: TIER.PRO };
    const sets = buildTierFeatures(moved);
    assert.equal(sets[TIER.FREE].has(FEATURE.EXPORT_CONFIG), false, 'Free loses it');
    assert.equal(sets[TIER.PRO].has(FEATURE.EXPORT_CONFIG), true, 'Pro gains it');
    assert.equal(sets[TIER.ADMIN].has(FEATURE.EXPORT_CONFIG), true, 'Admin keeps everything');
    // Nothing else changes.
    for (const key of ALL_FEATURES.filter(k => k !== FEATURE.EXPORT_CONFIG)) {
        assert.equal(sets[TIER.FREE].has(key), TIER_FEATURES[TIER.FREE].has(key), `${key} unchanged for Free`);
    }
});

test('hasFeature: a Free session has only Free features', () => {
    setTier(TIER.FREE);
    assert.equal(hasFeature(FEATURE.ALL_TOPICS), true);
    assert.equal(hasFeature(FEATURE.EXPORT_CONFIG), true);
    assert.equal(hasFeature(FEATURE.BULK_EXPORT), true, 'bulk export is free while testing');
    assert.equal(hasFeature(FEATURE.TWO_PAGE_MODE), false);
});

test('hasFeature: a Pro session has every feature, and an admin session too', () => {
    setTier(TIER.PRO);
    for (const key of ALL_FEATURES) assert.equal(hasFeature(key), true, key);
    setTier(TIER.ADMIN);
    for (const key of ALL_FEATURES) assert.equal(hasFeature(key), true, key);
});

test('hasFeature: a per-session override still wins over the tier', () => {
    setTier(TIER.FREE);
    setFeatureOverrides({ [FEATURE.TWO_PAGE_MODE]: true });
    assert.equal(hasFeature(FEATURE.TWO_PAGE_MODE), true);
    setFeatureOverrides({ [FEATURE.ALL_TOPICS]: false });
    assert.equal(hasFeature(FEATURE.ALL_TOPICS), false);
});

test('featureMinTier and paidFeatureKeys read the same map', () => {
    assert.equal(featureMinTier(FEATURE.TWO_PAGE_MODE), TIER.PRO);
    assert.equal(featureMinTier(FEATURE.ALL_TOPICS), TIER.FREE);
    assert.equal(featureMinTier('not_a_feature'), null);
    const paid = paidFeatureKeys();
    assert.deepEqual(paid.sort(), ALL_FEATURES.filter(k => FEATURE_MIN_TIER[k] !== TIER.FREE).sort());
    assert.ok(!paid.includes(FEATURE.ALL_TOPICS));
});

test('featureComparison lists every feature once, with its tier and whether this session has it', () => {
    setTier(TIER.FREE);
    const rows = featureComparison();
    assert.equal(rows.length, ALL_FEATURES.length);
    assert.deepEqual(rows.map(r => r.key), ALL_FEATURES, 'rows follow FEATURE order');
    const twoPage = rows.find(r => r.key === FEATURE.TWO_PAGE_MODE);
    assert.equal(twoPage.minTier, TIER.PRO);
    assert.equal(twoPage.included, false);
    assert.equal(twoPage.label, FEATURE_META[FEATURE.TWO_PAGE_MODE].label);
    assert.equal(rows.find(r => r.key === FEATURE.ALL_TOPICS).included, true);
});

test('lockedMessage names the feature from its label', () => {
    assert.equal(lockedMessage(FEATURE.CUSTOM_FONT), 'Custom Font requires a Pro subscription.');
    assert.equal(lockedMessage('unknown_feature'), 'This feature requires a Pro subscription.');
});

test('requireFeature shows the locked message on a Free session', () => {
    setTier(TIER.FREE);
    const toasts = [];
    const ok = requireFeature(FEATURE.CUSTOM_FONT, (msg, type) => toasts.push([msg, type]));
    assert.equal(ok, false);
    assert.deepEqual(toasts, [['Custom Font requires a Pro subscription.', 'warning']]);
});

test('PRICING: each plan label shows its amount in AUD and the plans are monthly and yearly', () => {
    const plans = PRICING[TIER.PRO].plans;
    assert.equal(PRICING[TIER.PRO].currency, 'AUD');
    assert.deepEqual(Object.keys(plans).sort(), ['monthly', 'yearly']);
    for (const [name, plan] of Object.entries(plans)) {
        assert.equal(plan.interval, name);
        assert.equal(plan.priceLabel, `A$${plan.amount}`, `${name} label must match its amount`);
    }
});
