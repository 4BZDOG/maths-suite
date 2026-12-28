// =============================================================
// generators/topics/primary/shapes3d.js
// Three-dimensional objects, capacity and volume for Stages 1 to 3 (Three-dimensional spatial structure).
//
//   Stage 1 (MA1-3DS-01, -02): name cubes, prisms, pyramids, cylinders, cones and spheres; which roll
//     or stack; compare and order containers; count the blocks in a model.
//   Stage 2 (MA2-3DS-01, -02): faces, edges and vertices of prisms and pyramids; nets; litres and
//     millilitres on a measuring jug; cubic centimetres and models built in layers.
//   Stage 3 (MA3-3DS-01, -02): prisms and pyramids by their bases, Euler's rule, nets and views;
//     length × width × height; cm³, mL and L, and how much a tank holds.
// =============================================================

import { ri, rc } from '../../genUtils.js';
import { primaryGenerator, shuffled, andList } from '../../shared/primary.js';
import { CUBE_NETS, NOT_NETS } from '../../exam/nets.js';
import { readsClearly } from '../../../renderers/diagramCubes.js';

const who = (rng) => rc(rng, ['Ava', 'Leo', 'Isla', 'Kai', 'Mia', 'Ravi', 'Zoe', 'Finn', 'Noor', 'Jack', 'Amira', 'Tom']);
const byRank = (table) => {
    const op = {};
    for (const d of ['Easy', 'Medium', 'Hard']) op[d] = Array.from({ length: Math.max(...Object.values(table).map(t => t[d].length)) }, (_, i) => i).map(i => (rng, lvl) => { const k = table[lvl.rank]?.[d]?.[i]; return k ? k(rng, lvl) : null; });
    return op;
};
const dec = (x) => Math.round(x * 1000) / 1000;
const grp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
const LET = 'ABCD';

// ─── Objects ─────────────────────────────────────────────────────────────────
// name, faces, edges, vertices (polyhedra only), the shape of the base, and things that look like it.
const OBJ = {
    cube:           { name: 'cube', F: 6, E: 12, V: 8, base: 'square', fam: 'prism', like: ['a dice', 'a toy block', 'an ice cube'], rolls: false, stacks: true, faces: 'six squares' },
    cuboid:         { name: 'rectangular prism', F: 6, E: 12, V: 8, base: 'rectangle', fam: 'prism', like: ['a cereal box', 'a brick', 'a shoebox'], rolls: false, stacks: true, faces: 'six rectangles' },
    'tri-prism':    { name: 'triangular prism', F: 5, E: 9, V: 6, base: 'triangle', fam: 'prism', like: ['a tent', 'a wedge of cheese', 'a roof'], rolls: false, stacks: true, faces: 'two triangles and three rectangles' },
    'pent-prism':   { name: 'pentagonal prism', F: 7, E: 15, V: 10, base: 'pentagon', fam: 'prism', like: [], rolls: false, stacks: true, faces: 'two pentagons and five rectangles' },
    'hex-prism':    { name: 'hexagonal prism', F: 8, E: 18, V: 12, base: 'hexagon', fam: 'prism', like: ['a pencil'], rolls: false, stacks: true, faces: 'two hexagons and six rectangles' },
    'sq-pyramid':   { name: 'square pyramid', F: 5, E: 8, V: 5, base: 'square', fam: 'pyramid', like: ['a pyramid in Egypt'], rolls: false, stacks: false, faces: 'a square and four triangles' },
    'tri-pyramid':  { name: 'triangular pyramid', F: 4, E: 6, V: 4, base: 'triangle', fam: 'pyramid', like: [], rolls: false, stacks: false, faces: 'four triangles' },
    'pent-pyramid': { name: 'pentagonal pyramid', F: 6, E: 10, V: 6, base: 'pentagon', fam: 'pyramid', like: [], rolls: false, stacks: false, faces: 'a pentagon and five triangles' },
    'hex-pyramid':  { name: 'hexagonal pyramid', F: 7, E: 12, V: 7, base: 'hexagon', fam: 'pyramid', like: [], rolls: false, stacks: false, faces: 'a hexagon and six triangles' },
    cylinder:       { name: 'cylinder', base: 'circle', like: ['a can of soup', 'a drum', 'a candle'], rolls: true, stacks: true, flat: 2 },
    cone:           { name: 'cone', base: 'circle', like: ['an ice-cream cone', 'a party hat', 'a traffic cone'], rolls: true, stacks: false, flat: 1 },
    sphere:         { name: 'sphere', like: ['a ball', 'an orange', 'a marble'], rolls: true, stacks: false, flat: 0 },
};
const S1_OBJ = ['cube', 'cuboid', 'cylinder', 'cone', 'sphere', 'sq-pyramid', 'tri-prism'];
const POLY = Object.keys(OBJ).filter(k => OBJ[k].F);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const an = (s) => (/^[aeiou]/.test(s) ? `an ${s}` : `a ${s}`);
const objs = (kinds, letters = true) => ({ type: 'objects', essential: true, items: kinds.map((kind, i) => ({ kind, ...(letters && kinds.length > 1 ? { s: LET[i] } : {}) })) });
const pick = (rng, list, n) => shuffled(rng, list).slice(0, n);

const objectsS1 = {
    Easy: [
        (rng) => { const k = rc(rng, S1_OBJ); return { clue: 'What is the name of this object?', answer: cap(OBJ[k].name), diagram: objs([k]), worked: `It is ${an(OBJ[k].name)}` }; },
        (rng) => { const ks = pick(rng, S1_OBJ, 4), i = ri(rng, 0, 3); return { clue: `Which object is ${an(OBJ[ks[i]].name)}?`, answer: LET[i], diagram: objs(ks), worked: `${LET[i]} is ${an(OBJ[ks[i]].name)}` }; },
        (rng) => { const k = rc(rng, ['cylinder', 'cone', 'sphere', 'cube', 'cuboid']), t = rc(rng, OBJ[k].like); return { clue: `${cap(t)} has the shape of which object: cube, rectangular prism, cylinder, cone or sphere?`, answer: cap(OBJ[k].name), worked: `${cap(t)} is shaped like ${an(OBJ[k].name)}` }; },
        (rng) => { const ks = pick(rng, ['cube', 'cuboid', 'sq-pyramid', 'tri-prism'], 2).concat(rc(rng, [['sphere'], ['cylinder'], ['cone']])); const order = shuffled(rng, ks), i = order.findIndex(k => OBJ[k].rolls); return { clue: 'Which object has a curved surface?', answer: LET[i], diagram: objs(order), worked: `${LET[i]} is ${an(OBJ[order[i]].name)}, which has a curved surface` }; },
        (rng) => { const k = rc(rng, ['cube', 'cuboid', 'sq-pyramid']); return { clue: 'Does this object have any curved surfaces?', answer: 'No', diagram: objs([k]), worked: `${cap(an(OBJ[k].name))} has only flat faces: no` }; },
        (rng) => { const k = rc(rng, ['cube', 'cuboid', 'cylinder']), t = rc(rng, OBJ[k].like); return { clue: `${who(rng)} has ${t}. Is it a cube, a cylinder or a rectangular prism?`, answer: cap(OBJ[k].name), worked: `${cap(t)} is shaped like ${an(OBJ[k].name)}` }; },
    ],
    Medium: [
        (rng) => { const k = rc(rng, ['cylinder', 'cone', 'sphere']), t = rc(rng, OBJ[k].like); const ks = shuffled(rng, ['cylinder', 'cone', 'sphere', 'cube']), i = ks.indexOf(k); return { clue: `Which object has the same shape as ${t}?`, answer: LET[i], diagram: objs(ks), worked: `${cap(t)} is ${an(OBJ[k].name)}: ${LET[i]}` }; },
        (rng) => { const ks = shuffled(rng, ['sphere', 'cube', 'cuboid', 'sq-pyramid']), i = ks.indexOf('sphere'); return { clue: 'Which object rolls in any direction?', answer: LET[i], diagram: objs(ks), worked: `A sphere is curved all over, so it rolls any way: ${LET[i]}` }; },
        (rng) => { const ks = shuffled(rng, ['sphere', 'cone', 'cuboid', 'cylinder']), i = ks.indexOf('cuboid'); return { clue: 'Which object can only slide, not roll?', answer: LET[i], diagram: objs(ks), worked: `The rectangular prism has only flat faces, so it slides: ${LET[i]}` }; },
        (rng) => { const k = rc(rng, ['cylinder', 'cone', 'sphere']); return { clue: `How many flat faces does ${an(OBJ[k].name)} have?`, answer: String(OBJ[k].flat), diagram: objs([k]), worked: `${cap(an(OBJ[k].name))} has $${OBJ[k].flat}$ flat ${OBJ[k].flat === 1 ? 'face' : 'faces'}` }; },
        (rng) => { const k = rc(rng, ['cube', 'cuboid', 'cylinder', 'tri-prism']); return { clue: `Can you stack one ${OBJ[k].name} on top of another?`, answer: 'Yes', diagram: objs([k]), worked: `${cap(an(OBJ[k].name))} has flat faces top and bottom: yes` }; },
        (rng) => { const k = rc(rng, ['cube', 'cuboid']); return { clue: 'What shape are the faces of this object?', answer: k === 'cube' ? 'Squares' : 'Rectangles', diagram: objs([k]), worked: `${cap(an(OBJ[k].name))} has ${OBJ[k].faces}: ${k === 'cube' ? 'squares' : 'rectangles'}` }; },
    ],
    Hard: [
        (rng) => { const ks = shuffled(rng, ['sphere', 'cone', 'cube', 'cylinder']), y = ks.filter(k => OBJ[k].rolls && OBJ[k].stacks).map(k => LET[ks.indexOf(k)]); return { clue: 'Which object can roll and also be stacked?', answer: y.join(', '), diagram: objs(ks), worked: `A cylinder rolls on its curved side and stacks on its flat ends: ${y.join(', ')}` }; },
        (rng) => { const ks = shuffled(rng, ['sphere', 'cone', 'sq-pyramid', 'cube']), y = ks.map((k, i) => (OBJ[k].stacks ? LET[i] : null)).filter(Boolean); return { clue: 'Which of these objects could you build a tall tower with?', answer: y.join(', '), diagram: objs(ks), worked: `Only an object with flat top and bottom faces stacks: ${y.join(', ')}` }; },
        (rng) => { const k = rc(rng, ['cone', 'cylinder', 'sphere', 'cube']), d = { cone: 'one flat face that is a circle, a curved surface and a point', cylinder: 'two flat faces that are circles and a curved surface', sphere: 'no flat faces at all: it is curved all over', cube: 'six flat faces, all squares the same size' }[k]; return { clue: `I have ${d}. What am I?`, answer: cap(OBJ[k].name), worked: `That is ${an(OBJ[k].name)}` }; },
        (rng) => { const ks = pick(rng, S1_OBJ, 4), cnt = ks.filter(k => OBJ[k].rolls).length; return { clue: 'How many of these objects can roll?', answer: String(cnt), diagram: objs(ks), worked: `The objects with a curved surface roll: $${cnt}$` }; },
        (rng) => { const a = rc(rng, ['cube', 'cuboid']), b = rc(rng, ['cylinder', 'cone']); return { clue: `What is the same about ${an(OBJ[a].name)} and ${an(OBJ[b].name)}?`, answer: 'Both have flat faces', worked: `${cap(an(OBJ[a].name))} has only flat faces and ${an(OBJ[b].name)} has ${OBJ[b].flat === 1 ? 'one flat face' : 'two flat faces'}: both have flat faces` }; },
        (rng) => { const ks = pick(rng, S1_OBJ, 4), i = ri(rng, 0, 3), others = ks.filter((_, j) => j !== i).map(k => OBJ[k].name); return { clue: `${who(rng)} sorted ${andList(others.map(an))} into one group. Which object is left over?`, answer: LET[i], diagram: objs(ks), worked: `${LET[i]} is ${an(OBJ[ks[i]].name)}, the one not in the group` }; },
    ],
};

