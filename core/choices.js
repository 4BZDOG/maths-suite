// =============================================================
// core/choices.js — a question whose four answers are drawings.
//
// DOM-free: used by the question generators and the tests.
// =============================================================

/**
 * Four drawings in random order, lettered A to D, and the letter of the right one.
 *   const { diagram, answer } = fourChoices(rng, right, [wrong, wrong, wrong]);
 * `rng` is the generator's own random source. Each drawing is a diagram of any type.
 */
export function fourChoices(rng, right, wrong, more = {}) {
    const options = [right, ...wrong];
    for (let i = options.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [options[i], options[j]] = [options[j], options[i]]; }
    return { diagram: { type: 'choices', essential: true, ...more, options }, answer: 'ABCD'[options.indexOf(right)] };
}
