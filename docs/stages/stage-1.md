# Stage 1 (Years 1–2): notes for the question generators

Planned focus areas for Stage 1, in sidebar order. Each section's id matches
`FOCUS_AREAS['Stage 1']` in `core/focusAreas.js`; the sub-topic headings match
its `subtopics` labels. Outcome statements are in `core/outcomesPrimary.js`
(checked on the NESA syllabus outcomes page).

Every focus area is taught in two parts, A and B, which share the outcome
codes. Roughly, A suits Year 1 and B suits Year 2. Check which part each
sub-topic belongs to on the focus-area page before building it.

## Writing for Years 1–2

- Many Year 1 students are still learning to read. Keep each question to one
  short sentence of familiar words, and let a picture carry the maths wherever
  it can. A teacher may read the questions aloud, so the wording should make
  sense spoken.
- Numbers: counting to 120 and beyond, place value to 1000, number bonds to 20,
  equal groups with small numbers. No written multiplication facts beyond
  skip counting, and no fractions except halves, quarters and eighths of a
  length or a shape.
- Measurement is mostly with **informal units** (hand spans, paper clips,
  blocks) and comparing (longer, heavier, holds more). Formal units appear only
  for length (metres and centimetres) and time (half and quarter hours).
- Answers are often a number to write, a word to circle or a picture to
  colour. Multiple choice with pictures suits Stage 1 well; the `mcq()` layout
  already puts options in a 2 × 2 grid when they are short.
- Worksheets for this age need larger type and fewer questions per page. Plan a
  stage default (for example `questionDensity: 'standard'` and a larger font
  scale) before the first Stage 1 sheet prints.
- Difficulty still changes the kind of question: Easy reads or counts, Medium
  does one step with a number, Hard explains, compares or works backwards.

## s1-rwn: Representing whole numbers

Outcomes: MA1-RWN-01 (place value to three digits), MA1-RWN-02 (representations to 1000).

**Built:** Whole Numbers (`generators/topics/primary/wholeNumbers.js`): place value, order and compare, partition. The sub-topics not tagged with `ops` in `core/focusAreas.js` are still to come.

### Count forwards and backwards from any number
- Easy: the next three numbers in a counting sequence by ones.
- Medium: count back across a decade (63, 62, 61, …); count by tens on and off the decade.
- Hard: the missing numbers in a sequence with gaps; a counting mistake to find.

### Numbers before and after; odd and even
- Easy: the number before and after a two-digit number.
- Medium: is a number odd or even (shown as pairs in two rows).
- Hard: odd or even from the ones digit; the even numbers between two numbers.

### Tens and ones, and hundreds
- Easy: how many tens and ones in a picture of bundles and single sticks.
- Medium: write the number for 3 hundreds, 4 tens and 6 ones; ten ones make one ten.
- Hard: the value of a digit (the 5 in 352); a number with a zero (how many tens in 405).

### Order numbers on a number line
- Easy: place a number on a 0–20 or 0–100 line.
- Medium: order three numbers; more than, less than.
- Hard: the number halfway between two tens; the largest number from three digit cards.

### Partition numbers to 1000
- Easy: 47 = 40 + 7.
- Medium: partition in another way (47 = 30 + 17).
- Hard: how many ways to make a number with tens and ones.

### Estimate to the nearest ten
- Easy: is 38 nearer to 30 or 40 (number line).
- Medium: estimate a collection to the nearest ten, then count in tens.
- Hard: numbers that are nearest to 50.

**Diagrams:** bundles of ten and single sticks (or tens blocks), number lines 0–20 and 0–100, hundreds chart, digit cards.

## s1-csq: Combining and separating quantities

**Built:** Addition and Subtraction (`generators/topics/primary/addSubtract.js`).

Outcome: MA1-CSQ-01.

### Number bonds to 10 and 20
- Easy: complete a ten frame (7 and □ make 10).
- Medium: bonds to 20 (13 + □ = 20).
- Hard: use a bond to 10 to add (8 + 5 = 8 + 2 + 3).