const fev = (k) => `faces $${OBJ[k].F}$, edges $${OBJ[k].E}$, vertices $${OBJ[k].V}$`;
const S2_POLY = ['cube', 'cuboid', 'tri-prism', 'sq-pyramid', 'tri-pyramid', 'pent-prism', 'hex-prism'];
const objectsS2 = {
    Easy: [
        (rng) => { const k = rc(rng, S2_POLY); return { clue: `How many faces does ${an(OBJ[k].name)} have?`, answer: String(OBJ[k].F), diagram: objs([k]), worked: `Count the flat faces, front and back: $${OBJ[k].F}$` }; },
        (rng) => { const k = rc(rng, S2_POLY); return { clue: 'How many vertices (corners) does this object have?', answer: String(OBJ[k].V), diagram: objs([k]), worked: `Count the corners, including any hidden at the back: $${OBJ[k].V}$` }; },
        (rng) => { const k = rc(rng, S2_POLY); return { clue: `How many edges does ${an(OBJ[k].name)} have?`, answer: String(OBJ[k].E), diagram: objs([k]), worked: `Count where two faces meet, dashed edges too: $${OBJ[k].E}$` }; },
        (rng) => { const k = rc(rng, S2_POLY); return { clue: 'What is the name of this object?', answer: cap(OBJ[k].name), diagram: objs([k]), worked: `It has ${OBJ[k].faces}: ${an(OBJ[k].name)}` }; },
        (rng) => { const ks = pick(rng, S2_POLY, 4), fam = rc(rng, ['prism', 'pyramid']); const y = ks.map((k, i) => (OBJ[k].fam === fam ? LET[i] : null)).filter(Boolean); if (!y.length) return null; return { clue: `Which of these objects are ${fam}s?`, answer: y.join(', '), diagram: objs(ks), worked: `${fam === 'prism' ? 'A prism has two matching ends joined by rectangles' : 'A pyramid has one base and triangles that meet at a point'}: ${y.join(', ')}` }; },
        (rng) => { const k = rc(rng, ['cube', 'cuboid', 'tri-prism', 'sq-pyramid']); return { clue: `What shapes are the faces of ${an(OBJ[k].name)}?`, answer: cap(OBJ[k].faces), worked: `${cap(an(OBJ[k].name))} has ${OBJ[k].faces}` }; },
    ],
    Medium: [
        (rng) => { const k = rc(rng, ['sq-pyramid', 'tri-pyramid', 'pent-pyramid', 'hex-pyramid']); return { clue: `I have ${OBJ[k].faces}, and my triangles meet at one point. What am I?`, answer: cap(OBJ[k].name), worked: `A pyramid with ${an(OBJ[k].base)} base: ${an(OBJ[k].name)}` }; },
        (rng) => { const k = rc(rng, ['tri-prism', 'pent-prism', 'hex-prism', 'sq-pyramid', 'pent-pyramid', 'hex-pyramid']); return { clue: `What shape is the base of ${an(OBJ[k].name)}?`, answer: cap(OBJ[k].base), worked: `${cap(an(OBJ[k].name))} is named after its base: ${an(OBJ[k].base)}` }; },
        (rng) => { const k = rc(rng, ['tri-prism', 'pent-prism', 'hex-prism', 'cube']); return { clue: `I am a prism. My faces are ${OBJ[k].faces}. What am I?`, answer: cap(OBJ[k].name), worked: `The matching ends name the prism: ${an(OBJ[k].name)}` }; },
        (rng) => { const k = rc(rng, ['cube', 'cuboid', 'tri-prism', 'sq-pyramid', 'tri-pyramid']), cells = { cube: 'cube', cuboid: 'prism', 'tri-prism': 'tri-prism', 'sq-pyramid': 'pyramid', 'tri-pyramid': 'tetrahedron' }[k]; return { clue: 'Which object does this net fold into?', answer: cap(OBJ[k].name), diagram: netOf(rng, cells), worked: `The net has ${OBJ[k].faces}: ${an(OBJ[k].name)}` }; },
        (rng) => { const k = rc(rng, ['cube', 'cuboid', 'tri-prism']); return { clue: `How many faces meet at each vertex of ${an(OBJ[k].name)}?`, answer: '3', diagram: objs([k]), worked: 'Look at any corner: $3$ faces meet there' }; },
        (rng) => { const k = rc(rng, S2_POLY); return { clue: `${cap(an(OBJ[k].name))} has $${OBJ[k].F}$ faces and $${OBJ[k].V}$ vertices. How many edges does it have?`, answer: String(OBJ[k].E), diagram: objs([k]), worked: `Count the edges on the drawing: $${OBJ[k].E}$` }; },
        (rng) => { const [a, b] = pick(rng, S2_POLY, 2); if (OBJ[a].E === OBJ[b].E) return null; const m = OBJ[a].E > OBJ[b].E ? a : b; return { clue: `Which has more edges, ${an(OBJ[a].name)} or ${an(OBJ[b].name)}?`, answer: cap(OBJ[m].name), diagram: objs([a, b]), worked: `$${OBJ[a].E}$ edges and $${OBJ[b].E}$ edges: the ${OBJ[m].name}` }; },
        (rng) => { const k = rc(rng, ['tri-prism', 'sq-pyramid', 'tri-pyramid', 'cuboid']); const nf = k === 'sq-pyramid' ? 4 : k === 'tri-pyramid' ? 4 : k === 'tri-prism' ? 2 : 0; if (!nf) return { clue: 'How many of the faces of a rectangular prism are rectangles?', answer: '6', worked: 'All $6$ faces are rectangles: $6$' }; return { clue: `How many triangle faces does ${an(OBJ[k].name)} have?`, answer: String(nf), diagram: objs([k]), worked: `${cap(an(OBJ[k].name))} has ${OBJ[k].faces}: $${nf}$` }; },
        (rng) => { const k = rc(rng, ['cube', 'cuboid', 'tri-prism', 'sq-pyramid']); return { clue: `How many squares or rectangles are in the net of ${an(OBJ[k].name)}?`, answer: String({ cube: 6, cuboid: 6, 'tri-prism': 3, 'sq-pyramid': 1 }[k]), worked: `The net has ${OBJ[k].faces}: $${{ cube: 6, cuboid: 6, 'tri-prism': 3, 'sq-pyramid': 1 }[k]}$` }; },
    ],
    Hard: [
        (rng) => { const k = rc(rng, S2_POLY), n = ri(rng, 2, 4); return { clue: `${who(rng)} makes $${n}$ ${OBJ[k].name}s from straws, one straw for each edge. How many straws are needed?`, answer: String(n * OBJ[k].E), worked: `Each has $${OBJ[k].E}$ edges: $${n} \\times ${OBJ[k].E} = ${n * OBJ[k].E}$` }; },
        (rng) => { const k = rc(rng, S2_POLY), n = ri(rng, 2, 3); return { clue: `${who(rng)} joins the corners of $${n}$ ${OBJ[k].name}s with balls of clay, one ball at each vertex. How many balls of clay are used?`, answer: String(n * OBJ[k].V), worked: `Each has $${OBJ[k].V}$ vertices: $${n} \\times ${OBJ[k].V} = ${n * OBJ[k].V}$` }; },
        (rng) => { const [a, b] = pick(rng, S2_POLY, 2); const d = Math.abs(OBJ[a].F - OBJ[b].F); return { clue: `How many more faces does the object with more faces have: ${an(OBJ[a].name)} or ${an(OBJ[b].name)}?`, answer: String(d), worked: `$${OBJ[a].F}$ and $${OBJ[b].F}$ faces: the difference is $${d}$` }; },
    ],
};

