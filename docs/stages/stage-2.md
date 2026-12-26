# Stage 2 (Years 3–4): notes for the question generators

Planned focus areas for Stage 2, in sidebar order. Each section's id matches
`FOCUS_AREAS['Stage 2']` in `core/focusAreas.js`; the sub-topic headings match
its `subtopics` labels. Outcome statements are in `core/outcomesPrimary.js`.

Every focus area is taught in two parts, A and B, which share the outcome
codes. Roughly, A suits Year 3 and B suits Year 4. Check which part each
sub-topic belongs to on the focus-area page before building it.

## Writing for Years 3–4

- Short sentences and everyday words. One instruction per question. No algebra
  letters: a missing number is a box (`□`, which `latexToText` writes as
  `[ ]` in fonts without it) or a blank line.
- Numbers stay inside the stage: whole numbers to tens of thousands, decimals
  to hundredths, multiplication facts to 10 × 10.
- Money as dollars and cents (`$4.35`), never cents with a decimal point.
- Contexts a nine-year-old knows: the canteen, sport, pets, the class garden.
- Diagrams carry much of Stage 2 (number lines, arrays, grids, clocks, scales,
  shapes). Most need new builders in `renderers/diagramPrims.js`; the list for
  each focus area is under **Diagrams**.
- Difficulty, as in Stages 4 and 5, changes the kind of question, not just the
  size of the numbers. A pattern that fits Stage 2: Easy reads or does one
  step, Medium does two steps or explains a choice, Hard works backwards,
  spots an error or solves a short worded problem.

## s2-rn: Representing numbers using place value

**Built:** Whole Numbers (`generators/topics/primary/wholeNumbers.js`): place value, order and compare, partition, rounding to 10, 100 and 1000 with estimates, and tenths and hundredths (`numberMore.js`, with the `decimal-grid` builder).

Outcomes: MA2-RN-01 (whole numbers), MA2-RN-02 (decimals).

### Read, write and order numbers to tens of thousands
- Easy: write a number in numerals from words or from an expander (`3 thousands, 4 hundreds, 0 tens, 7 ones`); say the value of an underlined digit.
- Medium: order four numbers with internal zeros (4 059, 4 509, 4 095 …); the number 10, 100 or 1000 more or less.
- Hard: largest and smallest numbers from given digit cards; a number from clues ("a 5-digit number with 7 in the thousands place …").

### Partition and regroup numbers using place value
- Easy: standard partition (`4 362 = 4 000 + 300 + 60 + 2`).
- Medium: non-standard partitions (`4 362 = 43 hundreds + 62 ones`), missing parts.
- Hard: "How many tens are in 4 362?" and regrouping problems (packets of 10 and boxes of 100).

### Round numbers to the nearest 10, 100 or 1000
- Easy: round to the nearest 10 or 100 with a number line diagram.
- Medium: round to the nearest 1000; numbers that round to a given value.
- Hard: the smallest and largest whole numbers that round to 3 500; estimating a total by rounding.
- Reuse: `Rounding` `nearest` (generators/topics/number/rounding.js) at Easy, with Stage 2 number sizes and wording.

### Tenths and hundredths as decimals
- Easy: shaded tenths or hundredths grid → decimal; decimal → fraction with denominator 10 or 100.
- Medium: place value of a digit in a decimal; money amounts as decimals of a dollar.
- Hard: renaming (`0.4 = 40 hundredths`); decimals on a number line between two whole numbers.

### Compare and order decimals to 2 places
- Easy: which is larger, with tenths only.
- Medium: order four decimals with mixed places (0.5, 0.45, 0.54, 0.05).
- Hard: error spotting ("Sam says 0.35 is bigger than 0.4 because 35 is bigger than 4").
- Reuse: `Decimals` `place-value` ordering logic, restricted to 2 places.

**Diagrams:** place-value chart, number line with labelled marks, 10 × 10 hundredths grid, expanders.

## s2-ar: Additive relations

**Built:** Addition and Subtraction (`generators/topics/primary/addSubtract.js`).

Outcomes: MA2-AR-01 (strategies), MA2-AR-02 (number sentences).

### Mental strategies for adding and subtracting
- Easy: jump strategy on an empty number line, bridging to the next ten.
- Medium: split strategy, compensation (`46 + 29 = 46 + 30 − 1`), name the strategy.
- Hard: choose the easier strategy and explain; near doubles.

### Written strategies with 2- and 3-digit numbers
- Easy: 3-digit addition without trading, set out vertically.
- Medium: with trading (regrouping) in one place; subtraction with trading.
- Hard: subtraction across zeros (`503 − 268`); find the error in a worked algorithm.
- Worked answers: column setting-out with carried digits; `core/worked.js` will need a vertical algorithm layout.

### Estimate and check answers
- Easy: round to the nearest 10 to estimate a sum.
- Medium: is an answer reasonable? Check subtraction with addition.
- Hard: which of four estimates is closest, and why.

### Addition and subtraction with money
- Easy: total of two prices.
- Medium: change from $10 or $20.
- Hard: two-step shopping problems with a budget.

