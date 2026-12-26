# Stage 3 (Years 5–6): notes for the question generators

Planned focus areas for Stage 3, in sidebar order. Each section's id matches
`FOCUS_AREAS['Stage 3']` in `core/focusAreas.js`; the sub-topic headings match
its `subtopics` labels. Outcome statements are in `core/outcomesPrimary.js`
(taken from two alignment documents: check them on the syllabus page first).

Every focus area is taught in two parts, A and B, which share the outcome
codes. Roughly, A suits Year 5 and B suits Year 6. Check which part each
sub-topic belongs to on the focus-area page before building it.

## Writing for Years 5–6

- Plain sentences, one or two steps. Pronumerals are not yet used: missing
  numbers are boxes (`□`) or words.
- Number range: whole numbers into the millions, decimals to thousandths,
  fractions with denominators 2, 3, 4, 5, 6, 8, 10 (and 12, 100 where the
  content asks), benchmark percentages.
- Stage 3 sits just below the existing Stage 4 generators. Many Stage 4 ops can
  supply a Stage 3 version at their Easy level once the numbers and words are
  cut back. Each section names the closest existing op under **Reuse**. Build a
  Stage 3 op on its own key with `stages: ['Stage 3']`; do not widen a Stage 4
  op's `stages`, as its Medium and Hard go beyond Stage 3.
- Difficulty changes the kind of question: Easy one step, Medium two steps or
  a reason, Hard a worded problem, an error to find or a missing value.

## s3-rn: Represents numbers

**Built:** Whole Numbers (`generators/topics/primary/wholeNumbers.js`): place value, order and compare, partition, and from `numberMore.js` rounding to any place and to decimal places, decimals to thousandths, factors, primes and squares, negative numbers, and percentages.

Outcomes: MA3-RN-01 (whole numbers and their properties), MA3-RN-02 (decimals), MA3-RN-03 (percentages).

### Numbers in the millions and billions
- Easy: read and write numbers in the millions; value of a digit.
- Medium: order large numbers; 1000 thousands is a million.
- Hard: regroup in non-standard forms (`3.2 million = 3 200 000`); numbers from clues.

