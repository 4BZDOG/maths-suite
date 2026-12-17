// =============================================================
// generators/shared/surds.js
// Simplest-surd helpers used by Algebra, Trigonometry, Equations and
// Linear Relationships. Moved unchanged from mathsQuestionGen.js (step 2).
// =============================================================

// Largest square dividing n → simplest surd √n = k√rad.
export function _surd(n) {
    let k = 1, rad = n;
    for (let f = 2; f * f <= rad; f++) {
        while (rad % (f * f) === 0) { rad /= f * f; k *= f; }
    }
    return { k, rad };           // n = k²·rad, √n = k√rad
}

export function _surdStr(k, rad) {
    if (rad === 1) return `${k}`;
    return k === 1 ? `\\sqrt{${rad}}` : `${k}\\sqrt{${rad}}`;
}