### Count on and back to add and subtract
- Easy: count on from the larger number (9 + 3).
- Medium: jumps on a number line to 100.
- Hard: choose counting on or counting back and say why.

### Related addition and subtraction facts
- Easy: write the fact family for 3, 5, 8.
- Medium: use an addition fact to subtract (6 + 7 = 13, so 13 − 7 = □).
- Hard: which fact does not belong to the family.

### Partition numbers to solve problems
- Easy: part-part-whole with a picture.
- Medium: add two-digit numbers by splitting into tens and ones (34 + 25).
- Hard: short word problems ("12 children are on the bus and 7 get off").

### Missing numbers in addition and subtraction
- Easy: □ + 4 = 9.
- Medium: 15 − □ = 8.
- Hard: both sides balance (6 + 5 = □ + 7).
- Reuse: the missing-number layout planned for Stage 2's additive relations.

**Diagrams:** ten frames and double ten frames, part-part-whole diagram, number line with jumps.

## s1-fg: Forming groups

**Built:** Multiplication and Division (`generators/topics/primary/multiplyDivide.js`).

Outcome: MA1-FG-01.

### Skip count by 2s, 5s and 10s
- Easy: continue a skip-counting pattern.
- Medium: count a picture of groups (pairs of socks, hands of five).
- Hard: the missing numbers in a skip-counting pattern that does not start at zero.

### Equal groups and arrays
- Easy: how many groups and how many in each group.
- Medium: describe an array in rows and columns.
- Hard: which picture shows equal groups.

### Repeated addition
- Easy: 5 + 5 + 5 from three groups of 5.
- Medium: write the total of equal groups as repeated addition.
- Hard: the number of groups from a total ("20 legs, 4 legs on each chair").

### Sharing and grouping
- Easy: share 12 apples between 3 children.
- Medium: how many groups of 4 in 12.
- Hard: is there anything left over (share 13 between 2).

**Diagrams:** groups of objects in circles, arrays of dots, sharing pictures.

## s1-gm: Geometric measure

**Built:** Length and Perimeter (`generators/topics/primary/lengthPerimeter.js`), with halves, quarters and eighths of a length as `fraction-length` (written in `fractionsPrimary.js`), and `position` (left, right, above, below and between on a `grid-map`, moves and turns, written in `positionAngles.js`).

Outcomes: MA1-GM-01 (position), MA1-GM-02 (length), MA1-GM-03 (halves, quarters and eighths of a length).

### Describe positions and give directions
- Easy: above, below, beside, between in a picture.
- Medium: left and right from a person's point of view.
- Hard: follow directions on a simple grid or map.

### Length with informal units
- Easy: how many paper clips long is the pencil (picture).
- Medium: compare two lengths measured in the same unit.
- Hard: why two children got different answers (different units, gaps).

### Length in metres and centimetres
- Easy: read a length from a centimetre ruler that starts at zero.
- Medium: longer or shorter than a metre.
- Hard: a ruler that does not start at zero.
- Reuse: Stage 2 length questions at their easiest, with smaller numbers.

### Halves, quarters and eighths of a length
- Easy: is the strip folded into halves (equal parts or not).
- Medium: name one quarter of a strip.
- Hard: halve a half to make quarters, then eighths.

**Diagrams:** picture scenes with objects to place, informal-unit measuring (clips along an object), centimetre ruler, folded paper strips.

## s1-2ds: Two-dimensional spatial structure

**Built:** Shapes and Area (`generators/topics/primary/shapesArea.js`). Sub-topics without `ops` in `core/focusAreas.js` are still to come.

Outcomes: MA1-2DS-01 (shapes), MA1-2DS-02 (area).

### Name and describe two-dimensional shapes
- Easy: name a circle, triangle, square, rectangle, hexagon.
- Medium: shapes in different sizes and turned on the page.
- Hard: odd one out with a reason.

### Sides, vertices and quadrilaterals
- Easy: count sides and corners (vertices).
- Medium: which shapes are quadrilaterals.
- Hard: a shape from clues ("4 sides, not all the same length").