const S3_POLY = POLY;
const objectsS3 = {
    Easy: [
        (rng) => { const k = rc(rng, S3_POLY); return { clue: `Find the number of faces, edges and vertices of ${an(OBJ[k].name)}.`, answer: `F ${OBJ[k].F}, E ${OBJ[k].E}, V ${OBJ[k].V}`, diagram: objs([k]), worked: `Count each on the drawing: ${fev(k)}` }; },
        (rng) => { const k = rc(rng, S3_POLY); return { clue: 'Name this object.', answer: cap(OBJ[k].name), diagram: objs([k]), worked: `It has ${OBJ[k].faces}: ${an(OBJ[k].name)}` }; },
        (rng) => { const k = rc(rng, S3_POLY); return { clue: `Is ${an(OBJ[k].name)} a prism or a pyramid?`, answer: cap(OBJ[k].fam), worked: OBJ[k].fam === 'prism' ? `It has two matching ends joined by rectangles: a prism` : `Its triangle faces meet at one point: a pyramid` }; },
        (rng) => { const k = rc(rng, S3_POLY); return { clue: `How many vertices does ${an(OBJ[k].name)} have?`, answer: String(OBJ[k].V), diagram: objs([k]), worked: `${OBJ[k].fam === 'prism' ? `Two ends of $${OBJ[k].V / 2}$ corners` : `$${OBJ[k].V - 1}$ base corners and the apex`}: $${OBJ[k].V}$` }; },
        (rng) => { const k = rc(rng, S3_POLY); return { clue: `How many edges does ${an(OBJ[k].name)} have?`, answer: String(OBJ[k].E), worked: `${OBJ[k].fam === 'prism' ? `$${OBJ[k].E / 3}$ on each end and $${OBJ[k].E / 3}$ joining them` : `$${OBJ[k].E / 2}$ round the base and $${OBJ[k].E / 2}$ up to the apex`}: $${OBJ[k].E}$` }; },
        (rng) => { const ks = pick(rng, S3_POLY, 4), i = ri(rng, 0, 3); return { clue: `Which object is ${an(OBJ[ks[i]].name)}?`, answer: LET[i], diagram: objs(ks), worked: `${LET[i]} has ${OBJ[ks[i]].faces}` }; },
    ],
    Medium: [
        (rng) => { const k = rc(rng, S3_POLY); return { clue: `${cap(an(OBJ[k].name))} has $${OBJ[k].F}$ faces and $${OBJ[k].V}$ vertices. Use $F + V - E = 2$ to find the number of edges.`, answer: String(OBJ[k].E), worked: `$${OBJ[k].F} + ${OBJ[k].V} - E = 2$, so $E = ${OBJ[k].E}$` }; },
        (rng) => { const k = rc(rng, S3_POLY); return { clue: `A solid has $${OBJ[k].E}$ edges and $${OBJ[k].V}$ vertices. How many faces does it have?`, answer: String(OBJ[k].F), worked: `$F + ${OBJ[k].V} - ${OBJ[k].E} = 2$, so $F = ${OBJ[k].F}$` }; },
        (rng) => { const k = rc(rng, S3_POLY); return { clue: `Check Euler's rule for ${an(OBJ[k].name)}: what is $F + V - E$?`, answer: '2', diagram: objs([k]), worked: `$${OBJ[k].F} + ${OBJ[k].V} - ${OBJ[k].E} = 2$` }; },
        (rng) => { const k = rc(rng, ['cuboid', 'tri-prism', 'cylinder', 'sq-pyramid', 'cone']), cells = { cuboid: 'prism', 'tri-prism': 'tri-prism', cylinder: 'cylinder', 'sq-pyramid': 'pyramid', cone: 'cone' }[k]; return { clue: 'Name the object this net folds into.', answer: cap(OBJ[k].name), diagram: netOf(rng, cells), worked: `${{ cuboid: 'Six rectangles in matching pairs', 'tri-prism': 'Two triangles and three rectangles', cylinder: 'Two circles and a rectangle', 'sq-pyramid': 'A square and four triangles', cone: 'A circle and part of a larger circle' }[k]}: ${an(OBJ[k].name)}` }; },
        (rng) => { const n = ri(rng, 5, 9), fam = rc(rng, ['prism', 'pyramid']); const [F, E, V] = fam === 'prism' ? [n + 2, 3 * n, 2 * n] : [n + 1, 2 * n, n + 1]; return { clue: `A ${fam} has a base with $${n}$ sides. How many faces does it have?`, answer: String(F), worked: fam === 'prism' ? `$${n}$ rectangles and two bases: $${F}$ faces (with $${E}$ edges and $${V}$ vertices)` : `$${n}$ triangles and one base: $${F}$ faces (with $${E}$ edges and $${V}$ vertices)` }; },
        (rng) => { const right = ri(rng, 0, 3), nets = [0, 1, 2, 3].map(i => (i === right ? rc(rng, CUBE_NETS) : NOT_NETS[ri(rng, 0, NOT_NETS.length - 1)])); return { clue: 'Only one of these is the net of a cube. Which one?', answer: LET[right], diagram: { type: 'net', essential: true, kind: 'choice', dims: { nets }, show: {} }, worked: `Fold each in your head: only ${LET[right]} covers all six faces once` }; },
    ],
    Hard: [
        (rng) => { const n = ri(rng, 7, 12); return { clue: `A prism has $${n + 2}$ faces and $${2 * n}$ vertices. How many edges does it have?`, answer: String(3 * n), worked: `$${n + 2} + ${2 * n} - E = 2$, so $E = ${3 * n}$` }; },
        (rng) => { const a = ri(rng, 5, 9), b = ri(rng, 5, 9); const pv = 2 * a, yv = b + 1; if (pv === yv) return null; return { clue: `Which has more vertices: a prism with a ${a}-sided base or a pyramid with a ${b}-sided base?`, answer: pv > yv ? 'The prism' : 'The pyramid', worked: `Prism: $2 \\times ${a} = ${pv}$; pyramid: $${b} + 1 = ${yv}$: ${pv > yv ? 'the prism' : 'the pyramid'}` }; },
        (rng) => { const n = ri(rng, 6, 12); return { clue: `A prism has $${2 * n}$ vertices. How many sides does its base have?`, answer: String(n), worked: `Half the vertices are on each end: $${2 * n} \\div 2 = ${n}$` }; },
        (rng) => { const q = rc(rng, [['Is a cube a prism?', 'Yes', 'It has two matching square ends joined by squares: yes'], ['Can a pyramid have $5$ edges?', 'No', 'A pyramid has twice as many edges as base sides, so the number is even: no'], ['Is a cylinder a prism?', 'No', 'A prism has flat faces only, and a cylinder has a curved surface: no']]); return { clue: q[0], answer: q[1], worked: q[2] }; },
        (rng) => { const n = ri(rng, 6, 10); return { clue: `A pyramid has $${2 * n}$ edges. How many sides does its base have, and how many faces does it have?`, answer: `${n} sides, ${n + 1} faces`, worked: `Half the edges go round the base: $${n}$ sides; with the base, $${n} + 1 = ${n + 1}$ faces` }; },
        (rng) => { const n = ri(rng, 6, 10); return { clue: `A prism has $${3 * n}$ edges. How many vertices does it have?`, answer: String(2 * n), worked: `$${3 * n} \\div 3 = ${n}$ sides on each end, so $2 \\times ${n} = ${2 * n}$ vertices` }; },
    ],
};
const objects = byRank({ 1: objectsS1, 2: objectsS2, 3: objectsS3 });

// ─── Nets ────────────────────────────────────────────────────────────────────
function netOf(rng, kind) {
    const D = {
        cube: { cells: rc(rng, CUBE_NETS) },
        prism: { l: ri(rng, 6, 9), w: ri(rng, 2, 4), h: ri(rng, 3, 5) },
        'tri-prism': (() => { const s = ri(rng, 4, 6); return { a: s, b: s, c: ri(rng, 4, s + 1), L: ri(rng, 8, 11) }; })(),
        cylinder: { r: ri(rng, 2, 3), h: ri(rng, 5, 9) },
        pyramid: (() => { const s = ri(rng, 4, 6); return { s, sl: ri(rng, s, s + 3) }; })(),
        cone: (() => { const r = ri(rng, 3, 4); return { r, sl: ri(rng, 2 * r + 1, 3 * r) }; })(),
        tetrahedron: { s: 6 },
    }[kind];
    return { type: 'net', essential: true, kind, dims: D, show: {}, unit: 'cm' };
}

// ─── Cube models ─────────────────────────────────────────────────────────────
const sum = (a) => a.reduce((t, v) => t + v, 0);
const frontH = (H) => H[0].map((_, c) => Math.max(...H.map(r => r[c])));
const rightH = (H) => H.map(r => Math.max(...r));
const frontRows = (H) => { const f = frontH(H), t = Math.max(...f); return Array.from({ length: t }, (_, j) => f.map(h => (h >= t - j ? 1 : 0))); };
const topRows = (H) => [...H].reverse().map(r => r.map(h => (h ? 1 : 0)));
const cubes = (heights, arrows = false) => ({ type: 'cubes', essential: true, heights, arrows });
function stack(rng, lo, hi, maxH = 3) {
    for (let t = 0; t < 60; t++) {
        const R = ri(rng, 1, 2), C = ri(rng, 2, 4), H = Array.from({ length: R }, () => Array.from({ length: C }, () => ri(rng, 1, maxH)));
        const n = sum(H.flat());
        if (n >= lo && n <= hi && readsClearly(H)) return H;
    }
    return null;
}
const box = (l, w, h) => Array.from({ length: w }, () => Array(l).fill(h));