### Missing numbers in number sentences
- Easy: `□ + 25 = 60`.
- Medium: `83 − □ = 47`; both sides (`35 + 18 = □ + 20`).
- Hard: worded inverse problems ("I took 37 marbles away and had 48 left").
- Outcome MA2-AR-02.

**Diagrams:** empty number line with jumps, part-part-whole bar model, vertical algorithm layout.

## s2-mr: Multiplicative relations

**Built:** Multiplication and Division (`generators/topics/primary/multiplyDivide.js`).

Outcomes: MA2-MR-01 (structure to 10 × 10), MA2-MR-02 (number sentences).

### Multiplication facts to 10 × 10
- Easy: facts for 2, 5 and 10; then 3, 4, 6, 8; then 7 and 9.
- Medium: related facts (double the 4s to get the 8s); turnaround (commutative) pairs.
- Hard: facts in a worded context; which fact does not belong.
- Keep one table per question family so a page does not repeat (`repeatKey.js`).

### Arrays, equal groups and multiples
- Easy: write the multiplication for an array or equal groups.
- Medium: multiples of a number in a range; skip counting patterns.
- Hard: two arrays for the same total; is 48 a multiple of 6 and how do you know.

### Division as sharing and grouping, with remainders
- Easy: share equally (`20 ÷ 4`), with a picture.
- Medium: division with a remainder (`23 ÷ 4 = 5 r 3`).
- Hard: interpret the remainder (how many cars for 26 people, 4 to a car).

### Multiply 2-digit numbers by 1-digit numbers
- Easy: split strategy (`23 × 4 = 20 × 4 + 3 × 4`).
- Medium: area model.
- Hard: worded problems; check with an estimate.

### Missing numbers in multiplication and division
- Easy: `□ × 6 = 42`.
- Medium: `56 ÷ □ = 8`; equivalent number sentences.
- Hard: inverse reasoning in words.
- Outcome MA2-MR-02.

**Diagrams:** arrays of dots, equal groups, area model rectangle, sharing pictures.

## s2-pf: Partitioned fractions

**Built:** Primary Fractions (`generators/topics/primary/fractionsPrimary.js`): parts of shapes, strips and collections, number lines, equivalence, fractions greater than one, and fractions of a collection. Answers keep the fraction as drawn (no simplifying yet).

Outcome: MA2-PF-01.

### Halves, quarters and eighths
- Easy: name the shaded fraction of a shape or strip.
- Medium: shade a fraction; fractions of a collection.
- Hard: halving to make quarters and eighths, explained.

### Thirds, sixths, fifths and tenths
- Easy: name the fraction from a fraction strip.
- Medium: which is larger, one third or one fifth, and why.
- Hard: related fractions (thirds → sixths).

### Fractions on a number line
- Easy: label a mark on a 0–1 line split into equal parts.
- Medium: place two fractions on the same line.
- Hard: a line that runs past 1; equal spacing errors.

### Equivalent fractions
- Easy: from fraction strips.
- Medium: fill the missing numerator (`1/2 = □/8`).
- Hard: decide whether two fractions are equal.

### Fractions greater than one
- Easy: count on in quarters past 1.
- Medium: write a mixed amount from a picture.
- Hard: compare a fraction greater than one with a whole number.

**Diagrams:** fraction strips and walls (start from the `fraction` builder), shaded shapes and collections, number lines from 0 to 2.
Reuse: Stage 4 `Fractions` `simplify-convert` gives the equivalence checks; the wording and size must change.

## s2-gm: Geometric measure

**Built:** Length and Perimeter (`generators/topics/primary/lengthPerimeter.js`), with `position` (grid references, compass directions and routes on a `grid-map`) and `angles` (compared with a right angle, and turns; the `angles` builder), written in `positionAngles.js`.

Outcomes: MA2-GM-01 (position), MA2-GM-02 (length), MA2-GM-03 (angles).

### Grid maps, directions and routes
- Easy: give the grid reference (B3) of an object on a map.
- Medium: follow directions (left, right, quarter turn) to a square.
- Hard: describe a route; compass directions (N, E, S, W).

### Length in metres, centimetres and millimetres
- Easy: read a length from a ruler diagram.
- Medium: convert between m and cm, cm and mm.
- Hard: order lengths in mixed units; choose the sensible unit.

### Perimeter
- Easy: add the side lengths of a shape on a grid.
- Medium: perimeter of a rectangle from two sides.
- Hard: a missing side from the perimeter.
- Reuse: `Length` `perimeter` at its easiest, whole numbers only.

### Angles compared with a right angle
- Easy: is the angle smaller than, equal to or larger than a right angle.
- Medium: name acute, right, obtuse and straight angles.
- Hard: angles in turns (quarter, half, three-quarter) and in clock hands.

**Diagrams:** grid map with labelled rows and columns, ruler, angle with a right-angle reference, compass rose.

## s2-2ds: Two-dimensional spatial structure

