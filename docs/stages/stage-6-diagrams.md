# Stage 6: the diagrams each focus area needs

Checked against the 2024 syllabus pages on curriculum.nsw.edu.au in December 2026 (sources at the end).
Types in `code` are in `BUILDERS` (`renderers/diagramPrims.js`) and ready to use. `test/stage6-diagrams.test.mjs`
fails when a focus area is missing here or a type in `code` doesn't exist.
What past HSC papers print, with a recipe for each kind: [stage-6-hsc-diagrams.md](stage-6-hsc-diagrams.md).

## Writing a question with one of these

1. Describe a function, network or distribution **once**, as data, and give the same object to the
   diagram and to the working. `core/functions.js` has values, gradients, zeroes, turning points,
   asymptotes and areas; `core/networks.js` has shortest paths, spanning trees, flows, cuts and critical paths; `core/distributions.js` has probabilities, means and variances;
   `core/figures.js` turns the measurements of a triangle or a solid into its corners.
2. Mark a point by naming its curve (`{ on: 0, x: 2 }`, `{ on: 0, find: 'stationary' }`), never by typing its height.
3. `diagramProblems(diagram)` (`renderers/diagramCheck.js`) says what in a diagram contradicts itself. The test
   suite runs it on every question the generators write.
4. Look at it: `node tools/diagram-sheet.mjs out.pdf [words]` prints the samples as the PDF export draws
   them, and `node tools/diagram-gallery.mjs` shows them as the preview does. Samples are in
   `tools/diagram-samples-senior.mjs`; add one for each new thing a question draws.

The options of each type are listed above its builder.

## New for Stage 6

| Type | What it draws |
|---|---|
| `curves` | Graphs of functions: any window or a sketch with no scale, asymptotes, marked points, tangents, normals, chords, shaded areas, strips, circles and parametric curves |
| `slope-field` | The slope field of a separable equation, with solution curves |
| `weighted-network` | Networks with lengths, capacities, flows, arrows, a cut, a path or a tree |
| `activity-network` | Projects with activities on edges, dummies and EST and LST boxes |
| `gantt` | A Gantt chart with float; `plain` hides which activities are critical |
| `normal-curve` | The bell curve with a z-score or value axis and shaded areas |
| `density` | Any density function, or its cumulative function, with a shaded probability |
| `prob-bars` | A discrete or binomial distribution as columns |
| `unit-circle` | An angle of any size on the unit circle, with its related angle and exact point |
| `vectors` | Vectors in the plane: sums, multiples, components, angles and projections |
| `axes-3d` | Points, vectors, lines and spheres on three axes |
| `complex-plane` | Complex numbers, polar form, roots, loci and shaded regions |
| `tower-3d` | A tower sighted from two points on level ground |
| `revolution` | A region and the solid it makes when it turns about an axis |
| `forces` | Forces on a particle: level ground, inclined planes, a pulley, falling with resistance |
| `radial-survey` | A block of land measured from a point inside it |
| `offset-survey` | A block of land measured by offsets from a straight line |
| `floor-plan` | Rooms or a site to scale, with a scale bar, doors, windows and symbols (stairs, sink, toilet, bath, shower, stove) |
| `globe` | A globe with parallels and meridians |
| `geometry` | Any flat figure drawn to scale from its measurements: triangles, polygons, circles, arcs, shaded regions, bearings and dimension lines |
| `solid-figure` | A prism, pyramid or box with lettered corners, lines and angles inside it, and hidden edges dashed |
| `round-solid` | Cylinders, cones, hemispheres and parts of cones joined end to end, with water in them if asked |
| `pareto` | A Pareto chart with its cumulative percentage line, or parts of it left to draw |
| `choices` | Four drawings of any type, lettered A to D, for a multiple-choice question whose answers are pictures |

## By course
### Year 11 Standard

| Focus area | Diagrams | Notes |
|---|---|---|
| `s6-std11-formulas` Formulas and equations | `table` | Formulas and BAC tables; a picture adds nothing. |
| `s6-std11-linear` Linear relationships | `curves`, `line-graph`, `scatter` | Contexts need titled axes in one quadrant: `curves`. |
| `s6-std11-earning` Earning money | `table` | Tax tables, pay slips. |
| `s6-std11-managing` Managing money | `table`, `data-graph`, `sector-graph` | Bills and budgets. |
| `s6-std11-measure` Applications of measurement | `geometry`, `solid`, `round-solid`, `compound`, `net`, `offset-survey`, `curves` | Arcs and shaded parts: `geometry`. Solids joined together: `round-solid`. Land blocks for the trapezoidal rule: `offset-survey`; under a curve: `curves` with `strips`. |
| `s6-std11-time` Time and location | `globe`, `clock`, `number-line`, `table` | Latitude and longitude on a globe; time zones on a number line. |
| `s6-std11-networks` Networks, paths and trees | `weighted-network`, `table` | Shortest path and minimum spanning tree can be drawn over the network for a worked answer. |
| `s6-std11-data` Data analysis | `histogram`, `pareto`, `dot-plot`, `stem-leaf`, `stem-leaf-b2b`, `box-plot`, `box-plots`, `table` | `histogram` also draws a frequency polygon and a cumulative frequency graph with its polygon. |

