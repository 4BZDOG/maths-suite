// =============================================================
// payments/config.js — Tiers, feature entitlements and billing config
//
// WHAT IS PAID IS DECIDED IN ONE PLACE: FEATURE_MIN_TIER below. Each feature
// names the lowest tier that unlocks it. Moving a feature between Free and Pro
// is a one-line edit here. hasFeature(), the greyed controls and the plan list
// all read from this map, so no other file needs to change.
//
// HOW TO WIRE UP A REAL BACKEND: see STRIPE_INTEGRATION.md. Billing state is
// issued by the Cloudflare Worker (stripe-worker/). The browser only caches it.
// =============================================================

// ---- Tier identifiers ----------------------------------------
export const TIER = Object.freeze({
    FREE:  'free',
    PRO:   'pro',
    ADMIN: 'admin', // internal/testing — all features, no limits
});

// A higher rank includes everything a lower rank includes. Admin sits on top.
export const TIER_RANK = Object.freeze({
    [TIER.FREE]:  0,
    [TIER.PRO]:   1,
    [TIER.ADMIN]: 2,
});

// ---- Admin unlock key ----------------------------------------
// Enter this key (Ctrl/Cmd+Shift+A in the app, or ?admin=<key> in the URL) to
// switch on Admin mode locally and unlock every option for testing. This is a
// convenience gate for testing only — not a security boundary, since all tier
// logic runs client-side. Change it to whatever you like.
export const ADMIN_KEY = 'maths-admin-2026';


// ---- Feature keys --------------------------------------------
// Add new feature keys here as the product grows. Each one also needs an entry
// in FEATURE_MIN_TIER and FEATURE_META (the tests fail if either is missing).
export const FEATURE = Object.freeze({
    // PDF / Export
    BULK_EXPORT:        'bulk_export',       // several different worksheets in one export
    SAME_COPIES:        'same_copies',       // several copies of the same worksheet (a class set)

    // Content
    ALL_TOPICS:         'all_topics',        // access to all topic categories
    AI_GENERATION:      'ai_generation',     // AI-assisted question generation
    CURRICULUM_PRESETS: 'curriculum_presets', // ready-made setups by NESA focus area (core/presets.js)
    CUSTOM_FONT:        'custom_font',       // upload custom PDF fonts

    // Teacher extras
    HEADER_LOGO:        'header_logo',       // a school logo in the page header
    VERSIONS:           'versions',          // one press: versions A to D with their keys
    MARKING_GUIDES:     'marking_guides',    // the separate marking guidelines PDF

    // Config
    EXPORT_CONFIG:      'export_config',     // save/load JSON configuration
    IMPORT_CSV:         'import_csv',        // import word/clue lists via CSV

    // Layout
    TWO_PAGE_MODE:      'two_page_mode',     // 2 pages per difficulty (Pro; free=1 page)
    SAVED_SETUPS:       'saved_setups',      // more saved setups than FREE_LIMITS.SAVED_SETUPS
});

// ---- Entitlements: the lowest tier that unlocks each feature --
// THE ONLY PLACE a feature's price point is set. To make a feature free, set it
// to TIER.FREE; to charge for it, set it to TIER.PRO. Admin always has everything.
export const FEATURE_MIN_TIER = Object.freeze({
    [FEATURE.ALL_TOPICS]:        TIER.FREE,
    [FEATURE.EXPORT_CONFIG]:     TIER.FREE,
    [FEATURE.IMPORT_CSV]:        TIER.FREE,
    // Bulk export is free while the suite is in testing (David, 20 Dec 2026).
    // Change TIER.FREE to TIER.PRO to make it paid: Free then exports one worksheet at a
    // time (FREE_LIMITS.WITHOUT_BULK), the Different worksheets box greys out with a PRO pill, and
    // Plan and usage lists it under Pro. Nothing else needs to change.
    [FEATURE.BULK_EXPORT]:       TIER.FREE,
    [FEATURE.SAME_COPIES]:       TIER.PRO,
    // Teacher extras: free while the suite is in testing. Change TIER.FREE to TIER.PRO
    // on any of these three to make it paid. Versions A to D also needs bulk export.
    [FEATURE.HEADER_LOGO]:       TIER.FREE,
    [FEATURE.VERSIONS]:          TIER.FREE,
    [FEATURE.MARKING_GUIDES]:    TIER.FREE,
    [FEATURE.AI_GENERATION]:     TIER.PRO,
    [FEATURE.CURRICULUM_PRESETS]: TIER.PRO,
    [FEATURE.CUSTOM_FONT]:       TIER.PRO,
    [FEATURE.TWO_PAGE_MODE]:     TIER.PRO,
    [FEATURE.SAVED_SETUPS]:      TIER.PRO,
});