// ─── Volume ──────────────────────────────────────────────────────────────────
const volS1 = {
    Easy: [
        (rng) => { const H = stack(rng, 3, 8, 2); if (!H) return null; const n = sum(H.flat()); return { clue: 'How many blocks are in this model?', answer: String(n), diagram: cubes(H), worked: `Count every block: $${n}$` }; },
        (rng) => { const n = ri(rng, 3, 7); return { clue: `${who(rng)} builds a tower $${n}$ blocks tall. How many blocks are in the tower?`, answer: String(n), diagram: cubes([[n]]), worked: `One block on top of another: $${n}$` }; },
        (rng) => { const a = ri(rng, 2, 5); return { clue: 'How many blocks are in this row?', answer: String(a), diagram: cubes([Array(a).fill(1)]), worked: `Count along the row: $${a}$` }; },
        (rng) => { const H = stack(rng, 3, 8, 2); if (!H) return null; const n = sum(H.flat()); return { clue: `How many blocks did ${who(rng)} use to build this?`, answer: String(n), diagram: cubes(H), worked: `Count the blocks, top and bottom: $${n}$` }; },
        (rng) => { const a = ri(rng, 2, 4); return { clue: 'How many blocks are in the bottom layer?', answer: String(a), diagram: cubes([Array(a).fill(2)]), worked: `The bottom layer is a row of $${a}$` }; },
        (rng) => { const a = ri(rng, 2, 4), b = ri(rng, 1, 3); return { clue: `This tower has $${a}$ blocks. ${who(rng)} adds $${b}$ more. How many blocks now?`, answer: String(a + b), diagram: cubes([[a]]), worked: `$${a} + ${b} = ${a + b}$` }; },
    ],
    Medium: [
        (rng) => { const H = stack(rng, 4, 8, 2); if (!H) return null; const n = sum(H.flat()); return { clue: `${who(rng)} copies this model twice. How many blocks are needed?`, answer: String(2 * n), diagram: cubes(H), worked: `One model has $${n}$: $${n} + ${n} = ${2 * n}$` }; },
        (rng) => { const n = ri(rng, 6, 10), a = ri(rng, 2, n - 3); return { clue: `${who(rng)} has $${n}$ blocks and builds a tower of $${a}$. How many blocks are left?`, answer: String(n - a), worked: `$${n} - ${a} = ${n - a}$` }; },
        (rng) => { const ns = shuffled(rng, [ri(rng, 3, 4), ri(rng, 5, 6), ri(rng, 7, 9)]); const big = Math.max(...ns), i = ns.indexOf(big); return { clue: `Models A, B and C use $${ns[0]}$, $${ns[1]}$ and $${ns[2]}$ blocks. Which model uses the most?`, answer: LET[i], worked: `$${big}$ is the most: ${LET[i]}` }; },
        (rng) => { const H = stack(rng, 4, 9, 2); if (!H) return null; const n = sum(H.flat()), m = n + rc(rng, [-2, -1, 1, 2]); return { clue: `This model uses some blocks. Model B uses $${m}$ blocks. Which model uses more?`, answer: m > n ? 'Model B' : 'This model', diagram: cubes(H), worked: `This model has $${n}$ blocks: ${m > n ? `$${m}$ is more, so Model B` : `$${n}$ is more, so this model`}` }; },
        (rng) => { const l = ri(rng, 2, 3), h = 2; return { clue: 'How many blocks are in this model?', answer: String(l * 2 * h), diagram: cubes(box(l, 2, h)), worked: `$${l * 2}$ in each layer and $2$ layers: $${l * 2} + ${l * 2} = ${l * 4}$` }; },
        (rng) => { const a = ri(rng, 3, 6), b = ri(rng, 3, 6); if (a === b) return null; return { clue: `${who(rng)}'s tower has $${a}$ blocks and ${who(rng)}'s has $${b}$. How many more blocks are in the taller tower?`, answer: String(Math.abs(a - b)), worked: `$${Math.max(a, b)} - ${Math.min(a, b)} = ${Math.abs(a - b)}$` }; },
        (rng) => { const H = stack(rng, 4, 9, 2); if (!H) return null; const n = sum(H.flat()), want = n + ri(rng, 1, 3); return { clue: `How many more blocks are needed to make $${want}$ blocks?`, answer: String(want - n), diagram: cubes(H), worked: `There are $${n}$: $${want} - ${n} = ${want - n}$` }; },
        (rng) => { const a = ri(rng, 2, 4); return { clue: `Two towers of $${a}$ blocks are joined. How many blocks altogether?`, answer: String(2 * a), diagram: cubes([[a, a]]), worked: `$${a} + ${a} = ${2 * a}$` }; },
        (rng) => { const H = stack(rng, 4, 8, 2); if (!H) return null; const top = H.flat().filter(h => h === 2).length; return { clue: 'How many blocks are in the top layer?', answer: String(top), diagram: cubes(H), worked: `Count the blocks sitting on other blocks: $${top}$` }; },
    ],
    Hard: [
        (rng) => { const a = ri(rng, 2, 4), k = 2, n = k * a + ri(rng, 2, 5), p = who(rng); return { clue: `${p} has $${n}$ blocks and builds $${k}$ towers of $${a}$. How many blocks are left?`, answer: String(n - k * a), worked: `The towers use $${a} + ${a} = ${k * a}$, and $${n} - ${k * a} = ${n - k * a}$` }; },
        (rng) => { const ns = shuffled(rng, [ri(rng, 3, 5), ri(rng, 6, 8), ri(rng, 9, 12)]); const hi = Math.max(...ns), lo = Math.min(...ns); return { clue: `Models A, B and C use $${ns[0]}$, $${ns[1]}$ and $${ns[2]}$ blocks. How many more blocks does the biggest model use than the smallest?`, answer: String(hi - lo), worked: `$${hi} - ${lo} = ${hi - lo}$` }; },
        (rng) => { const l = ri(rng, 2, 3); return { clue: 'This model has a second row hidden behind the front row, the same as the front. How many blocks are there?', answer: String(4 * l), diagram: cubes(box(l, 2, 2)), worked: `$${2 * l}$ in the front, $${2 * l}$ behind: $${4 * l}$` }; },
        (rng) => { const H = stack(rng, 5, 9, 3); if (!H) return null; const n = sum(H.flat()); return { clue: 'Some blocks are hidden under others. How many blocks are in the model?', answer: String(n), diagram: cubes(H), worked: `Count each stack from the top down: ${H.flat().join(' + ')} = ${n}` }; },
        (rng) => { const a = ri(rng, 2, 3); return { clue: `${who(rng)} builds $${a}$ towers of $3$ blocks. How many blocks are used?`, answer: String(3 * a), diagram: cubes([Array(a).fill(3)]), worked: `$${Array(a).fill(3).join(' + ')} = ${3 * a}$` }; },
    ],
};
const cm3 = (v) => ({ answer: String(v), answerDisplay: `${v} cm³`, unit: 'cm³' });
const volS2 = {
    Easy: [
        (rng) => { const H = stack(rng, 5, 12); if (!H) return null; const n = sum(H.flat()); return { clue: 'Each cube is $1\\text{ cm}^3$. What is the volume of the model?', ...cm3(n), diagram: cubes(H), worked: `Count the cubes: $${n}$ cm³` }; },
        (rng) => { const l = ri(rng, 2, 4), w = ri(rng, 1, 2); return { clue: 'How many centimetre cubes are in one layer of this model?', answer: String(l * w), diagram: cubes(box(l, w, 1)), worked: `$${w}$ ${w === 1 ? 'row' : 'rows'} of $${l}$: $${l * w}$` }; },
        (rng) => { const n = ri(rng, 6, 15); return { clue: `A box is filled with $${n}$ centimetre cubes. What is its volume?`, ...cm3(n), worked: `Each cube is $1$ cm³: $${n}$ cm³` }; },
        (rng) => { const H = stack(rng, 5, 12); if (!H) return null; const n = sum(H.flat()); return { clue: 'What is the volume of this model in cubic centimetres?', ...cm3(n), diagram: cubes(H), worked: `Count every cube, hidden ones too: $${n}$ cm³` }; },
        (rng) => { const a = ri(rng, 4, 9), b = ri(rng, 4, 9); if (a === b) return null; return { clue: `Model A has a volume of $${a}\\text{ cm}^3$ and model B $${b}\\text{ cm}^3$. Which has the larger volume?`, answer: a > b ? 'A' : 'B', worked: `$${Math.max(a, b)}$ cm³ is larger: ${a > b ? 'A' : 'B'}` }; },
        (rng) => { const u = rc(rng, [['a sugar cube', 'cubic centimetres'], ['a fridge', 'cubic metres'], ['a dice', 'cubic centimetres'], ['a classroom', 'cubic metres']]); return { clue: `Would you measure the volume of ${u[0]} in cubic centimetres or cubic metres?`, answer: cap(u[1]), worked: `${cap(u[0])} is ${u[1] === 'cubic metres' ? 'large' : 'small'}: ${u[1]}` }; },
    ],
    Medium: [
        (rng) => { const a = ri(rng, 6, 12); return { clue: `${who(rng)} builds a model of $${a}\\text{ cm}^3$ and doubles it. What is the new volume?`, ...cm3(2 * a), worked: `$2 \\times ${a} = ${2 * a}$ cm³` }; },
        (rng) => { const l = ri(rng, 2, 4), w = 2, h = ri(rng, 2, 3); return { clue: 'The model is built in equal layers. What is its volume?', ...cm3(l * w * h), diagram: cubes(box(l, w, h)), worked: `$${l * w}$ cubes in each layer, $${h}$ layers: $${l * w} \\times ${h} = ${l * w * h}$ cm³` }; },
        (rng) => { const per = ri(rng, 4, 9), n = ri(rng, 2, 4); return { clue: `A model has $${n}$ layers with $${per}$ cubes in each. What is its volume?`, ...cm3(per * n), worked: `$${per} \\times ${n} = ${per * n}$ cm³` }; },
        (rng) => { const H = stack(rng, 5, 11); if (!H) return null; const n = sum(H.flat()), m = n + ri(rng, 2, 5); return { clue: `How many more centimetre cubes are needed to make a volume of $${m}\\text{ cm}^3$?`, answer: String(m - n), diagram: cubes(H), worked: `It has $${n}$: $${m} - ${n} = ${m - n}$` }; },
        (rng) => { const l = ri(rng, 2, 4), w = ri(rng, 1, 2); return { clue: `This is one layer. ${who(rng)} stacks $3$ layers like it. What is the volume?`, ...cm3(3 * l * w), diagram: cubes(box(l, w, 1)), worked: `$${l * w}$ in a layer: $${l * w} \\times 3 = ${3 * l * w}$ cm³` }; },
        (rng) => { const v = ri(rng, 12, 24), per = rc(rng, [2, 3, 4, 6].filter(p => v % p === 0)); if (!per) return null; return { clue: `A model of $${v}\\text{ cm}^3$ is built in layers of $${per}$ cubes. How many layers?`, answer: String(v / per), worked: `$${v} \\div ${per} = ${v / per}$` }; },
        (rng) => { const a = ri(rng, 3, 6), b = ri(rng, 3, 6); return { clue: `Two models of $${a}\\text{ cm}^3$ and $${b}\\text{ cm}^3$ are joined. What is the total volume?`, ...cm3(a + b), worked: `$${a} + ${b} = ${a + b}$ cm³` }; },
    ],
    Hard: [
        (rng) => { const v = rc(rng, [12, 16, 18, 24]), opts = [[2, 2], [2, 3], [3, 2], [2, 4], [3, 3]].filter(([l, w]) => v % (l * w) === 0); const [l, w] = rc(rng, opts); return { clue: `${who(rng)} wants a model with a volume of $${v}\\text{ cm}^3$ and a bottom layer of $${l}$ by $${w}$ cubes. How many layers high is it?`, answer: String(v / (l * w)), worked: `$${l} \\times ${w} = ${l * w}$ in a layer: $${v} \\div ${l * w} = ${v / (l * w)}$` }; },
        (rng) => { const v = rc(rng, [8, 12, 18]); const ways = { 8: '2 × 2 × 2, 4 × 2 × 1, 8 × 1 × 1', 12: '3 × 2 × 2, 6 × 2 × 1, 4 × 3 × 1', 18: '3 × 3 × 2, 6 × 3 × 1, 9 × 2 × 1' }[v]; return { clue: `Give two different rectangular models with a volume of $${v}\\text{ cm}^3$.`, answer: ways.split(', ').slice(0, 2).join(' and '), worked: `Any three numbers that multiply to $${v}$: ${ways}` }; },
        (rng) => { const l = ri(rng, 2, 4), w = 2, h = ri(rng, 2, 3), gone = ri(rng, 1, 3); return { clue: `$${gone}$ cubes are taken from this model. What is the volume now?`, ...cm3(l * w * h - gone), diagram: cubes(box(l, w, h)), worked: `$${l * w} \\times ${h} = ${l * w * h}$, then $${l * w * h} - ${gone} = ${l * w * h - gone}$ cm³` }; },
        (rng) => { const H = stack(rng, 6, 12); if (!H) return null; const n = sum(H.flat()), l = ri(rng, 2, 3), w = 2, h = Math.ceil(n / (l * w)), full = l * w * h; return { clue: `Does this model have the same volume as a ${l} × ${w} × ${h} block of cubes?`, answer: n === full ? 'Yes' : 'No', diagram: cubes(H), worked: `This model is $${n}$ cm³; the block is $${full}$ cm³: ${n === full ? 'yes' : 'no'}` }; },
        (rng) => { const l = ri(rng, 2, 3), h = ri(rng, 2, 3), w = 2; const v = l * w * h; return { clue: `How many cubes would fill a box that is $${l}$ cubes long, $${w}$ wide and $${h}$ high?`, answer: String(v), worked: `$${l} \\times ${w} \\times ${h} = ${v}$` }; },
    ],
};
const prismD = (l, w, h, find = 'V') => ({ type: 'solid', essential: true, kind: 'prism', dims: { l, w, h }, unit: 'cm', find });
const volS3 = {
    Easy: [
        (rng) => { const l = ri(rng, 2, 4), w = 2, h = ri(rng, 2, 3); return { clue: 'Count the cubes in layers to find the volume. Each cube is $1\\text{ cm}^3$.', ...cm3(l * w * h), diagram: cubes(box(l, w, h)), worked: `$${l * w}$ in a layer, $${h}$ layers: $${l * w * h}$ cm³` }; },
        (rng) => { const l = ri(rng, 3, 9), w = ri(rng, 2, 6), h = ri(rng, 2, 6); return { clue: 'Find the volume of the rectangular prism.', ...cm3(l * w * h), diagram: prismD(l, w, h), worked: `$V = ${l} \\times ${w} \\times ${h} = ${l * w * h}$ cm³` }; },
        (rng) => { const s = ri(rng, 2, 6); return { clue: `Find the volume of a cube with edges of $${s}$ cm.`, ...cm3(s ** 3), worked: `$${s} \\times ${s} \\times ${s} = ${s ** 3}$ cm³` }; },
        (rng) => { const b = ri(rng, 6, 20), h = ri(rng, 2, 6); return { clue: `The base of a prism has an area of $${b}\\text{ cm}^2$ and it is $${h}$ cm high. Find its volume.`, ...cm3(b * h), worked: `$${b} \\times ${h} = ${b * h}$ cm³` }; },
        (rng) => { const l = ri(rng, 3, 8), w = ri(rng, 2, 5); return { clue: `How many centimetre cubes cover the bottom of a box $${l}$ cm long and $${w}$ cm wide?`, answer: String(l * w), worked: `$${l} \\times ${w} = ${l * w}$` }; },
        (rng) => { const u = rc(rng, [['a swimming pool', 'm³'], ['a lunch box', 'cm³'], ['a shipping container', 'm³'], ['an eraser', 'cm³']]); return { clue: `Which unit suits the volume of ${u[0]}: cm³ or m³?`, answer: u[1], worked: `${cap(u[0])}: ${u[1]}` }; },
    ],
    Medium: [
        (rng) => { const l = ri(rng, 4, 12), w = ri(rng, 3, 8), h = ri(rng, 3, 10); return { clue: `A box is $${l}$ cm long, $${w}$ cm wide and $${h}$ cm high. What is its volume?`, ...cm3(l * w * h), worked: `$${l} \\times ${w} \\times ${h} = ${grp(l * w * h)}$ cm³` }; },
        (rng) => { const l = ri(rng, 2, 6), w = ri(rng, 2, 5), h = ri(rng, 2, 4); const v = l * w * h; return { clue: `A room is $${l}$ m long, $${w}$ m wide and $${h}$ m high. What is its volume?`, answer: String(v), answerDisplay: `${v} m³`, unit: 'm³', worked: `$${l} \\times ${w} \\times ${h} = ${v}$ m³` }; },
        (rng) => { const l = ri(rng, 3, 8), w = ri(rng, 2, 5), h = ri(rng, 2, 6); return { clue: 'Find the volume of the prism.', ...cm3(l * w * h), diagram: prismD(l, w, h), worked: `$${l} \\times ${w} = ${l * w}$ cm² in the base, $\\times ${h} = ${l * w * h}$ cm³` }; },
        (rng) => { const l = ri(rng, 3, 6), w = ri(rng, 2, 4), h = ri(rng, 2, 5), n = ri(rng, 2, 4); return { clue: `${who(rng)} stacks $${n}$ boxes, each $${l}$ cm by $${w}$ cm by $${h}$ cm. What is their total volume?`, ...cm3(n * l * w * h), worked: `One box is $${l * w * h}$ cm³: $${n} \\times ${l * w * h} = ${n * l * w * h}$ cm³` }; },
        (rng) => { const a = [ri(rng, 3, 6), ri(rng, 2, 4), ri(rng, 2, 4)], b = [ri(rng, 3, 6), ri(rng, 2, 4), ri(rng, 2, 4)]; const va = a[0] * a[1] * a[2], vb = b[0] * b[1] * b[2]; if (va === vb) return null; return { clue: `Box A is ${a.join(' cm by ')} cm and box B is ${b.join(' cm by ')} cm. Which holds more?`, answer: va > vb ? 'A' : 'B', worked: `A: $${va}$ cm³, B: $${vb}$ cm³: ${va > vb ? 'A' : 'B'}` }; },
        (rng) => { const s = ri(rng, 2, 4), n = ri(rng, 3, 6); return { clue: `How many $1$ cm cubes fit in a box $${s * n}$ cm by $${s}$ cm by $${s}$ cm?`, answer: String(s * n * s * s), worked: `$${s * n} \\times ${s} \\times ${s} = ${s * n * s * s}$` }; },
    ],
    Hard: [
        (rng) => { const l = ri(rng, 3, 9), w = ri(rng, 2, 6), h = ri(rng, 2, 6); return { clue: `A prism has a volume of $${l * w * h}\\text{ cm}^3$. It is $${l}$ cm long and $${w}$ cm wide. How high is it?`, answer: String(h), answerDisplay: `${h} cm`, unit: 'cm', diagram: prismD(l, w, h, 'h'), worked: `$${l} \\times ${w} = ${l * w}$; $${l * w * h} \\div ${l * w} = ${h}$ cm` }; },
        (rng) => { const l = ri(rng, 4, 10), w = ri(rng, 2, 6), h = ri(rng, 2, 5); return { clue: `A box holds $${l * w * h}$ centimetre cubes. Its base is $${l}$ cm by $${w}$ cm. What is its height?`, answer: String(h), answerDisplay: `${h} cm`, unit: 'cm', worked: `$${l * w * h} \\div (${l} \\times ${w}) = ${h}$ cm` }; },
        (rng) => { const l = ri(rng, 10, 20), w = ri(rng, 5, 10), d = rc(rng, [0.5, 1, 2]); const v = dec(l * w * d); return { clue: `A concrete slab is $${l}$ m long, $${w}$ m wide and $${d}$ m deep. How much concrete is needed?`, answer: String(v), answerDisplay: `${v} m³`, unit: 'm³', worked: `$${l} \\times ${w} \\times ${d} = ${v}$ m³` }; },
        (rng) => { const s = ri(rng, 2, 5), big = s * ri(rng, 2, 3); const n = (big / s) ** 3; return { clue: `How many cubes with $${s}$ cm edges fit in a cube with $${big}$ cm edges?`, answer: String(n), worked: `$${big} \\div ${s} = ${big / s}$ along each edge: $${big / s} \\times ${big / s} \\times ${big / s} = ${n}$` }; },
        (rng) => { const [a, b] = [ri(rng, 2, 4), ri(rng, 2, 4)], h = ri(rng, 2, 4); const v1 = a * b * h, v2 = a * b * 2 * h; return { clue: `A box is $${a}$ cm by $${b}$ cm by $${h}$ cm. Its height is doubled. What is the new volume?`, ...cm3(v2), worked: `$${v1}$ cm³ doubles: $${a} \\times ${b} \\times ${2 * h} = ${v2}$ cm³` }; },
        (rng) => { const l = ri(rng, 4, 8), w = ri(rng, 3, 6), h = ri(rng, 3, 6), c = ri(rng, 2, 3); const v = l * w * h - c ** 3; return { clue: `A $${c}$ cm cube is cut from the corner of a $${l}$ cm by $${w}$ cm by $${h}$ cm block. What volume is left?`, ...cm3(v), worked: `$${l * w * h} - ${c ** 3} = ${v}$ cm³` }; },
    ],
};
const volume = byRank({ 1: volS1, 2: volS2, 3: volS3 });