### Year 12 Standard 1

| Focus area | Diagrams | Notes |
|---|---|---|
| `s6-std1-algebra` Algebraic relationships | `curves`, `table` | Break-even and exponential graphs from a table. |
| `s6-std1-invest` Investment | `curves`, `table` | Simple against compound interest. `table` with `sheet` is a spreadsheet. |
| `s6-std1-depreciation` Depreciation and loans | `curves`, `table` | Straight line against declining balance. |
| `s6-std1-triangles` Right-angled triangles | `right-triangle`, `right-triangle-trig`, `scene`, `bearing`, `geometry` | Two triangles that share a side: `geometry`. |
| `s6-std1-ratios` Ratios and rates | `floor-plan`, `divided-bar`, `grid-map`, `table` | Scale plans with a scale bar. |
| `s6-std1-bivariate` Bivariate data analysis | `scatter`, `table` | Blank axes to plot on: `scatter` with no points. |
| `s6-std1-probability` Relative frequency and probability | `tree`, `table`, `spinner`, `venn` |  |

### Year 12 Standard 2

| Focus area | Diagrams | Notes |
|---|---|---|
| `s6-std2-algebra` Algebraic relationships | `curves`, `table` | Every relationship in the focus area, in context. |
| `s6-std2-invest` Investment and loans | `curves`, `data-graph`, `table` | Share prices are a line graph (`data-graph`). |
| `s6-std2-annuities` Annuities | `table`, `curves` | Interest-factor tables are supplied. |
| `s6-std2-trig` Trigonometry | `geometry`, `general-triangle`, `right-triangle-trig`, `bearing`, `radial-survey` | Two legs with bearings: `geometry`. A radial survey measures from a point inside the block (NESA glossary). |
| `s6-std2-ratios` Ratios and rates | `floor-plan`, `divided-bar`, `table` | Site plans and roof areas for rainfall. |
| `s6-std2-flow` Network flow | `weighted-network`, `table` | Capacities, flows and a cut. |
| `s6-std2-critical` Critical path analysis | `activity-network`, `gantt`, `table` | Activities on edges, dashed dummy activities, EST and LST boxes, float. The Gantt chart is in the NESA glossary. |
| `s6-std2-bivariate` Bivariate data analysis | `scatter`, `table` | Two groups on one plot: `groups`. |
| `s6-std2-probability` Relative frequency and probability | `tree`, `table`, `venn` | `tree` takes three stages. |
| `s6-std2-normal` The normal distribution | `normal-curve` | Shaded areas and the 68, 95 and 99.7 marks. |

### Year 11 Advanced

| Focus area | Diagrams | Notes |
|---|---|---|
| `s6-adv11-functions` Working with functions | `curves`, `number-line` | Function graphs, piecewise and absolute value, circles and semicircles. |
| `s6-adv11-trig` Trigonometry and measure of angles | `unit-circle`, `sector`, `geometry`, `solid-figure`, `general-triangle`, `right-triangle-trig`, `bearing`, `curves` | `sector` takes radians. Segments and shaded areas: `geometry`. Angles inside a box or a pyramid: `solid-figure`. |
| `s6-adv11-identities` Trigonometric identities and equations | `unit-circle`, `curves` | Solutions of an equation on a graph. |
| `s6-adv11-differentiation` Introduction to differentiation | `curves` | Secants, tangents, normals and a function with its derivative. |
| `s6-adv11-exponentials` Exponential and logarithmic functions | `curves` |  |
| `s6-adv11-transformations` Graph transformations | `curves` |  |
| `s6-adv11-probability` Probability and data | `venn`, `tree`, `table`, `histogram`, `box-plot` | `venn` shades the set asked about. |

### Year 12 Advanced

| Focus area | Diagrams | Notes |
|---|---|---|
| `s6-adv12-transformations` Further graph transformations and modelling | `curves` | Trigonometric models; log scales are the exception below. |
| `s6-adv12-series` Sequences and series | `curves`, `table` | Terms as separate points. |
| `s6-adv12-differential` Differential calculus | `curves` | Mostly algebra; a tangent where one helps. |
| `s6-adv12-integral` Integral calculus | `curves` | Areas under, between and beside curves, and strips. |
| `s6-adv12-applications` Applications of calculus | `curves`, `geometry`, `solid`, `round-solid` | Sketches, optimisation shapes, motion graphs. |
| `s6-adv12-random` Random variables | `prob-bars`, `density`, `normal-curve`, `table` | Discrete distributions, density and cumulative functions. |
| `s6-adv12-financial` Financial mathematics | `table`, `curves` |  |

### Year 11 Extension 1