/**
 * Derive tier → Set-of-features from a feature → minimum-tier map.
 * Pure, so tests can check what a change to the map would do.
 * @param {Object<string,string>} minTierByFeature
 * @returns {Readonly<Object<string,Set<string>>>}
 */
export function buildTierFeatures(minTierByFeature) {
    const out = {};
    for (const tier of Object.values(TIER)) {
        out[tier] = new Set(
            Object.entries(minTierByFeature)
                .filter(([, minTier]) => TIER_RANK[tier] >= TIER_RANK[minTier])
                .map(([key]) => key)
        );
    }
    return Object.freeze(out);
}

// ---- Tier → feature map (derived; do not edit by hand) -------
export const TIER_FEATURES = buildTierFeatures(FEATURE_MIN_TIER);

// ---- The quota: how many worksheets each tier may export --------
// The quota counts worksheets. Each different worksheet in an export uses 1, and extra
// copies of the same worksheet use less (SAME_COPIES below). A tier may use at most
// `week` in a calendar week and at most `month` in a calendar month.
// Weeks start on Monday and months on the 1st, both in Australia/Sydney time.
// `null` means no cap (admin, internal testing).
//
// Enforced on the server: stripe-worker imports this table for POST
// /api/copies/reserve, so change a number here and redeploy the worker. The
// browser only shows the numbers. The default amounts are a first proposal.
export const COPY_ALLOWANCE = Object.freeze({
    [TIER.FREE]:  Object.freeze({ week: 5,  month: 10  }),
    [TIER.PRO]:   Object.freeze({ week: 60, month: 200 }),
    [TIER.ADMIN]: null,
});

// ---- Copies of the same worksheet (Pro) ----------------------
// PER_UNIT sets what a copy costs: the first copy of each worksheet uses 1 of the quota, and
// every PER_UNIT extra copies in the export use 1 more (rounded up). With 10, a class set of
// 30 uses 1 + 3 = 4, and 30 different worksheets use 30. A bigger number makes copies cheaper; 1 charges
// them in full. The app, the print overview and the worker all read it here.
// MAX_SHEETS is the most student worksheets one PDF may hold when copies are used (different
// worksheets × copies of each): it guards the browser's memory, like BULK_EXPORT_MAX.
export const SAME_COPIES = Object.freeze({
    PER_UNIT:   10,
    MAX_SHEETS: 200,
});

/**
 * What an export uses from the quota.
 * @param {number} different  different worksheets in the export
 * @param {number} [each]     copies of each one
 * @returns {number}
 */
export function quotaUnits(different, each = 1) {
    return different + Math.ceil(different * (each - 1) / SAME_COPIES.PER_UNIT);
}

// ---- AI question drafting (Pro) -----------------------------
// `enabled` is the app's switch. The worker also answers only when its AI_ENABLED
// variable is "1" and the ANTHROPIC_API_KEY secret is set (stripe-worker/wrangler.toml),
// so both are off until David sets them. Nothing is called until then.
//
// The models table prices each call. The worker refuses any model that is not
// listed, so every call can be costed. USD per million tokens, from Anthropic's
// pricing page (checked 22 Dec 2026): change these if the prices change.
export const AI_CONFIG = Object.freeze({
    enabled: false,
    model: 'claude-sonnet-5-6',
    models: Object.freeze({
        'claude-sonnet-5-6': Object.freeze({ input: 2,    output: 10   }),
        'claude-haiku-5-5':  Object.freeze({ input: 0.10, output: 0.50 }),
    }),
    maxOutputTokens: 4000,
    // Per signed-in user, in Sydney days and months. Admin is not capped here.
    requestsPerDay:   20,
    requestsPerMonth: 150,
});