// ─── Capacity ────────────────────────────────────────────────────────────────
const cont = (list) => ({ type: 'jugs', essential: true, jugs: list });
const jug = (max, step, level, unit, minor = 0) => ({ type: 'jugs', essential: true, jugs: [{ max, step, level, unit, minor }] });
const SIZES = [{ w: 30, h: 60 }, { w: 46, h: 70 }, { w: 64, h: 82 }, { w: 40, h: 46 }];
const capS1 = {
    Easy: [
        (rng) => { const [a, b] = shuffled(rng, [SIZES[0], SIZES[2]]); const big = a.w * a.h > b.w * b.h ? 'A' : 'B'; return { clue: 'Both containers are full of water. Which holds more?', answer: big, diagram: cont([{ ...a, level: 0.92, s: 'A' }, { ...b, level: 0.92, s: 'B' }]), worked: `The bigger container holds more: ${big}` }; },
        (rng) => { const lv = rc(rng, [[0.05, 'Empty'], [0.5, 'Half full'], [0.95, 'Full']]); return { clue: 'Is this container full, half full or empty?', answer: lv[1], diagram: cont([{ w: 48, h: 76, level: lv[0] }]), worked: `Look at the water level: ${lv[1].toLowerCase()}` }; },
        (rng) => { const [a, b] = shuffled(rng, [SIZES[0], SIZES[2]]); const small = a.w * a.h < b.w * b.h ? 'A' : 'B'; return { clue: 'Both containers are full. Which holds less?', answer: small, diagram: cont([{ ...a, level: 0.92, s: 'A' }, { ...b, level: 0.92, s: 'B' }]), worked: `The smaller container holds less: ${small}` }; },
        (rng) => { const n = ri(rng, 3, 9); return { clue: `${who(rng)} fills a jug with $${n}$ cups of water. How many cups does the jug hold?`, answer: String(n), worked: `It took $${n}$ cups: $${n}$` }; },
        (rng) => { const u = rc(rng, [['a bath', 'a cup'], ['a bucket', 'a spoon'], ['a pool', 'a bottle']]); return { clue: `Which holds more: ${u[0]} or ${u[1]}?`, answer: cap(u[0]), worked: `${cap(u[0])} is much bigger: ${u[0]}` }; },
        (rng) => { const lv = shuffled(rng, [0.3, 0.8]); const more = lv[0] > lv[1] ? 'A' : 'B'; return { clue: 'The two jugs are the same size. Which has more water in it?', answer: more, diagram: cont([{ w: 46, h: 76, level: lv[0], s: 'A' }, { w: 46, h: 76, level: lv[1], s: 'B' }]), worked: `The water is higher in ${more}` }; },
    ],
    Medium: [
        (rng) => { const a = ri(rng, 4, 9), b = ri(rng, 4, 9); if (a === b) return null; return { clue: `Jug A holds $${a}$ cups and jug B holds $${b}$ cups. Which jug holds more?`, answer: a > b ? 'A' : 'B', worked: `$${Math.max(a, b)}$ cups is more: ${a > b ? 'A' : 'B'}` }; },
        (rng) => { const a = ri(rng, 4, 9), b = ri(rng, 2, a - 1); return { clue: `A bottle holds $${a}$ glasses of water. ${who(rng)} pours out $${b}$ glasses. How many glasses are left?`, answer: String(a - b), worked: `$${a} - ${b} = ${a - b}$` }; },
        (rng) => { const n = ri(rng, 2, 5); return { clue: `A bucket holds $${n}$ jugs of water. How many jugs fill $2$ buckets?`, answer: String(2 * n), worked: `$${n} + ${n} = ${2 * n}$` }; },
        (rng) => { const lv = shuffled(rng, [0.25, 0.55, 0.9]); const hi = 'ABC'[lv.indexOf(Math.max(...lv))]; return { clue: 'These jugs are the same size. Which has the most water?', answer: hi, diagram: cont(lv.map((l, i) => ({ w: 40, h: 70, level: l, s: 'ABC'[i] }))), worked: `The highest water is in ${hi}` }; },
        (rng) => { const s = rc(rng, [['cups', 'spoons'], ['jugs', 'cups']]), a = ri(rng, 3, 8); return { clue: `${who(rng)} fills a vase using $${a}$ ${s[0]}. Would it take more or fewer ${s[1]} to fill it?`, answer: 'More', worked: `${cap(s[1])} are smaller than ${s[0]}, so more are needed than $${a}$` }; },
        (rng) => { const [a, b] = [ri(rng, 3, 6), ri(rng, 3, 6)]; return { clue: `${who(rng)} pours $${a}$ cups into a jug, then $${b}$ more cups. The jug is now full. How many cups does it hold?`, answer: String(a + b), worked: `$${a} + ${b} = ${a + b}$` }; },
    ],
    Hard: [
        (rng) => { const ns = shuffled(rng, [ri(rng, 2, 4), ri(rng, 5, 7), ri(rng, 8, 10)]); const order = [...ns].sort((x, y) => x - y).map(v => 'ABC'[ns.indexOf(v)]); return { clue: `Containers A, B and C hold $${ns[0]}$, $${ns[1]}$ and $${ns[2]}$ cups. Order them from holds least to holds most.`, answer: order.join(', '), worked: `$${[...ns].sort((x, y) => x - y).join(' < ')}$: ${order.join(', ')}` }; },
        (rng) => { const s = shuffled(rng, [SIZES[0], SIZES[1], SIZES[2]]); const v = s.map(c => c.w * c.h), order = [...v].sort((x, y) => x - y).map(x => 'ABC'[v.indexOf(x)]); return { clue: 'All three containers are full. Order them from holds least to holds most.', answer: order.join(', '), diagram: cont(s.map((c, i) => ({ ...c, level: 0.92, s: 'ABC'[i] }))), worked: `Smallest to biggest: ${order.join(', ')}` }; },
        (rng) => { const a = ri(rng, 6, 12), b = ri(rng, 2, 5); return { clue: `Jug A holds $${a}$ cups and jug B holds $${b}$ cups. How many more cups does jug A hold?`, answer: String(a - b), worked: `$${a} - ${b} = ${a - b}$` }; },
        (rng) => { const per = ri(rng, 2, 4), n = ri(rng, 2, 4); return { clue: `A bottle fills $${per}$ glasses. How many glasses do $${n}$ bottles fill?`, answer: String(per * n), worked: `$${Array(n).fill(per).join(' + ')} = ${per * n}$` }; },
        () => ({ clue: 'Container A is tall and thin. Container B is short and wide. Can you tell which holds more just by looking at how tall they are?', answer: 'No', diagram: cont([{ w: 30, h: 90, level: 0.92, s: 'A' }, { w: 64, h: 50, level: 0.92, s: 'B' }]), worked: 'Width matters too, so pour one into the other to check: no' }),
        (rng) => { const a = ri(rng, 6, 10), b = ri(rng, 2, 4); return { clue: `A jug holds $${a}$ cups. ${who(rng)} has already poured in $${b}$ cups. How many more cups fill it?`, answer: String(a - b), worked: `$${a} - ${b} = ${a - b}$` }; },
    ],
};
const mL = (v) => ({ answer: String(v), answerDisplay: `${grp(v).replace('\\,', ' ')} mL`, unit: 'mL' });
const capS2 = {
    Easy: [
        (rng) => { const v = 100 * ri(rng, 1, 9); return { clue: 'How much water is in the jug?', ...mL(v), diagram: jug(1000, 200, v, 'mL', 2), worked: `The water is at the $${v}$ mL mark: $${v}$ mL` }; },
        (rng) => { const v = 0.5 * ri(rng, 1, 3); return { clue: 'How many litres of water are in the jug?', answer: String(v), answerDisplay: `${v} L`, unit: 'L', diagram: jug(2, 0.5, v, 'L'), worked: `The water is at $${v}$ L` }; },
        (rng) => { const n = ri(rng, 2, 7); return { clue: `How many millilitres are in $${n}$ L?`, ...mL(1000 * n), worked: `$1$ L $= 1000$ mL: $${n} \\times 1000 = ${1000 * n}$ mL` }; },
        (rng) => { const u = rc(rng, [['a teaspoon', 'mL'], ['a bath', 'L'], ['a cup of tea', 'mL'], ['a bucket', 'L'], ['a bottle of medicine', 'mL'], ['a fish tank', 'L']]); return { clue: `Would you measure ${u[0]} in litres or millilitres?`, answer: u[1] === 'L' ? 'Litres' : 'Millilitres', worked: `${cap(u[0])} holds ${u[1] === 'L' ? 'a lot' : 'a little'}: ${u[1] === 'L' ? 'litres' : 'millilitres'}` }; },
        (rng) => { const v = 250 * ri(rng, 1, 3); return { clue: `How much more water is needed to fill the jug to $1000$ mL?`, ...mL(1000 - v), diagram: jug(1000, 250, v, 'mL'), worked: `$1000 - ${v} = ${1000 - v}$ mL` }; },
        (rng) => { const a = 100 * ri(rng, 2, 6), b = 100 * ri(rng, 1, 3); return { clue: `${who(rng)} pours $${a}$ mL of juice and $${b}$ mL of water into a jug. How much is in the jug?`, ...mL(a + b), worked: `$${a} + ${b} = ${a + b}$ mL` }; },
    ],
    Medium: [
        (rng) => { const L = ri(rng, 1, 4), m = 100 * ri(rng, 1, 9); return { clue: `Write $${L}$ L $${m}$ mL in millilitres.`, ...mL(1000 * L + m), worked: `$${L} \\times 1000 + ${m} = ${1000 * L + m}$ mL` }; },
        (rng) => { const m = 500 * ri(rng, 2, 9); return { clue: `How many litres is $${grp(m)}$ mL?`, answer: String(m / 1000), answerDisplay: `${m / 1000} L`, unit: 'L', worked: `$${m} \\div 1000 = ${m / 1000}$ L` }; },
        (rng) => { const a = 250 * ri(rng, 1, 3), b = 250 * ri(rng, 1, 3); const t = a + b; return { clue: `Add $${a}$ mL and $${b}$ mL. Is the total more or less than $1$ L?`, answer: t > 1000 ? 'More' : t < 1000 ? 'Less' : 'Equal', worked: `$${a} + ${b} = ${t}$ mL, ${t > 1000 ? 'more than' : t < 1000 ? 'less than' : 'equal to'} $1000$ mL` }; },
        (rng) => { const v = 50 * ri(rng, 2, 18); return { clue: 'How much water is in the jug?', ...mL(v), diagram: jug(1000, 100, v, 'mL', 2), worked: `Each small mark is $50$ mL: $${v}$ mL` }; },
        (rng) => { const b = rc(rng, [1, 2]), g = rc(rng, [200, 250]); if (1000 * b % g) return null; return { clue: `How many $${g}$ mL glasses can be filled from a $${b}$ L bottle?`, answer: String(1000 * b / g), worked: `$${1000 * b} \\div ${g} = ${1000 * b / g}$` }; },
        (rng) => { const v = 100 * ri(rng, 3, 8), d = 100 * ri(rng, 1, 2); return { clue: `${who(rng)} drinks $${d}$ mL from the jug. How much is left?`, ...mL(v - d), diagram: jug(1000, 200, v, 'mL', 2), worked: `$${v} - ${d} = ${v - d}$ mL` }; },
    ],
    Hard: [
        (rng) => { const c = rc(rng, [200, 250]), b = rc(rng, [1500, 2000, 1250]); if (b % c) return null; return { clue: `A bottle holds $${b / 1000}$ L. How many $${c}$ mL cups does it fill?`, answer: String(b / c), worked: `$${b / 1000}$ L $= ${b}$ mL; $${b} \\div ${c} = ${b / c}$` }; },
        (rng) => { const n = ri(rng, 3, 6), c = rc(rng, [250, 300, 375]); return { clue: `${who(rng)} needs $${n}$ glasses of $${c}$ mL. Is a $1$ L bottle enough?`, answer: n * c <= 1000 ? 'Yes' : 'No', worked: `$${n} \\times ${c} = ${n * c}$ mL, ${n * c <= 1000 ? 'which fits in' : 'more than'} $1000$ mL` }; },
        (rng) => { const a = [ri(rng, 1, 2), 100 * ri(rng, 2, 8)], b = 100 * ri(rng, 3, 9); const t = 1000 * a[0] + a[1] + b; return { clue: `Add $${a[0]}$ L $${a[1]}$ mL and $${b}$ mL. Give the answer in litres and millilitres.`, answer: `${Math.floor(t / 1000)} L ${t % 1000} mL`, worked: `$${1000 * a[0] + a[1]} + ${b} = ${t}$ mL $=$ $${Math.floor(t / 1000)}$ L $${t % 1000}$ mL` }; },
        (rng) => { const n = ri(rng, 3, 8), per = rc(rng, [250, 500]); const t = n * per; return { clue: `A tap drips $${per}$ mL every hour. How many litres after $${n}$ hours?`, answer: String(t / 1000), answerDisplay: `${t / 1000} L`, unit: 'L', worked: `$${n} \\times ${per} = ${t}$ mL $= ${t / 1000}$ L` }; },
        (rng) => { const v = 100 * ri(rng, 2, 7), want = 100 * ri(rng, 3, 9); if (want === v) return null; return { clue: `The jug should have $${want}$ mL. How much should be added or poured out?`, answer: want > v ? `Add ${want - v} mL` : `Pour out ${v - want} mL`, diagram: jug(1000, 200, v, 'mL', 2), worked: `It has $${v}$ mL: ${want > v ? `add $${want - v}$` : `pour out $${v - want}$`} mL` }; },
        (rng) => { const ls = shuffled(rng, [['A', 1500], ['B', 1200], ['C', 900]]).map(([, v], i) => ['ABC'[i], v]); const order = [...ls].sort((x, y) => x[1] - y[1]); return { clue: `Bottles hold ${ls.map(([n, v]) => `${n}: ${v >= 1000 ? `$${v / 1000}$ L` : `$${v}$ mL`}`).join(', ')}. Order them from least to most.`, answer: order.map(x => x[0]).join(', '), worked: `In mL: ${ls.map(([n, v]) => `${n} $${v}$`).join(', ')}: ${order.map(x => x[0]).join(', ')}` }; },
    ],
};
const capS3 = {
    Easy: [
        (rng) => { const v = ri(rng, 20, 500); return { clue: `A container has a volume of $${v}\\text{ cm}^3$. How many millilitres of water does it hold?`, ...mL(v), worked: `$1\\text{ cm}^3$ holds $1$ mL: $${v}$ mL` }; },
        (rng) => { const n = rc(rng, [1.5, 2.5, 0.75, 3.2, 0.4]); return { clue: `Write $${n}$ L in millilitres.`, ...mL(dec(n * 1000)), worked: `$${n} \\times 1000 = ${dec(n * 1000)}$ mL` }; },
        (rng) => { const m = rc(rng, [750, 1250, 2500, 400, 3600]); return { clue: `Write $${grp(m)}$ mL in litres.`, answer: String(m / 1000), answerDisplay: `${m / 1000} L`, unit: 'L', worked: `$${m} \\div 1000 = ${m / 1000}$ L` }; },
        (rng) => { const v = 0.25 * ri(rng, 1, 7); return { clue: 'How many litres are in the jug?', answer: String(v), answerDisplay: `${v} L`, unit: 'L', diagram: jug(2, 0.5, v, 'L', 2), worked: `Each small mark is $0.25$ L: $${v}$ L` }; },
        (rng) => { const n = ri(rng, 2, 9); return { clue: `How many cubic centimetres are in $${n}$ L?`, ...cm3(1000 * n), worked: `$1$ L $= 1000$ mL $= 1000\\text{ cm}^3$: $${1000 * n}$ cm³` }; },
        (rng) => { const l = ri(rng, 4, 10), w = ri(rng, 3, 6), h = ri(rng, 2, 5); return { clue: `A box is $${l}$ cm by $${w}$ cm by $${h}$ cm. How many millilitres of water does it hold?`, ...mL(l * w * h), worked: `$${l} \\times ${w} \\times ${h} = ${l * w * h}$ cm³ $=$ $${l * w * h}$ mL` }; },
    ],
    Medium: [
        (rng) => { const l = 10 * ri(rng, 2, 5), w = 10 * ri(rng, 1, 3), h = 10 * ri(rng, 1, 3); const v = l * w * h; return { clue: `A tank is $${l}$ cm by $${w}$ cm by $${h}$ cm. How many litres does it hold?`, answer: String(v / 1000), answerDisplay: `${v / 1000} L`, unit: 'L', diagram: { type: 'solid', essential: true, kind: 'prism', dims: { l, w, h }, unit: 'cm' }, worked: `$${l} \\times ${w} \\times ${h} = ${grp(v)}$ cm³ $= ${v / 1000}$ L` }; },
        (rng) => { const a = rc(rng, [1.2, 0.8, 2.5, 1.75]), b = 50 * ri(rng, 3, 9); const t = dec(a * 1000 + b); return { clue: `Add $${a}$ L and $${b}$ mL. Give the answer in millilitres.`, ...mL(t), worked: `$${a}$ L $= ${a * 1000}$ mL; $${a * 1000} + ${b} = ${t}$ mL` }; },
        (rng) => { const b = rc(rng, [1.5, 2, 1.25]), c = rc(rng, [250, 125]); return { clue: `How many $${c}$ mL cups can be filled from a $${b}$ L bottle?`, answer: String(b * 1000 / c), worked: `$${b * 1000} \\div ${c} = ${b * 1000 / c}$` }; },
        (rng) => { const n = ri(rng, 4, 12), c = rc(rng, [250, 375, 600]); const t = n * c; return { clue: `${who(rng)} fills $${n}$ bottles of $${c}$ mL. How many litres is that?`, answer: String(t / 1000), answerDisplay: `${t / 1000} L`, unit: 'L', worked: `$${n} \\times ${c} = ${t}$ mL $= ${t / 1000}$ L` }; },
        (rng) => { const v = 100 * ri(rng, 2, 9); return { clue: `A stone is dropped into a jug and the water rises by $${v}$ mL. What is the volume of the stone?`, ...cm3(v), worked: `The water rises by the stone's volume: $${v}$ mL $= ${v}$ cm³` }; },
        (rng) => { const s = ri(rng, 5, 10); return { clue: `A cube-shaped box has edges of $${s}$ cm. How many millilitres does it hold?`, ...mL(s ** 3), worked: `$${s} \\times ${s} \\times ${s} = ${s ** 3}$ cm³ $= ${s ** 3}$ mL` }; },
    ],
    Hard: [
        (rng) => { const l = 10 * ri(rng, 3, 6), w = 10 * ri(rng, 2, 4), h = 10 * ri(rng, 2, 4), f = rc(rng, [0.5, 0.25]); const v = l * w * h * f / 1000; return { clue: `A fish tank is $${l}$ cm long, $${w}$ cm wide and $${h}$ cm high. It is ${f === 0.5 ? 'half' : 'a quarter'} full. How many litres of water are in it?`, answer: String(v), answerDisplay: `${v} L`, unit: 'L', worked: `$${l} \\times ${w} \\times ${h} = ${grp(l * w * h)}$ cm³ $= ${l * w * h / 1000}$ L; $\\times ${f} = ${v}$ L` }; },
        (rng) => { const l = 10 * ri(rng, 2, 5), w = 10 * ri(rng, 2, 4), L = rc(rng, [12, 18, 24, 30]); const h = L * 1000 / (l * w); if (!Number.isInteger(h)) return null; return { clue: `A tank with a base $${l}$ cm by $${w}$ cm holds $${L}$ L. How deep is the water?`, answer: String(h), answerDisplay: `${h} cm`, unit: 'cm', worked: `$${L}$ L $= ${L * 1000}$ cm³; $${L * 1000} \\div (${l} \\times ${w}) = ${h}$ cm` }; },
        (rng) => { const l = ri(rng, 2, 5), w = ri(rng, 2, 4), d = rc(rng, [1, 2]); const kL = l * w * d; return { clue: `A pond is $${l}$ m long, $${w}$ m wide and $${d}$ m deep. $1\\text{ m}^3$ holds $1000$ L. How many litres does it hold?`, answer: String(kL * 1000), answerDisplay: `${grp(kL * 1000).replace('\\,', ' ')} L`, unit: 'L', worked: `$${l} \\times ${w} \\times ${d} = ${kL}$ m³; $${kL} \\times 1000 = ${kL * 1000}$ L` }; },
        (rng) => { const rate = rc(rng, [5, 8, 10, 12]), l = 10 * ri(rng, 4, 8), w = 10 * ri(rng, 3, 5), h = 10 * ri(rng, 3, 5); const L = l * w * h / 1000; const t = L / rate; if (!Number.isInteger(t)) return null; return { clue: `A hose fills a $${l}$ cm by $${w}$ cm by $${h}$ cm tank at $${rate}$ L a minute. How many minutes does it take?`, answer: String(t), answerDisplay: `${t} min`, unit: 'min', worked: `$${grp(l * w * h)}$ cm³ $= ${L}$ L; $${L} \\div ${rate} = ${t}$ minutes` }; },
        (rng) => { const a = rc(rng, [2.4, 1.8, 3.6]), n = rc(rng, [4, 6, 8]); const each = dec(a * 1000 / n); return { clue: `${who(rng)} shares $${a}$ L of juice equally into $${n}$ cups. How many millilitres go in each?`, ...mL(each), worked: `$${a * 1000} \\div ${n} = ${each}$ mL` }; },
        (rng) => { const v = 50 * ri(rng, 6, 14), r = 50 * ri(rng, 2, 6); return { clue: `The jug shows the water before a toy is put in. With the toy in, the water reaches $${v + r}$ mL. What is the volume of the toy?`, ...cm3(r), diagram: jug(1000, 100, v, 'mL', 2), worked: `$${v + r} - ${v} = ${r}$ mL, so $${r}$ cm³` }; },
    ],
};
const capacity = byRank({ 1: capS1, 2: capS2, 3: capS3 });

