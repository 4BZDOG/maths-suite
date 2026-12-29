# Stage 6: the diagrams past HSC papers use

What the papers print, how often, and which diagram type draws it, for whoever writes the Stage 6 question
generators. [stage-6-diagrams.md](stage-6-diagrams.md) goes the other way: from each focus area to its diagrams.

Read in December 2026: Standard 1 (2019 to 2022), Standard 2 (2020 to 2023, and part of 2024), Advanced (2020 to 2024),
Extension 1 (2020 to 2022, and part of 2024) and Extension 2 (2020, 2021, 2023, and part of 2022).

**What this can't tell you.** The papers were read as text. The kind of each drawing comes from its question,
labels and options; the exact points on a graph, the shape of a curve and the shading could not be seen.
The 2025 and 2026 papers were not found, and neither were Standard 1 after 2022, Extension 1 2023 and Extension 2 2024.

**Never copy an exam question or its numbers.** The samples in `tools/diagram-samples-hsc.mjs` have our own
numbers, and so must a generator.

## How often each kind turns up

334 drawings and tables, counted once each by what they mostly are.

| Kind | Std 1 | Std 2 | Adv | Ext 1 | Ext 2 | Draw it with |
|---|---|---|---|---|---|---|
| Graph of a function or a journey | 11 | 16 | 36 | 14 | 3 | `curves`, `distance-time` |
| Table to read or complete | 18 | 29 | 20 | | | `table` |
| Four pictures, A to D | 7 | 13 | 12 | 8 | 4 | `choices` |
| Flat figure | 13 | 9 | 6 | 3 | 3 | `geometry` |
| Network | 7 | 13 | | | | `weighted-network`, `activity-network` |
| Scatter plot | 4 | 5 | 6 | | | `scatter` |
| Solid, tank or box | 1 | 7 | 2 | | 5 | `solid-figure`, `round-solid`, `solid` |
| Statistical graph | 5 | 4 | 2 | | | `pareto`, `histogram`, `box-plots`, `stem-leaf`, `data-graph` |
| Plan or scale drawing | 5 | 4 | 1 | | | `floor-plan`, `geometry` |
| Bearings or a survey | 1 | 6 | 2 | | | `geometry`, `radial-survey` |
| Argand diagram | | | | | 8 | `complex-plane` |
| Tree, Venn diagram or spinner | | 2 | 3 | | | `tree`, `venn`, `spinner` |
| Forces or a projectile | | | | | 5 | `forces`, `curves` with `launch` |
| Normal curve or density | | 1 | 2 | | | `normal-curve`, `density` |
| Slope field | | | | 2 | | `slope-field` |
| Vector diagram | | | | | 2 | `vectors`, `axes-3d` |
| One of a kind | | 1 | 3 | | | |

In 77 of them the student draws: finishing a table or a graph, adding edges to a network, plotting points or
sketching a curve.

## What a drawing looks like in an exam

- It carries only what the question gives. The unknown is a letter, and the answer never shows.
- Most figures are close to scale, and say so when they aren't.
- Sketches in the calculus and Extension papers have named axes and an origin but no numbers, apart from the
  values the question is about. Graphs to be read have a grid and both axes titled, with units.
- Points on a figure have capital letters, and the question refers to them.
- Angles are whole degrees, or degrees and minutes, or radians in Advanced.
- One figure serves several parts, so it has room for what a later part adds.

## Recipes

Every measurement goes in once, as a number, and the drawing prints it from there. Put `essential: true` on a
diagram the question can't be answered without. Run `diagramProblems()` on it in the topic's tests.

### Triangles, bearings and land (`geometry`)

```js
import { triangleFrom, onBearing, angleAt, distance } from '../../core/figures.js';

const pts = triangleFrom({ b: 85, c: 120, A: 52 });              // any three facts that fix a triangle
{ type: 'geometry', essential: true, unit: 'm', pts, shapes: [['A', 'B', 'C']],
  segs: [{ of: 'AB', label: 'len' }, { of: 'AC', label: 'len' }, { of: 'BC', label: '?' }],
  angles: [{ at: 'A', from: 'B', to: 'C' }] }
const answer = distance(pts.B, pts.C);                            // from the points that are drawn
```

- `label: 'len'` prints the measured length, and an angle prints its own size (`'min'` for degrees and minutes).
  Anything else is printed as it is: `'x'`, `'θ'`, `'2x + 1'`, or `'?'` for the one to find.
- The ambiguous case: `triangleFrom({ a, b, A, obtuse: true })`.
- Bearings: `Q = onBearing(P, 12, 58)`, `north: ['P', 'Q']`, and an angle `{ at: 'P', from: 'N', to: 'Q', turn: -1 }`,
  which goes clockwise and so can pass 180°.
- Numbers drawn at random can make a sliver. Keep drawing until `isRoomy(diagram)` (`renderers/diagramGeometry.js`).
- `nts: true` prints "Not to scale" and lets a label disagree with the drawing. Without it the check fails.

### Arcs, sectors and shaded areas (`geometry`)

- `['O', 'A', 'B']` inside a shape is an arc about O from A round to B, anticlockwise; add `-1` to go back.
- `shade: [{ in: [shape, …], out: [shape, …] }]` hatches what is inside every shape of `in` and outside every shape of `out`.
- `shadedArea(diagram)` measures the hatched area from the drawing, so a test can check an exact answer against it.