### Area with informal units in rows and columns
- Easy: count the squares that cover a shape.
- Medium: rows and columns of squares (3 rows of 4).
- Hard: which shape covers more, with the same unit.

**Diagrams:** polygons in several orientations, shapes covered by a grid of squares.

## s1-3ds: Three-dimensional spatial structure

**Built:** Primary 3D Shapes (`generators/topics/primary/shapes3d.js`): naming objects (new `objects` builder), rolling and stacking, containers compared and ordered (new `jugs` builder), blocks counted in models (`cubes`).

Outcomes: MA1-3DS-01 (objects), MA1-3DS-02 (capacity and volume).

### Name and describe three-dimensional objects
- Easy: name a cube, sphere, cylinder, cone, prism, pyramid from a picture.
- Medium: match an object to an everyday item (a can is a cylinder).
- Hard: which objects roll, stack or slide.

### Capacity with informal units
- Easy: which container holds more (pictures with levels).
- Medium: how many cups fill the jug.
- Hard: order three containers by capacity.

### Volume by counting blocks
- Easy: count the blocks in a small model.
- Medium: two models: which uses more blocks.
- Hard: blocks hidden at the back of a model.

**Diagrams:** solids (`solid`), containers with fill levels, block models.

## s1-nsm: Non-spatial measure

**Built:** Primary Time and Mass (`generators/topics/primary/timeMass.js`): balances and cubes, o'clock to quarter to on a clock face, days, months and a calendar month (new `calendar` builder).

Outcomes: MA1-NSM-01 (mass), MA1-NSM-02 (time).

### Compare and measure mass with informal units
- Easy: which side of the balance is heavier.
- Medium: how many cubes balance the toy.
- Hard: order three objects by mass from two balance pictures.

### Half-hour and quarter-hour time
- Easy: o'clock and half past on an analog clock.
- Medium: quarter past and quarter to.
- Hard: draw the hands, or the time half an hour later.
- Diagrams: the `clock` builder.

### Order durations; days, weeks and months
- Easy: which takes longer (brushing teeth or a school day).
- Medium: days of the week and months of the year in order.
- Hard: read a calendar (what day is the 14th).

**Diagrams:** balance scales, analog clocks (`clock`), calendar month.

## s1-data: Data

**Built:** Primary Data (`generators/topics/primary/dataPrimary.js`): sorting and tallies, and picture graphs where one picture is one item (new `picture-graph` builder).

Outcomes: MA1-DATA-01 (gathering and displaying), MA1-DATA-02 (interpreting).

### Gather and sort data
- Easy: sort pictures into groups and count each group.
- Medium: tally marks for a small set.
- Hard: choose a question to ask the class.
- Reuse: `Data Classification and Visualisation` `tally` at its easiest.

### Lists, tables and picture graphs
- Easy: read how many from a picture graph (one picture is one item).
- Medium: complete a table from a picture graph.
- Hard: which display matches a list.

### Describe and interpret data displays
- Easy: the most and the fewest.
- Medium: how many more.
- Hard: is a statement about the graph true.

**Diagrams:** picture graphs (new builder), simple tables (`table`).

## s1-chan: Chance

**Built:** Primary Chance (`generators/topics/primary/chancePrimary.js`): will happen, might happen and will not happen, for events, bags of counters (new `bag` builder), spinners, dice and coins.

Outcome: MA1-CHAN-01.

### Chance in everyday events
- Easy: does this happen every day.
- Medium: is it likely to rain, from a picture of the sky.
- Hard: an event that might happen today.

### Will happen, might happen, will not happen
- Easy: sort events into will happen, might happen, will not happen.
- Medium: the same for a spinner or a bag of counters (pictures).
- Hard: change a bag of counters so that red will happen.

### Possible and impossible outcomes
- Easy: can you roll a 7 on a normal die.
- Medium: list what could happen when you toss a coin.
- Hard: a game that is fair or not fair.

**Diagrams:** spinners (`spinner`), bags of counters, dice.