### Round numbers to a given place
- Easy: round to the nearest thousand or ten thousand.
- Medium: round to the nearest million; round a real figure (a city's population).
- Hard: the range of numbers that round to a value.
- Reuse: `Rounding` `nearest`.

### Primes, composites, squares and factors
- Easy: list the factors of a number; is it prime or composite.
- Medium: square numbers; common factors.
- Hard: a number from clues (factors, square, between two values).
- Reuse: `Indices` `primes` and `divisibility` at Easy (Stage 4 adds prime factorisation and index form, which stay out).

### Negative numbers on a number line
- Easy: read a temperature below zero.
- Medium: order integers; count on and back across zero.
- Hard: change in temperature in context.
- Reuse: `Integers` `order-compare` at Easy; no operations with negatives (Stage 4).

### Decimals to thousandths: place value, compare and order
- Easy: value of a digit in a decimal to 3 places.
- Medium: order decimals with different numbers of places; 10 or 100 times a decimal.
- Hard: a decimal between two decimals; error spotting.
- Reuse: `Decimals` `place-value`.

### Benchmark percentages, fractions and decimals
- Easy: 50%, 25%, 10% and 1% as fractions and decimals.
- Medium: match equivalent forms; shade a hundred grid.
- Hard: order a mixed list.
- Reuse: `Percentages` `fdp-convert-order` at Easy (benchmarks only).

### Percentage of a quantity
- Easy: 50%, 25% or 10% of an amount.
- Medium: 20%, 75% using benchmarks.
- Hard: discounts in shopping contexts ("25% off $48").
- Reuse: `Percentages` `find-pct`, limited to benchmark percentages.

**Diagrams:** place-value chart to millions and thousandths, number line with negatives, hundred grid.

## s3-ar: Additive relations

**Built:** Addition and Subtraction (`generators/topics/primary/addSubtract.js`).

Outcome: MA3-AR-01.

### Add and subtract whole numbers
- Easy: written algorithm with 4- and 5-digit numbers.
- Medium: subtraction with trading across zeros; mental strategies named.
- Hard: two-step worded problems; error in a worked algorithm.

### Add and subtract decimals
- Easy: decimals with the same number of places.
- Medium: different numbers of places (line up the points).
- Hard: money problems with change.
- Reuse: `Decimals` `add-subtract` at Easy.

### Estimate and check, including money problems
- Easy: estimate by rounding.
- Medium: is the answer reasonable.
- Hard: budgeting with several items.

**Diagrams:** vertical algorithm layout (shared with Stage 2), bar models.

## s3-mr: Multiplicative relations

**Built:** Multiplication and Division (`generators/topics/primary/multiplyDivide.js`).

Outcomes: MA3-MR-01 (strategies), MA3-MR-02 (number sentences and order of operations).

### Multiply by 1- and 2-digit numbers
- Easy: 3-digit × 1-digit.
- Medium: 2-digit × 2-digit using the area model or algorithm.
- Hard: worded problems; choose the operation.

### Divide by 1-digit numbers, with remainders
- Easy: short division without remainders.
- Medium: remainders written as r, as a fraction and as a decimal.
- Hard: interpret the remainder in context.

### Multiply and divide decimals by 10, 100 and 1000
- Easy: × or ÷ by 10.
- Medium: by 100 and 1000; unit conversions that use it.
- Hard: missing factor (`3.4 × □ = 340`).

### Multiply decimals by whole numbers
- Easy: one decimal place × a 1-digit number.
- Medium: money × a quantity.
- Hard: estimate first, then calculate.
- Reuse: `Decimals` `multiply-divide` at Easy.

### Order of operations
- Easy: two operations without brackets.
- Medium: with brackets.
- Hard: place brackets to make a statement true.
- Reuse: `Integers` `bodmas` with positive whole numbers only.

### Complete number sentences
- Easy: missing factor or divisor.
- Medium: equivalent number sentences (`6 × 8 = 12 × □`).
- Hard: worded inverse problems.

**Diagrams:** area model, short-division layout.

## s3-rqf: Representing quantity fractions

**Built:** Primary Fractions (`generators/topics/primary/fractionsPrimary.js`): compare and order, number lines and equivalence, mixed numerals, adding and subtracting with related denominators, and fractions of measures and quantities. Answers are in simplest form.

Outcomes: MA3-RQF-01 (comparing and ordering), MA3-RQF-02 (fractions of quantities).

### Compare and order fractions
- Easy: same denominator, or same numerator.
- Medium: related denominators (halves, quarters, eighths).
- Hard: order three fractions on a number line; benchmark to one half.

### Mixed numerals and improper fractions
- Easy: picture to mixed numeral.
- Medium: convert both ways.
- Hard: place mixed numerals on a number line.
- Reuse: `Fractions` `simplify-convert` at Easy.

### Add and subtract fractions with related denominators
- Easy: same denominator.
- Medium: related denominators (`1/2 + 3/8`).
- Hard: worded problems ("Mia ate 1/4 of a pizza and Sam 3/8 …").
- Reuse: `Fractions` `add-subtract` at Easy, related denominators only.

### Fractions of measures and quantities
- Easy: 1/2, 1/4, 1/5 or 1/10 of a whole number.
- Medium: of a measure (1/4 of 2 m in cm).
- Hard: find the whole from a part.
- Reuse: `Fractions` `fraction-of`, unit fractions only.

**Diagrams:** fraction walls, number lines to 3, shaded collections.

## s3-gm: Geometric measure

**Built:** Length and Perimeter (`generators/topics/primary/lengthPerimeter.js`), with `position` (points on a first-quadrant `grid-map` in `points` mode) and `angles` (the `protractor` builder, and `angle-parts` for straight lines, right angles and points), written in `positionAngles.js`.

Outcomes: MA3-GM-01 (coordinate plane), MA3-GM-02 (length and perimeter), MA3-GM-03 (angles).

### Points on the coordinate plane
- Easy: read the coordinates of a point in the first quadrant.
- Medium: all four quadrants.
- Hard: the fourth corner of a rectangle; a point from a description.
- Reuse: the `number-plane` diagram builder.

### Length, distance and converting units
- Easy: convert mm, cm, m and km.
- Medium: compare lengths in mixed units.
- Hard: total distance from a map with a simple scale.
- Reuse: `Length` `unit-convert` at Easy.

### Perimeter
- Easy: perimeter of a rectangle.
- Medium: composite rectilinear shapes.
- Hard: a missing side from the perimeter.
- Reuse: `Length` `perimeter`.

### Measure and construct angles
- Easy: read an angle on a protractor diagram.
- Medium: classify by size (acute, obtuse, reflex).
- Hard: estimate, then measure.

### Angles on a straight line and at a point
- Easy: angles on a straight line add to 180°.
- Medium: angles at a point add to 360°.
- Hard: vertically opposite angles; two unknowns.
- Reuse: `Properties of Geometrical Figures` `angles` at Easy; it uses the right diagrams.

**Diagrams:** number plane, protractor overlay (new), angle figures (existing).

## s3-2ds: Two-dimensional spatial structure

**Built:** Shapes and Area (`generators/topics/primary/shapesArea.js`). Sub-topics without `ops` in `core/focusAreas.js` are still to come.

Outcomes: MA3-2DS-01 (classifying shapes), MA3-2DS-02 (area of rectangles), MA3-2DS-03 (area of parallelograms and triangles).

### Classify triangles and quadrilaterals
- Easy: name a triangle by sides or by angles.
- Medium: name a quadrilateral from its properties.
- Hard: always, sometimes or never statements.
- Reuse: `Properties of Geometrical Figures` `classify-shapes` and `quad-properties` at Easy.

### Area of rectangles
- Easy: length × width in cm².
- Medium: m² and hectares; a missing side.
- Hard: composite rectangles; cost of covering a floor.
- Reuse: `Area` `area-perimeter`, rectangles only.

### Area of parallelograms and triangles
- Easy: area of a parallelogram from base and height.
- Medium: area of a triangle as half a rectangle.
- Hard: shapes made of a rectangle and a triangle.
- Reuse: `Area` `area-perimeter` triangle and parallelogram cases.

**Diagrams:** the existing `rectangle`, `right-triangle`, `general-triangle`, `triangle-area` and `parallelogram` builders.

## s3-3ds: Three-dimensional spatial structure

**Built:** Primary 3D Shapes (`generators/topics/primary/shapes3d.js`): Euler's rule, nets, front, top and side views, length × width × height and missing dimensions, cm³, mL and L, and tanks.

Outcomes: MA3-3DS-01 (prisms and pyramids), MA3-3DS-02 (volume and capacity).

### Prisms, pyramids, nets and views
- Easy: faces, edges and vertices of a prism or pyramid.
- Medium: match an object to its net.
- Hard: top, front and side views.

### Volume of rectangular prisms
- Easy: count cubes in layers.
- Medium: length × width × height in cm³.
- Hard: a missing dimension; m³ in context.
- Reuse: `Volume` `prism` at Easy, rectangular prisms only.

### Volume and capacity: cubic centimetres and millilitres
- Easy: 1 cm³ holds 1 mL.
- Medium: convert L, mL and cm³.
- Hard: how much water a tank holds.
- Reuse: `Volume` `capacity` at Easy.

**Diagrams:** `solid`, nets (new), isometric cube models.

## s3-nsm: Non-spatial measure

**Built:** Primary Time and Mass (`generators/topics/primary/timeMass.js`): g, kg and t with decimals and loads, 12- and 24-hour time with errors to spot, durations past midnight and bus timetables (a `table`).

Outcomes: MA3-NSM-01 (mass), MA3-NSM-02 (time and duration).

### Mass in grams, kilograms and tonnes
- Easy: convert g and kg.
- Medium: tonnes; compare masses.
- Hard: total load against a limit (a lift, a trailer).

### 12- and 24-hour time
- Easy: convert between 12-hour (am/pm) and 24-hour time.
- Medium: times past midnight and noon.
- Hard: error spotting.
- Reuse: `Time` `convert`. The Time ops carry no Stage 4 outcome because NESA puts this content in Stage 3; MA3-NSM-02 is their natural code.

### Duration and timetables
- Easy: elapsed time within the hour.
- Medium: across hours; read a timetable.
- Hard: plan a trip from a timetable.
- Reuse: `Time` `duration`. Time zones (`zones`) are beyond Stage 3.

**Diagrams:** scales, timetable tables (`table`), clock faces (`clock`).

## s3-data: Data

**Built:** Primary Data (`generators/topics/primary/dataPrimary.js`): many-to-one picture graphs with half symbols, column graphs in 5s, 10s and 20s and side by side, dot plots, line graphs and timelines (a `number-line`), and misleading displays.

Outcomes: MA3-DATA-01 (graphs with many-to-one scales), MA3-DATA-02 (interpreting displays).

### Graphs with many-to-one scales
- Easy: read a column graph whose scale goes up in 5s or 10s.
- Medium: side-by-side column graphs.
- Hard: choose a scale for a data set.

### Line graphs and timelines
- Easy: read a value from a line graph.
- Medium: when did it increase most.
- Hard: place events on a timeline with a scale.
- Reuse: the `line-graph` diagram builder.

### Interpret and compare data displays
- Easy: what the graph shows.
- Medium: compare two displays.
- Hard: misleading graphs (a scale that does not start at zero).
- Reuse: `Data Classification and Visualisation` `graph-choice` and `dot-plot-read` at Easy.

## s3-chan: Chance

**Built:** Primary Chance (`generators/topics/primary/chancePrimary.js`): the probability scale, probability as a fraction, decimal and percentage, not happening, designing spinners and bags, and expected against observed results.

Outcome: MA3-CHAN-01.

### Outcomes and the probability scale from 0 to 1
- Easy: place an event on a 0–1 scale.
- Medium: list the outcomes of an experiment.
- Hard: design a spinner for a given probability.

### Probability as a fraction, decimal or percentage
- Easy: probability of an outcome on a die or spinner as a fraction.
- Medium: as a decimal and a percentage.
- Hard: the probability of an event not happening.
- Reuse: `Probability` `theoretical` and `complementary` at Easy.

### Expected and observed results
- Easy: how many heads to expect in 20 tosses.
- Medium: compare a tally with the expected result.
- Hard: why a small number of trials can differ.
- Reuse: `Probability` `experimental` at Easy.

**Diagrams:** spinners (`spinner`), probability scale, tally tables (`table`).