// ─── Nets (Stages 2 and 3) ───────────────────────────────────────────────────
const NET_NAME = { cube: 'cube', prism: 'rectangular prism', 'tri-prism': 'triangular prism', cylinder: 'cylinder', pyramid: 'square pyramid', cone: 'cone', tetrahedron: 'triangular pyramid' };
const NET_PARTS = { cube: 'six squares', prism: 'six rectangles in matching pairs', 'tri-prism': 'two triangles and three rectangles', cylinder: 'two circles and a rectangle', pyramid: 'a square and four triangles', cone: 'a circle and part of a larger circle', tetrahedron: 'four triangles' };
const NET_FACES = { cube: 6, prism: 6, 'tri-prism': 5, pyramid: 5, tetrahedron: 4 };
const netsS2 = {
    Easy: [
        (rng) => { const n = ri(rng, 2, 9); return { clue: `${who(rng)} makes $${n}$ cubes from nets. How many squares are cut out altogether?`, answer: String(6 * n), worked: `Each net has $6$ squares: $6 \\times ${n} = ${6 * n}$` }; },
        (rng) => { const n = ri(rng, 2, 9); return { clue: `How many triangles are needed for the nets of $${n}$ square pyramids?`, answer: String(4 * n), worked: `Each net has $4$ triangles: $4 \\times ${n} = ${4 * n}$` }; },
        (rng) => { const sd = ri(rng, 2, 9); return { clue: `Each square in a cube net has sides of $${sd}$ cm. What is the area of one square?`, answer: String(sd * sd), answerDisplay: `${sd * sd} cm²`, unit: 'cm²', worked: `$${sd} \\times ${sd} = ${sd * sd}$ cm²` }; },
        (rng) => { const k = rc(rng, ['cube', 'prism', 'pyramid', 'tri-prism']); return { clue: 'What object does this net make?', answer: cap(NET_NAME[k]), diagram: netOf(rng, k), worked: `It has ${NET_PARTS[k]}: ${an(NET_NAME[k])}` }; },
        (rng) => { const k = rc(rng, ['cube', 'prism', 'pyramid', 'tri-prism', 'tetrahedron']); return { clue: 'How many faces will the object have when this net is folded?', answer: String(NET_FACES[k]), diagram: netOf(rng, k), worked: `Each shape in the net is one face: $${NET_FACES[k]}$` }; },
        (rng) => { const k = rc(rng, ['cube', 'prism', 'pyramid', 'tri-prism']); return { clue: `What shapes make up the net of ${an(NET_NAME[k])}?`, answer: cap(NET_PARTS[k]), worked: `${cap(an(NET_NAME[k]))} has ${NET_PARTS[k]}` }; },
        (rng) => { const right = ri(rng, 0, 3), nets = [0, 1, 2, 3].map(i => (i === right ? rc(rng, CUBE_NETS) : NOT_NETS[ri(rng, 0, NOT_NETS.length - 1)])); return { clue: 'Which of these will fold to make a cube?', answer: LET[right], diagram: { type: 'net', essential: true, kind: 'choice', dims: { nets }, show: {} }, worked: `In the others, two squares fold onto the same face: ${LET[right]}` }; },
        (rng) => { const k = rc(rng, ['pyramid', 'tetrahedron', 'tri-prism']); const t = { pyramid: 4, tetrahedron: 4, 'tri-prism': 2 }[k]; return { clue: 'How many triangles are in this net?', answer: String(t), diagram: netOf(rng, k), worked: `Count the triangles: $${t}$` }; },
        (rng) => { const k = rc(rng, ['cube', 'prism']); return { clue: 'How many squares or rectangles are in this net?', answer: '6', diagram: netOf(rng, k), worked: `Count the faces: $6$` }; },
    ],
    Medium: [
        (rng) => { const k = rc(rng, ['pent-pyramid', 'hex-pyramid']); const n = k === 'pent-pyramid' ? 5 : 6; return { clue: `How many triangles are in the net of ${an(OBJ[k].name)}?`, answer: String(n), worked: `One triangle for each side of the base: $${n}$` }; },
        (rng) => { const n = ri(rng, 2, 9); return { clue: `How many rectangles are needed for the nets of $${n}$ triangular prisms?`, answer: String(3 * n), worked: `Each net has $3$ rectangles: $3 \\times ${n} = ${3 * n}$` }; },
        (rng) => { const n = ri(rng, 2, 8); return { clue: `${who(rng)} has $${4 * n}$ card triangles, all the same. How many triangular pyramids can be made?`, answer: String(n), worked: `Each needs $4$ triangles: $${4 * n} \\div 4 = ${n}$` }; },
        (rng) => { const sd = ri(rng, 2, 9); return { clue: `A cube net has a row of $4$ squares, each $${sd}$ cm wide. How long is the row?`, answer: String(4 * sd), answerDisplay: `${4 * sd} cm`, unit: 'cm', worked: `$4 \\times ${sd} = ${4 * sd}$ cm` }; },
        (rng) => { const n = ri(rng, 2, 6); return { clue: `How many circles are needed for the nets of $${n}$ cylinders?`, answer: String(2 * n), worked: `Each net has $2$ circles: $2 \\times ${n} = ${2 * n}$` }; },
        (rng) => { const n = ri(rng, 2, 6); return { clue: `How many squares are needed for the nets of $${n}$ square pyramids?`, answer: String(n), worked: `Each net has $1$ square: $${n}$` }; },
        (rng) => { const k = rc(rng, ['cylinder', 'cone', 'pyramid', 'tri-prism', 'tetrahedron']); return { clue: 'Name the object that this net folds into.', answer: cap(NET_NAME[k]), diagram: netOf(rng, k), worked: `${cap(NET_PARTS[k])}: ${an(NET_NAME[k])}` }; },
        (rng) => { const cells = rc(rng, CUBE_NETS); return { clue: 'Is this a net of a cube?', answer: 'Yes', diagram: { type: 'net', essential: true, kind: 'cube', dims: { cells }, show: {} }, worked: 'It folds into a cube with no faces overlapping: yes' }; },
        (rng) => { const cells = rc(rng, NOT_NETS); return { clue: 'Six squares are joined like this. Will they fold into a cube?', answer: 'No', diagram: { type: 'net', essential: true, kind: 'cube', dims: { cells }, show: {} }, worked: 'Two squares would land on the same face: no' }; },
        (rng) => { const k = rc(rng, ['cylinder', 'cone']); return { clue: `What flat shapes are in the net of ${an(NET_NAME[k])}?`, answer: cap(NET_PARTS[k]), worked: `${cap(an(NET_NAME[k]))}: ${NET_PARTS[k]}` }; },
        (rng) => { const k = rc(rng, ['prism', 'tri-prism']); const r = { prism: 6, 'tri-prism': 3 }[k]; return { clue: 'How many rectangles are in this net?', answer: String(r), diagram: netOf(rng, k), worked: `Count the rectangles: $${r}$` }; },
        (rng) => { const k = rc(rng, ['pyramid', 'tetrahedron']); return { clue: 'When this net is folded, how many vertices will the object have?', answer: String(k === 'pyramid' ? 5 : 4), diagram: netOf(rng, k), worked: `${cap(an(NET_NAME[k]))} has $${k === 'pyramid' ? 5 : 4}$ vertices` }; },
    ],
    Hard: [
        (rng) => { const p = ri(rng, 2, 5), c = ri(rng, 1, 4); return { clue: `${who(rng)} cuts out nets for $${p}$ square pyramids and $${c}$ ${c === 1 ? 'cube' : 'cubes'}. How many squares are cut out altogether?`, answer: String(p + 6 * c), worked: `One square in each pyramid and $6$ in each cube: $${p} + 6 \\times ${c} = ${p + 6 * c}$` }; },
        (rng) => { const k = rc(rng, ['tri-prism', 'pyramid', 'prism']); const e = { 'tri-prism': 9, pyramid: 8, prism: 12 }[k]; return { clue: 'When this net is folded, how many edges will the object have?', answer: String(e), diagram: netOf(rng, k), worked: `It makes ${an(NET_NAME[k])}, which has $${e}$ edges` }; },
        (rng) => { const k = rc(rng, ['pent-prism', 'hex-prism']); const n = k === 'pent-prism' ? 5 : 6; return { clue: `How many rectangles are in the net of ${an(OBJ[k].name)}?`, answer: String(n), worked: `One rectangle for each side of the ${OBJ[k].base}: $${n}$` }; },
        (rng) => { const cells = rc(rng, CUBE_NETS); return { clue: `${who(rng)} draws this net on card. How many fold lines does it have?`, answer: '5', diagram: { type: 'net', essential: true, kind: 'cube', dims: { cells }, show: {} }, worked: 'Six faces are joined by the dashed fold lines: $5$' }; },
        (rng) => { const k = rc(rng, ['cylinder', 'prism', 'cone']); const w = { cylinder: 'the rectangle wraps round the circles', prism: 'the strip of four faces wraps round and the two ends close it', cone: 'the curved part wraps round the circle' }[k]; return { clue: `Describe how this net folds up, and name the object.`, answer: cap(NET_NAME[k]), diagram: netOf(rng, k), worked: `${cap(w)}: ${an(NET_NAME[k])}` }; },
        (rng) => { const sq = rng() < 0.5; return { clue: sq ? 'A net has five faces: one square and four triangles. Is it a triangular prism or a square pyramid?' : 'A net has five faces: two triangles and three rectangles. Is it a triangular prism or a square pyramid?', answer: sq ? 'Square pyramid' : 'Triangular prism', worked: sq ? 'A triangular prism has two triangles and three rectangles, so this is a square pyramid' : 'A square pyramid has a square and four triangles, so this is a triangular prism' }; },
    ],
};
const netsS3 = {
    Easy: [
        (rng) => { const sd = ri(rng, 2, 9), cells = rc(rng, CUBE_NETS); return { clue: `Each square of this net is $${sd}$ cm by $${sd}$ cm. What is the total area of the net?`, answer: String(6 * sd * sd), answerDisplay: `${6 * sd * sd} cm²`, unit: 'cm²', diagram: { type: 'net', essential: true, kind: 'cube', dims: { cells, s: sd }, show: { s: `${sd} cm` }, unit: 'cm' }, worked: `$6 \\times ${sd} \\times ${sd} = ${6 * sd * sd}$ cm²` }; },
        (rng) => { const k = rc(rng, ['pent-prism', 'hex-prism']), n = ri(rng, 2, 6), r = k === 'pent-prism' ? 5 : 6; return { clue: `How many rectangles are needed for the nets of $${n}$ ${OBJ[k].name}s?`, answer: String(r * n), worked: `$${r}$ in each net: $${r} \\times ${n} = ${r * n}$` }; },
        (rng) => { const k = rc(rng, ['pent-pyramid', 'hex-pyramid']), n = ri(rng, 2, 6), r = k === 'pent-pyramid' ? 5 : 6; return { clue: `How many triangles are needed for the nets of $${n}$ ${OBJ[k].name}s?`, answer: String(r * n), worked: `$${r}$ in each net: $${r} \\times ${n} = ${r * n}$` }; },
        (rng) => { const k = rc(rng, ['prism', 'tri-prism', 'cylinder', 'pyramid', 'cone', 'tetrahedron']); return { clue: 'Name the object this net makes.', answer: cap(NET_NAME[k]), diagram: netOf(rng, k), worked: `${cap(NET_PARTS[k])}: ${an(NET_NAME[k])}` }; },
        (rng) => { const right = ri(rng, 0, 3), nets = [0, 1, 2, 3].map(i => (i === right ? rc(rng, CUBE_NETS) : NOT_NETS[ri(rng, 0, NOT_NETS.length - 1)])); return { clue: 'Which shape is a net of a cube?', answer: LET[right], diagram: { type: 'net', essential: true, kind: 'choice', dims: { nets }, show: {} }, worked: `Only ${LET[right]} folds with no faces overlapping` }; },
        (rng) => { const H = stack(rng, 5, 10); if (!H) return null; const n = sum(H.flat()); return { clue: 'How many cubes are in this model?', answer: String(n), diagram: cubes(H, true), worked: `Count each stack: ${H.flat().join(' + ')} = ${n}` }; },
        (rng) => { const k = rc(rng, ['prism', 'tri-prism', 'pyramid', 'tetrahedron', 'cube']); return { clue: 'How many faces does the object made from this net have?', answer: String(NET_FACES[k]), diagram: netOf(rng, k), worked: `One face for each shape: $${NET_FACES[k]}$` }; },
        (rng) => { const v = rc(rng, [['the top', 'Top view'], ['the front', 'Front view'], ['the right side', 'Side view']]); return { clue: `What is the view of an object seen from ${v[0]} called?`, answer: v[1], worked: `Seen from ${v[0]}: the ${v[1].toLowerCase()}` }; },
        (rng) => { const k = rc(rng, ['cylinder', 'cone', 'sphere']); const t = { cylinder: 'Circle', cone: 'Circle', sphere: 'Circle' }[k]; return { clue: `What shape is the top view of ${an(OBJ[k].name)} standing on its base?`, answer: t, worked: `From above you see a round outline: a circle` }; },
    ],
    Medium: [
        (rng) => { const l = ri(rng, 2, 6), w = ri(rng, 2, 4), h = ri(rng, 2, 5), v = rc(rng, [['top', l * w, `${l} \\times ${w}`], ['front', l * h, `${l} \\times ${h}`], ['right side', w * h, `${w} \\times ${h}`]]); return { clue: `A solid block of cubes is $${l}$ cubes long, $${w}$ deep and $${h}$ high. How many squares are in its ${v[0]} view?`, answer: String(v[1]), worked: `The ${v[0]} view is a rectangle of $${v[2]} = ${v[1]}$ squares` }; },
        (rng) => { const n = ri(rng, 3, 9); return { clue: `The top view of a model is a row of $${n}$ squares and every stack is $2$ cubes high. How many cubes are in the model?`, answer: String(2 * n), worked: `$${n}$ stacks of $2$: $${2 * n}$` }; },
        (rng) => { const a = ri(rng, 2, 4), b = ri(rng, 2, 4); return { clue: `The front view of a model of cubes is $${a}$ squares wide and $${b}$ high, and the model is one cube deep. How many cubes are in it, at most?`, answer: String(a * b), worked: `One cube deep, so at most $${a} \\times ${b} = ${a * b}$` }; },
        (rng) => { const n = ri(rng, 4, 10); return { clue: `A tower of $${n}$ cubes stands on a table. How many squares are in its front view?`, answer: String(n), worked: `One column of $${n}$: $${n}$` }; },
        (rng) => { const H = stack(rng, 5, 10); if (!H) return null; const f = frontRows(H); return { clue: 'How many squares are in the front view?', answer: String(sum(f.flat())), diagram: cubes(H, true), worked: `Each column shows its tallest stack: ${frontH(H).join(' + ')} = ${sum(f.flat())}` }; },
        (rng) => { const H = stack(rng, 5, 10); if (!H) return null; const t = H.flat().filter(Boolean).length; return { clue: 'How many squares are in the top view?', answer: String(t), diagram: cubes(H, true), worked: `One square for each place with a cube: $${t}$` }; },
        (rng) => { const k = rc(rng, ['sq-pyramid', 'cuboid', 'cylinder']); const t = { 'sq-pyramid': 'Triangle', cuboid: 'Rectangle', cylinder: 'Rectangle' }[k]; return { clue: `What shape is the front view of ${an(OBJ[k].name)}?`, answer: t, diagram: objs([k]), worked: `Seen straight on from the front: ${an(t.toLowerCase())}` }; },
        (rng) => { const k = rc(rng, ['prism', 'tri-prism', 'pyramid']); const e = { prism: 12, 'tri-prism': 9, pyramid: 8 }[k]; return { clue: 'How many edges will this net make when folded?', answer: String(e), diagram: netOf(rng, k), worked: `It makes ${an(NET_NAME[k])}: $${e}$ edges` }; },
        (rng) => { const H = stack(rng, 5, 10); if (!H) return null; const r = rightH(H); return { clue: 'How many squares are in the right side view?', answer: String(sum(r)), diagram: cubes(H, true), worked: `Each row from front to back shows its tallest stack: ${r.length > 1 ? `${r.join(' + ')} = ` : ''}${sum(r)}` }; },
        (rng) => { const k = rc(rng, ['sq-pyramid', 'hex-prism', 'tri-prism']); const t = { 'sq-pyramid': 'Square', 'hex-prism': 'Hexagon', 'tri-prism': 'Rectangle' }[k]; return { clue: `What shape is the top view of this object?`, answer: t, diagram: objs([k]), worked: `From directly above you see ${an(t.toLowerCase())}` }; },
    ],
    Hard: [
        (rng) => { const H = stack(rng, 6, 11); if (!H) return null; const which = rc(rng, ['Front view', 'Top view']), rows = which === 'Front view' ? frontRows(H) : topRows(H); return { clue: 'Which view of the model is drawn: the front view or the top view?', answer: which, diagram: { type: 'cubes', essential: true, heights: H, views: [{ s: '?', rows }] }, worked: `It matches the model seen ${which === 'Front view' ? 'from the front' : 'from above'}: ${which.toLowerCase()}` }; },
        (rng) => { const H = stack(rng, 6, 11); if (!H) return null; const f = sum(frontRows(H).flat()), t = H.flat().filter(Boolean).length; if (f === t) return null; return { clue: 'What is the difference between the number of squares in the front view and in the top view?', answer: String(Math.abs(f - t)), diagram: cubes(H, true), worked: `Front $${f}$, top $${t}$: the difference is $${Math.abs(f - t)}$` }; },
        (rng) => { const H = stack(rng, 6, 11); if (!H) return null; const n = sum(H.flat()), m = Math.max(...H.flat()) * H.length * H[0].length; if (m === n) return null; return { clue: 'How many more cubes would fill this model up to a full rectangular block as tall as its tallest stack?', answer: String(m - n), diagram: cubes(H, true), worked: `A full block holds $${m}$; $${m} - ${n} = ${m - n}$` }; },
        (rng) => { const k = rc(rng, ['pent-prism', 'hex-prism', 'pent-pyramid', 'hex-pyramid']); return { clue: `Describe the net of ${an(OBJ[k].name)}.`, answer: cap(OBJ[k].faces), worked: `It unfolds into ${OBJ[k].faces}` }; },
        (rng) => { const k = rc(rng, ['cone', 'cylinder']); const f = { cone: ['Triangle', 'Circle'], cylinder: ['Rectangle', 'Circle'] }[k]; return { clue: `Give the front view and the top view of ${an(OBJ[k].name)} standing on its base.`, answer: `${f[0]}, ${f[1].toLowerCase()}`, diagram: objs([k]), worked: `From the front ${an(f[0].toLowerCase())}; from above ${an(f[1].toLowerCase())}` }; },
        (rng) => { const cells = rc(rng, CUBE_NETS); return { clue: 'This net is folded into a cube. How many pairs of opposite faces does the cube have?', answer: '3', diagram: { type: 'net', essential: true, kind: 'cube', dims: { cells }, show: {} }, worked: 'Six faces in pairs: $6 \\div 2 = 3$' }; },
    ],
};
const nets = byRank({ 2: netsS2, 3: netsS3 });

const KINDS = { objects, nets, capacity, volume };

export const genShapes3D = primaryGenerator(KINDS);
