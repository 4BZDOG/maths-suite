// =============================================================
// payments/aiClient.js — the app's call to POST /api/ai/questions
// (stripe-worker/ai.js). The worker URL and the session token are passed in, so
// this file reads no storage and the tests can stub fetch.
//
// Resolves to { ok, status, body } for every reply the worker gives, including
// refusals (403, 429, 503), so the dialog can say why. Only a network failure
// resolves with status 0.
// =============================================================

/**
 * @param {object} opts
 * @param {string} opts.workerUrl   - STRIPE_CONFIG.workerUrl
 * @param {string} opts.token       - the session token (Bearer)
 * @param {object} opts.request     - { stage, includePath, difficulty, count, subOps }
 * @param {Function} [opts.fetchImpl]
 * @returns {Promise<{ok: boolean, status: number, body: object|null}>}
 */
export async function requestAiDrafts({ workerUrl, token, request, fetchImpl = (...args) => fetch(...args) }) {
    if (!workerUrl) return { ok: false, status: 0, body: { error: 'ai_unavailable' } };
    if (!token) return { ok: false, status: 401, body: { error: 'Unauthorized' } };

    let res;
    try {
        res = await fetchImpl(`${workerUrl}/api/ai/questions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(request),
        });
    } catch {
        return { ok: false, status: 0, body: { error: 'network' } };
    }

    let body = null;
    try { body = await res.json(); } catch { body = null; }
    return { ok: res.ok, status: res.status, body };
}