| Focus area | Diagrams | Notes |
|---|---|---|
| `s6-ext11-functions` Further work with functions | `curves` | Reciprocal, |f(x)|, f(|x|), sums, inverses and parametric curves; inequalities on a graph. |
| `s6-ext11-polynomials` Polynomials | `curves` | Single, double and triple zeroes; a sketch with no scale. |
| `s6-ext11-trig` Further trigonometry | `tower-3d`, `solid-figure`, `curves` | A tower sighted from two points on the ground; angles inside a solid. |
| `s6-ext11-counting` Permutations and combinations | none | Seats in a row or round a table could use `objects`; words are enough. |
| `s6-ext11-binomial` The binomial theorem | `table` | Pascal's triangle is not drawn yet. |

### Year 12 Extension 1

| Focus area | Diagrams | Notes |
|---|---|---|
| `s6-ext12-induction` Proof by mathematical induction | none | Proofs. |
| `s6-ext12-vectors` Introduction to vectors | `vectors`, `axes-3d`, `curves` | Projections, relative velocity and projectile paths (`launch` draws the speed and angle). |
| `s6-ext12-inverse-trig` Inverse trigonometric functions | `curves` |  |
| `s6-ext12-calculus` Further calculus skills | `curves` | Mostly algebra. |
| `s6-ext12-applications` Further applications of calculus | `curves`, `slope-field`, `revolution`, `round-solid` | Related rates use a cone or a tank with water in it (`round-solid`). |
| `s6-ext12-binomial` The binomial distribution and sampling distribution of the mean | `prob-bars`, `normal-curve` | Binomial columns; a normal curve for the sample mean. |

### Year 12 Extension 2

| Focus area | Diagrams | Notes |
|---|---|---|
| `s6-ext2-proof` The nature of proof | none | Proofs. |
| `s6-ext2-vectors` Further work with vectors | `vectors`, `axes-3d`, `solid-figure`, `figure` | Lines and curves in space, a sphere, geometric proofs, midpoints in a solid. |
| `s6-ext2-complex` Introduction to complex numbers | `complex-plane` | Points, polar form, roots, rays, circles, perpendicular bisectors and shaded regions. |
| `s6-ext2-integration` Further integration | none | Algebra. |
| `s6-ext2-mechanics` Applications of calculus to mechanics | `forces`, `curves` | Inclined planes, one pulley, resistance; motion graphs. |

### Year 11 Numeracy

| Focus area | Diagrams | Notes |
|---|---|---|
| `s6-num11-m1` Module 1 | `table`, `clock`, `ruler`, `data-graph`, `floor-plan` |  |
| `s6-num11-m2` Module 2 | `fraction`, `scale-dial`, `jugs`, `spinner` |  |

### Year 12 Numeracy

| Focus area | Diagrams | Notes |
|---|---|---|
| `s6-num12-m3` Module 3 | `floor-plan`, `grid-map`, `table`, `scale-dial` |  |
| `s6-num12-m4` Module 4 | `data-graph`, `dot-plot`, `box-plot`, `divided-bar`, `table` |  |

### Life Skills

| Focus area | Diagrams | Notes |
|---|---|---|
| `s6-ls-number` Number | `number-line`, `base-ten`, `array`, `fraction`, `decimal-grid` |  |
| `s6-ls-money` Financial mathematics | `table` | Notes and coins are not drawn: photographs of currency have rules of their own. |
| `s6-ls-measurement` Measurement | `clock`, `calendar`, `ruler`, `scale-dial`, `jugs`, `rectangle`, `solid`, `shapes` |  |
| `s6-ls-maps` Plans, maps and networks | `grid-map`, `floor-plan`, `weighted-network`, `angles` |  |
| `s6-ls-data` Data, statistics and probability | `picture-graph`, `data-graph`, `table`, `spinner` |  |
| `s6-ls-project` Mathematics project | none | Planning sheets. |

## Not drawn yet

- **Log scales** (`s6-adv12-transformations`): a number line marked in powers of 10. `number-line` can carry it with written labels.
- **Pascal's triangle** (`s6-ext11-binomial`).
- **Notes and coins** (`s6-ls-money`).
- **Three-set Venn diagrams**: `venn` draws two sets.
- **Statistical graphs drawn badly on purpose** (`s6-std11-data`, misleading graphs): `data-graph` can start its axis above zero (`from`), which covers the usual case.

## Sources

Focus-area pages read in full: Standard Year 11 (formulas), Standard 1 (algebra), Standard 2 (algebra,
trigonometry, network flow, critical path, normal distribution), Advanced Year 11 (functions), Advanced
Year 12 (transformations, integral calculus, applications, random variables), Extension 1 (functions,
vectors, inverse trigonometry, applications of calculus, binomial) and Extension 2 (vectors, complex
numbers, mechanics), and the Standard glossary. The other rows come from the sub-topics in
[stage-6.md](stage-6.md). How often each picture turns up in an exam is counted in
[stage-6-hsc-diagrams.md](stage-6-hsc-diagrams.md). The critical path page doesn't say whether activities go on edges or vertices; the glossary's
dashed dummy activity is an edge, so edges are used here.