// ---- Worked-answer copies: tracked per account -------------
// Every reserved copy that carries a worked-answers copy (in the PDF, at its end
// or in a separate file) is also counted on its own, per Sydney week and month,
// so usage can be reported and billed. `null` tracks without a cap; a number
// caps it the way COPY_ALLOWANCE caps copies (the worker answers 429 with
// `limit: 'worked'`). Enforced by stripe-worker, like COPY_ALLOWANCE.
export const WORKED_ALLOWANCE = Object.freeze({
    [TIER.FREE]:  null,
    [TIER.PRO]:   null,
    [TIER.ADMIN]: null,
});

// ---- Free-tier usage limits ---------------------------------
// BULK_EXPORT_MAX is the most different worksheets one export may hold, for ALL tiers. It
// guards browser memory; the weekly and monthly allowances above are the
// real limit. 50 copies × 4 pages × 30 questions ≈ 6000 PDF questions, which
// is already a long generation; raising this requires testing PDF memory first.
export const FREE_LIMITS = Object.freeze({
    BULK_EXPORT_MAX: 50,
    // Different worksheets one export may hold without the bulk export feature.
    WITHOUT_BULK: 1,
    // Saved setups a session without the saved setups feature may keep.
    SAVED_SETUPS: 1,
    // Curriculum presets anyone may apply, as a taste of the rest (core/presets.js ids).
    PRESETS: Object.freeze(['s4-integers', 's4-algebra', 's5-equations', 's5-trigonometry']),
});

// ---- Pro pricing (display, AUD) ------------------------------
// The labels below are what the app shows. The Stripe Price IDs in
// STRIPE_CONFIG.prices must charge the same amounts in AUD. The amounts are
// placeholders until David confirms them.
export const PRICING = Object.freeze({
    [TIER.PRO]: {
        label:       'Pro',
        currency:    'AUD',
        // Populated dynamically via initiateCheckout(); not a static href.
        checkoutUrl: null,
        plans: Object.freeze({
            monthly: Object.freeze({ interval: 'monthly', amount: 8,  priceLabel: 'A$8',  period: 'a month' }),
            yearly:  Object.freeze({ interval: 'yearly',  amount: 49, priceLabel: 'A$49', period: 'a year'  }),
        }),
    },
});

// ---- Stripe configuration -----------------------------------
// Fill in these values once you have your Stripe account details.
// NEVER commit live secret keys here — only publishable key + worker URL.
//
// To deploy the Cloudflare Worker:
//   cd stripe-worker && npm install && wrangler deploy
// Then set secrets via:
//   wrangler secret put STRIPE_SECRET_KEY
//   wrangler secret put STRIPE_WEBHOOK_SECRET
//   wrangler secret put JWT_SECRET
export const STRIPE_CONFIG = Object.freeze({
    // REPLACE: your Stripe publishable key (starts with pk_live_ or pk_test_)
    publishableKey: '',

    // REPLACE: your deployed Cloudflare Worker URL
    // e.g. 'https://maths-suite-payments.YOUR-SUBDOMAIN.workers.dev'
    workerUrl: '',

    // Stripe Price IDs (not secret). These are the TEST-MODE prices of the
    // "Maths Suite Pro" product (A$8 a month, A$49 a year, AUD), lookup keys
    // maths_suite_pro_monthly / maths_suite_pro_yearly. The worker's
    // PRICE_PRO_MONTHLY / PRICE_PRO_YEARLY secrets must hold the same ids.
    // Going live needs the live-mode ids here and in the worker.
    prices: {
        proMonthly: 'price_1UoKElFpZDq83bkBhKK6PdgS',
        proYearly:  'price_1UoKEmFpZDq83bkBK7aHok5z',
    },
});

// ---- Feature metadata (labels + categories for UI rendering) -----
export const FEATURE_CATEGORIES = Object.freeze(['PDF / Export', 'Content', 'Config', 'Layout']);