### Solids

- Lettered corners, diagonals and angles in space: `solid-figure`, with `cuboid()`, `prism()`, `lyingPrism()` (on its
  side) or `pyramid()`. Add points with `between()`, such as a midpoint or the foot of the height. Hidden edges are found for you.
- `volumeOfFaces()`, `areaOfFace()`, `angleAt()` and `distance()` work out the answer from the same corners.
- Cylinders, cones, hemispheres and buckets joined end to end: `round-solid`. `volumeOfParts(parts, depth)` gives the volume of
  water up to a depth, and `depthOf(parts, volume)` goes back.
- One plain solid with its measurements: `solid`, as in Stages 4 and 5.

### Data

- `pareto` sorts the bars and works out the line. `read: 80` marks where the line reaches 80%. `line: false` or `hide: ['Traffic']`
  leaves parts for the student.
- `scatter` with `groups` compares two groups, and with `pts: []` prints the axes alone.
- `table` with `sheet: true` is a spreadsheet, with column letters and row numbers, so a question can ask for a formula. An empty
  string is a cell to fill, and `{ b: true, s: 'A' }` names one. Long headings wrap.
- Interest-factor, tax and annuity tables are `table`. Work out the factors in the generator; don't copy a printed table.

### Networks

- A question that gives a table: `networkTable(net)` writes it from the network, and `omit` and `blank` leave out edges and
  weights for the student to add. Without them, the same network is the answer.
- Capacities and a cut, minimum spanning trees, shortest paths and critical paths come from `core/networks.js`.

### Graphs and calculus (`curves`)

- Describe the function once (`core/functions.js`) and read every intercept, turning point and area from it.
- A sketch: `numbers: false, grid: false`. A graph to be read: both titles, with units, and a grid.
- Projectiles: `paths` with x and y in terms of t, and `launch: [{ speed: 'V', angle: 'θ' }]`. The arrow is the tangent at the
  start, so the angle drawn is the true one.

### Extension 2

- Curves in space: `axes-3d` with `paths`. `low` runs the axes back past O, and a sphere hides what is behind it.
- Argand diagrams: `complex-plane`. Forces on a slope or over a pulley: `forces`.

### Four pictures, A to D (`choices`)

```js
import { fourChoices } from '../../core/choices.js';

const { diagram, answer } = fourChoices(rng, right, [slip1, slip2, slip3]);   // answer is 'A', 'B', 'C' or 'D'
return { clue: 'Which graph shows $y = 4 - x^2$?', answer, answerDisplay: answer, diagram, worked };
```

- `right` and the slips are diagrams of any type. Make each slip from a mistake a student makes: the sign of the gradient, the
  wrong tail, a transformation the wrong way round. All four need the same window and the same kind of labels.
- Each picture is about 35 mm across, so keep words and small numbers out of it. Histograms and box plots share one axis.
- `diagramProblems()` reports two pictures that are the same, and lettering too small to read.

### Questions answered by drawing (`answerDiagram`)

A question the student answers on the page carries two diagrams made from the same data: `diagram` is what the sheet prints, and
`answerDiagram` is the finished drawing. The finished one goes on the answer key and the worked answers, and never on the sheet.

```js
const net = { at, edges };
return { clue: 'Complete the network from the table.', answer: 'As drawn', answerDisplay: 'As drawn', worked,
  diagram: { type: 'weighted-network', essential: true, net, omit: true }, answerDiagram: { type: 'weighted-network', essential: true, net } };
```

| The student | `diagram` (on the sheet) | `answerDiagram` |
|---|---|---|
| plots points and draws a line of best fit | `scatter` with `pts: []` | `pts`, `fit: true` |
| sketches a curve | `curves` with `curves: []` | `curves`, and `points` on the features asked for |
| draws a solution on a slope field | `slope-field` | the same with `solutions` |
| adds edges or weights to a network | `weighted-network` with `omit` or `blank` | the same `net` alone |
| finishes a Pareto chart | `pareto` with `line: false` or `hide` | the same `bars` alone |
| draws a histogram or a box plot | the chart with `blank: true` | the chart |
| fills in a table | `table` with `''` in a cell | the cells filled in |
| marks roots on an Argand diagram | `complex-plane` with fewer points | all of them |

- Both drawings must come out the same size, so give both the same window. `questionProblems(q)` checks that, checks both
  drawings, and that they differ. Every live question goes through it in `test/diagrams.test.mjs`.
- The sheet still prints an answer line. Ask for one value from the finished drawing as well where there is one, such as the
  gradient of the line, and otherwise answer "As drawn". Put the values a marker needs in `worked`.
- Samples of both kinds are in `tools/diagram-samples-choices.mjs`.

## Not drawn

Too rare to be worth a type of their own: petrol pump displays, a two-scale blood pressure chart, cards showing one face, a
house of cards, and a camera following a swing.

## Sources

Papers: [Clear Education's copies of the NESA papers](https://www.cleareducation.com.au/) and the
Matrix worked solutions for [Standard 2 2024](https://www.matrix.edu.au/2024-hsc-maths-standard-2-exam-solutions/),
Extension 1 2024 and Extension 2 2022. The NESA site doesn't allow its copies to be read automatically.