**Built:** Shapes and Area (`generators/topics/primary/shapesArea.js`), with `transform` (slides, flips and turns of shapes on a `grid-map`, and combining and splitting shapes, written in `positionAngles.js`).

Outcomes: MA2-2DS-01 (shapes), MA2-2DS-02 (combining and splitting), MA2-2DS-03 (area).

### Features of two-dimensional shapes
- Easy: count sides and vertices; name the shape.
- Medium: compare two shapes (sides, angles, parallel sides).
- Hard: odd one out with a reason.

### Symmetry
- Easy: is the dashed line a line of symmetry.
- Medium: how many lines of symmetry.
- Hard: complete a symmetrical picture on a grid.

### Combine, split and move shapes
- Easy: which two shapes make this shape.
- Medium: slide, flip or turn: which was used.
- Hard: split a shape into given pieces.

### Area in square centimetres and square metres
- Easy: count squares on a grid.
- Medium: area of a rectangle on a cm grid; half squares.
- Hard: two shapes with the same area but different perimeters; choose cm² or m².

**Diagrams:** labelled polygons, grids with shapes, lines of symmetry, before-and-after transformations.

## s2-3ds: Three-dimensional spatial structure

**Built:** Primary 3D Shapes (`generators/topics/primary/shapes3d.js`): faces, edges and vertices of prisms and pyramids, nets (`net`), measuring jugs in mL and L, cm³ and models in layers.

Outcomes: MA2-3DS-01 (objects and nets), MA2-3DS-02 (capacity and volume).

### Prisms, pyramids and their nets
- Easy: count faces, edges and vertices of a named object.
- Medium: which net folds into this prism or pyramid.
- Hard: the shape of a base from the object's name; objects from a description.

### Capacity in litres and millilitres
- Easy: read the level on a measuring jug.
- Medium: convert between L and mL; add capacities.
- Hard: how many cups fill a bottle.

### Volume in cubic centimetres
- Easy: count the cubes in a model.
- Medium: models built in layers.
- Hard: different models with the same volume.

**Diagrams:** solids (the `solid` builder may serve), nets, measuring jugs, cube models (isometric).

## s2-nsm: Non-spatial measure

**Built:** Primary Time and Mass (`generators/topics/primary/timeMass.js`): kitchen scales in g and kg (new `scale-dial` builder), time to five minutes and to the minute, minutes later and durations, units of time and calendars.

Outcomes: MA2-NSM-01 (mass), MA2-NSM-02 (time).

### Mass in kilograms and grams
- Easy: read a scale.
- Medium: convert kg and g; compare masses.
- Hard: total mass of several items against a limit.

### Analog and digital time
- Easy: read an analog clock to 5 minutes.
- Medium: to the minute; match analog and digital times; quarter past and quarter to.
- Hard: the time a number of minutes later.

### Units of time and calendars
- Easy: seconds, minutes, hours, days: which unit fits.
- Medium: read a calendar (dates, days of the week).
- Hard: duration across the hour on a calendar or timetable.
- Reuse: the `Time` topic (`duration`) has elapsed-time logic; Stage 2 needs simpler numbers and analog clocks.

**Diagrams:** analog clock face (the `clock` builder exists; check it reads to the minute), weighing scales, calendar month.

## s2-data: Data

**Built:** Primary Data (`generators/topics/primary/dataPrimary.js`): tallies and tables, picture graphs with a key of 1 or 2, column graphs with scales of 1, 2 and 5, dot plots, and reading what a table supports.

Outcomes: MA2-DATA-01 (collecting and graphing), MA2-DATA-02 (interpreting).

### Collect and record data
- Easy: complete a tally from a list.
- Medium: tally to frequency table.
- Hard: choose a good survey question.
- Reuse: `Data Classification and Visualisation` `tally` and `frequency-total` at Easy.

### Column graphs and dot plots with a given scale
- Easy: read a value from a column graph with a scale of 1.
- Medium: scales of 2, 5 or 10.
- Hard: what is wrong with this graph.

### Read and interpret tables and graphs
- Easy: most and least popular.
- Medium: how many more; totals.
- Hard: a statement that the data does or does not support.
- Reuse: `dot-plot-read`.

**Diagrams:** column graph (new, or adapted from `histogram`), dot plot (`dot-plot`), tally table (`table`).

## s2-chan: Chance

**Built:** Primary Chance (`generators/topics/primary/chancePrimary.js`): the five chance words, listing outcomes (two coins at Hard), and tallies of experiments against the expected result.

Outcome: MA2-CHAN-01.

### Language of chance
- Easy: certain, likely, unlikely, impossible for an everyday event.
- Medium: order events from least to most likely.
- Hard: a spinner that matches a description.

### List the outcomes of an experiment
- Easy: outcomes of a coin, a die, a spinner.
- Medium: is each outcome equally likely.
- Hard: outcomes of two coins.

### Record and compare results of chance experiments
- Easy: read results from a tally.
- Medium: compare results with what was expected.
- Hard: why two classes got different results.

**Diagrams:** spinners (`spinner`), dice, tally tables (`table`).