export const FEATURE_META = Object.freeze({
    [FEATURE.BULK_EXPORT]:       { label: 'Bulk Export',       desc: 'Export several different worksheets in one go',   category: 'PDF / Export' },
    [FEATURE.SAME_COPIES]:       { label: 'Class Copies',      desc: `Many copies of one worksheet. ${SAME_COPIES.PER_UNIT} extra copies use 1 of your quota`, category: 'PDF / Export' },
    [FEATURE.HEADER_LOGO]:       { label: 'School Logo',       desc: 'Your logo in the header of each worksheet', category: 'Layout'       },
    [FEATURE.VERSIONS]:          { label: 'Versions A to D',   desc: 'Four versions of a quiz with their answer keys', category: 'PDF / Export' },
    [FEATURE.MARKING_GUIDES]:    { label: 'Marking Guidelines', desc: 'A separate PDF of marking criteria (Stage 6)', category: 'PDF / Export' },
    [FEATURE.ALL_TOPICS]:        { label: 'All Topics',        desc: 'Access all maths topic categories',         category: 'Content'      },
    [FEATURE.AI_GENERATION]:     { label: 'AI Generation',     desc: 'AI-assisted question and word generation',  category: 'Content'      },
    [FEATURE.CURRICULUM_PRESETS]: { label: 'All Curriculum Presets', desc: 'Every ready-made setup by NESA focus area (four are free)', category: 'Content'  },
    [FEATURE.CUSTOM_FONT]:       { label: 'Custom Font',       desc: 'Choose custom fonts for PDF exports',       category: 'Content'      },
    [FEATURE.EXPORT_CONFIG]:     { label: 'Export Config',     desc: 'Save and load JSON configuration files',    category: 'Config'       },
    [FEATURE.IMPORT_CSV]:        { label: 'Import CSV',        desc: 'Import word / clue lists via CSV',          category: 'Config'       },
    [FEATURE.TWO_PAGE_MODE]:     { label: 'Two-Page Mode',     desc: '2 pages per difficulty band per set',       category: 'Layout'       },
    [FEATURE.SAVED_SETUPS]:      { label: 'More Saved Setups', desc: 'Save a setup for every class (one is free)', category: 'Config'       },
});

// ---- Named groups (predefined feature bundles) ---------------
// Groups let admins quickly apply and test different access configurations.
// Each entry defines a named bundle; the access panel uses these as presets.
// Add new groups here — they appear automatically in the panel UI.
//
// free / pro / admin reference the TIER_FEATURES Sets directly so they
// stay in sync automatically when tier definitions change.
export const GROUPS = Object.freeze({
    free: {
        label: 'Free',
        description: 'Standard free-tier experience',
        features: TIER_FEATURES[TIER.FREE],
    },
    teacher_trial: {
        label: 'Teacher Trial',
        description: 'Free features plus AI generation and custom fonts',
        features: new Set([
            FEATURE.EXPORT_CONFIG,
            FEATURE.IMPORT_CSV,
            FEATURE.ALL_TOPICS,
            FEATURE.AI_GENERATION,
            FEATURE.CUSTOM_FONT,
            FEATURE.CURRICULUM_PRESETS,
            FEATURE.SAVED_SETUPS,
            FEATURE.HEADER_LOGO,
            FEATURE.VERSIONS,
            FEATURE.MARKING_GUIDES,
        ]),
    },
    school: {
        label: 'School License',
        description: 'Full Pro access for educational institutions',
        features: new Set([
            FEATURE.EXPORT_CONFIG,
            FEATURE.IMPORT_CSV,
            FEATURE.BULK_EXPORT,
            FEATURE.SAME_COPIES,
            FEATURE.HEADER_LOGO,
            FEATURE.VERSIONS,
            FEATURE.MARKING_GUIDES,
            FEATURE.ALL_TOPICS,
            FEATURE.AI_GENERATION,
            FEATURE.CUSTOM_FONT,
            FEATURE.TWO_PAGE_MODE,
            FEATURE.CURRICULUM_PRESETS,
            FEATURE.SAVED_SETUPS,
        ]),
    },
    pro: {
        label: 'Pro',
        description: 'Standard Pro subscription',
        features: TIER_FEATURES[TIER.PRO],
    },
    admin: {
        label: 'Admin (All)',
        description: 'Every feature enabled — internal testing only',
        features: TIER_FEATURES[TIER.ADMIN],
    },
});
