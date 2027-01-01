# Stage 6 (Years 11–12): courses and notes for the question generators

Stage 6 is not one syllabus. Each year has its own courses, listed in
`core/senior.js`; a teacher picks a year, then a course, and the sidebar lists
that course's focus areas. Each section's id below matches a row in
`core/focusAreasSenior.js`, the sub-topic headings match its `subtopics`
labels, and the outcome statements are in `core/outcomesSenior.js`.

## Courses

| Year 11 | Year 12 | Units | HSC exam | Syllabus |
|---|---|---|---|---|
| Standard (11236) | Standard 1 (15231) | 2 | Optional, needed for an ATAR | Mathematics Standard 11–12 (2024) |
| Standard (11236) | Standard 2 (15236) | 2 | Yes | Mathematics Standard 11–12 (2024) |
| Advanced (11255) | Advanced (15255) | 2 | Yes | Mathematics Advanced 11–12 (2024) |
| Extension 1 (11250) | Extension 1 (15250) | +1 | Yes | Mathematics Extension 1 11–12 (2024) |
| not offered | Extension 2 (15260) | +1 | Yes | Mathematics Extension 2 11–12 (2024) |
| Numeracy (30130) | Numeracy (30140) | 2 | No | Numeracy Stage 6 CEC (2021) |
| Life Skills (17680) | Life Skills (17680) | 2 | No | Mathematics Life Skills 11–12 (2024) |

The 2024 syllabuses started for Year 11 in Term 1 2026 and for Year 12 in
Term 4 2026; the first HSC examinations on them are in 2027. The 2017
syllabuses had their last HSC in 2026, so the app carries only the new ones.

## Sources and how far to trust them

- Courses, focus areas, areas of study, course numbers and the outcome
  statements for Standard, Advanced, Extension 1, Extension 2 and Life Skills:
  curriculum.nsw.edu.au.
- Numeracy modules and content areas: the course description page there, which
  gives no outcomes. The N6 outcome statements come from a NSW public school's
  2026 assessment booklet and a copy of NESA's Module 1 teaching guide. Which
  outcome sits with which content area is our own judgement.
- Which Life Skills outcome sits with which sub-topic is our own judgement.
- Sub-topics are short summaries, not syllabus wording. Some glossary terms did
  not load on the content pages, so read the focus-area page before building.

## Building a Stage 6 topic

Follow "Building a planned focus area" in [README.md](README.md). What is different here:

- **One topic per focus area**, keyed "Std 11 Formulas" (the course, then a short name; the pill on
  each question drops the course). Append it to `STAGE_TOPICS` by setting `topic` on its row in
  `core/focusAreasSenior.js`: `core/outcomes.js` reads the list, the areas of study and the
  courses from there, so a topic shows only in the courses its row names. Ticks belonging to another
  course or stage are kept but never drawn or printed (`activeTopicsOf()`, `core/selection.js`).
- **A topic is a table of kinds**: `{ [sub-op]: { Easy: [fn], Medium: [fn], Hard: [fn] } }`, joined by
  `seniorTopic()` (`generators/shared/senior.js`), which also has the money, clock, table and
  rounding helpers. Write six or seven kinds per level. A kind returns `null` when its numbers
  don't suit, and is tried again.
- **Answers are final**: every question carries `final`, so `finishQuestion()` leaves its rounding and
  unit alone. A kind works its answer out from the numbers it prints, says how to round in its own
  clue, and avoids values on a rounding edge (`onEdge()`).
- **Working is checked**: every "=" in a worked line has to be true and every "≈" close
  (`test/_worked.mjs`). Hard keeps to three lines or so, one
  `\n` between them in the kind (they print as sentences on the key). Round only in the last step.
- **Measurements** use `generators/shared/measures.js`: `near()` asks for rounding only when the exact value
  needs it, `measured()` prints the answer to those places and `is()` writes "=" or "≈" to match.
- **Networks** come from the layouts in `std11Networks.js`, solved by `core/networks.js`. A question is asked
  only when its shortest path or its minimum spanning tree is the only one.
- **Times** are kept as minutes after midnight, or after the start of Monday. Cities have the same offset all
  year unless the question is about daylight saving, and the offsets are printed in the question.
- **Formulas with a fraction** go on their own line, so the PDF stacks them. `displayFormula()` does it.
- **Advice**: an op with a `note` (`generators/subOps.js`) prints it in the page's top margin. BAC and
  medicine questions use it to say that they are maths exercises, not advice.
- **Checks**: `test/_senior.mjs` holds what every Stage 6 question must keep to, and one short file per subject
  runs it (`test/topics/standard.test.mjs`, `test/topics/advanced.test.mjs`). With `algebra: true` it also
  works each answer out again from the clue (`test/_tex.mjs`): roots are put back in, derivatives and integrals are
  compared as numbers, and every "=" in a line of algebra is tested. The output sweep has a mode per course
  (`npm run check:regression`).
- **Algebra and calculus** are written with `generators/shared/calcTex.js`: polynomials, factors, surds, exact
  trigonometric values and multiples of π as TeX, with no stray 1, 0 or double sign.
- **Questions that two courses share** are written once. Each course still has its own topic, because its
  outcome codes differ, and picks its kinds from the shared tables: `merged()` joins tables level by level
  and `only()` keeps the named kinds (`generators/shared/senior.js`).

### Year 12 levels and long questions

- `senior/year12.js` holds the Year 12 tables as the sheets use them. It moves one-step and recall kinds from Hard to Medium by name and
  adds the long questions, so a kind's own file need not change. `index.js` and the kind-count test read the tables from there.
- A long question is built with `long()` (`generators/shared/long.js`): parts (a) to (e) on one situation, each with its marks, its answer, its
  working and one line of marking guide for each mark. They are in `std12Long.js`, `adv12Long.js`, `ext12Long.js` and `ext2Long.js`.
- They take `LONG_SHARE` of a sub-topic's Hard questions, and `generateMathsQuestions()` puts one among the first two of a Year 12 Hard sheet.
- A Hard kind for Year 12 should need at least three steps. A multiple-choice question that tests recall belongs in Medium.

### Year 11 Standard: what is built

All eight focus areas. Alcohol (BAC) and medicine questions are in Formulas; to leave them out, take the
`bac` and `medication` ops out of `SUB_OPS['Std 11 Formulas']` and `core/focusAreasSenior.js`.

| Focus area | Topic | File in `generators/topics/senior/` |
|---|---|---|
| Formulas and equations | Std 11 Formulas | `std11Formulas.js`, `std11Driving.js` |
| Data analysis | Std 11 Data | `std11Data.js`, `std11Summary.js` |
| Earning money | Std 11 Earning | `std11Earning.js` |
| Linear relationships | Std 11 Linear | `std11Linear.js` |
| Managing money | Std 11 Managing | `std11Managing.js`, `std11Household.js` |
| Applications of measurement | Std 11 Measurement | `std11Units.js`, `std11Shapes.js`, `std11Solids.js` |
| Networks, paths and trees | Std 11 Networks | `std11Networks.js` |
| Time and location | Std 11 Time | `std11Time.js` |

### Year 12 Standard 1 and Standard 2: what is built

Every focus area of both courses: "Std 1 …" and "Std 2 …" topics.

Below them the sidebar lists "Year 11 Standard review", because the HSC examination assumes the Year 11 course. The
`reviews` field in `core/senior.js` names the earlier course, and `getReviewTopics()` gives its topics. They start
unticked, **All** leaves them alone, and each course keeps its own ticks for them (`core/courseTicks.js`).

| Focus area | Topics | Files in `generators/topics/senior/` |
|---|---|---|
| Algebraic relationships | Std 1 Algebra, Std 2 Algebra | `std12Algebra.js`; `std12Curves.js` (Standard 2) |
| Ratios and rates | Std 1 Ratios, Std 2 Ratios | `std12Ratios.js`, `std12Rates.js` |
| Network flow | Std 2 Flow | `std12Flow.js` |
| Critical path analysis | Std 2 Critical Path | `std12Critical.js` |
| Investment, depreciation and loans | Std 1 Investment, Std 1 Loans, Std 2 Investment | `std12Invest.js`, `std12Loans.js`, `shared/finance.js` |
| Annuities | Std 2 Annuities | `std12Annuities.js` |
| Right-angled triangles, trigonometry | Std 1 Triangles, Std 2 Trigonometry | `std12Triangles.js`; `std12Trig.js` (Standard 2), `shared/trig.js` |
| Relative frequency and probability | Std 1 Probability, Std 2 Probability | `std12Chance.js` (shared: frequency) |
| The normal distribution | Std 2 Normal Distribution | `std12Normal.js` |
| Bivariate data analysis | Std 1 Bivariate, Std 2 Bivariate | `std12Bivariate.js` |

A flow question that asks for the minimum cut needs a network with only one, and a project needs one critical path.
Loan and annuity tables round every amount to the cent before the next line uses it. Interest-factor tables are worked
out to 4 decimal places, and the question gives the table, so an answer always comes from the printed factor.
A triangle is drawn from its own measurements, and a two-step answer is kept only when rounding part-way gives the same
result as not rounding. Normal distribution percentages come from the 68–95–99.7 rule, never from tables. The ambiguous case is not in the syllabus, so the question says when an angle is obtuse.

### Year 11 Advanced: what is built

All seven focus areas, as "Adv 11 …" topics. Files are in `generators/topics/senior/`.

| Focus area | Topic | File |
|---|---|---|
| Working with functions | Adv 11 Functions | `adv11Algebra.js`, `adv11Curves.js` |
| Trigonometry and measure of angles | Adv 11 Trigonometry | `adv11Trig.js`, `std12Trig.js` (shared rules) |
| Trigonometric identities and equations | Adv 11 Identities | `adv11Trig.js` |
| Introduction to differentiation | Adv 11 Differentiation | `adv11Calculus.js` |
| Exponential and logarithmic functions | Adv 11 Logarithms | `adv11Logs.js` |
| Graph transformations | Adv 11 Transformations | `adv11Transform.js` |
| Probability and data | Adv 11 Probability | `adv11Chance.js`, and kinds from the Standard files |

First principles stops at quadratics and stationary points at cubics, as the syllabus does. Transformations of
trigonometric graphs wait for Year 12. Complements are written with a bar. A few glossary terms did not load on the
syllabus pages, so the wording of definitions is ours.

### Year 12 Advanced: what is built

All seven focus areas, as "Adv 12 …" topics. Year 11 Advanced topics are listed as review.

| Focus area | Topic | File |
|---|---|---|
| Further graph transformations and modelling | Adv 12 Waves and Scales | `adv12Waves.js` |
| Sequences and series | Adv 12 Series | `adv12Series.js` |
| Differential calculus | Adv 12 Differentiation | `adv12Derivatives.js` |
| Integral calculus | Adv 12 Integration | `adv12Integrals.js` |
| Applications of calculus | Adv 12 Calculus Applications | `adv12Applications.js` |
| Random variables | Adv 12 Random Variables | `adv12Random.js`, and kinds from `std12Normal.js` |
| Financial mathematics | Adv 12 Finance | `adv12Finance.js`, and kinds from the Standard 2 files |

Annuities and loans are worked as geometric series. Normal probabilities that are not from the 68–95–99.7 rule come
with the part of the table they need. Logarithmic scales are asked in words: no diagram draws one.

### Year 11 Extension 1: what is built

All five focus areas, as "Ext 11 …" topics.

| Focus area | Topic | File |
|---|---|---|
| Further work with functions | Ext 11 Functions | `ext11Functions.js` |
| Polynomials | Ext 11 Polynomials | `ext11Polynomials.js` |
| Further trigonometry | Ext 11 Trigonometry | `ext11Trig.js` |
| Permutations and combinations | Ext 11 Counting | `ext11Counting.js` |
| The binomial theorem | Ext 11 Binomial Theorem | `ext11Counting.js` |

Counts and coefficients are worked out by the code that writes the question, never typed in. The sketch of a polynomial
has no numbers on its vertical axis, since its height is scaled to fit. Pascal's triangle is given as rows of numbers.

### Year 12 Extension 1: what is built

All six focus areas, as "Ext 12 …" topics. The Year 11 topics are listed under them as review.

| Focus area | Topic key | Generators |
| --- | --- | --- |
| Proof by mathematical induction | Ext 12 Proof by Induction | `ext12Proof.js` |
| Introduction to vectors | Ext 12 Vectors | `ext12Vectors.js` |
| Inverse trigonometric functions | Ext 12 Inverse Trigonometry | `ext12Inverse.js` |
| Further calculus skills | Ext 12 Calculus Skills | `ext12Calculus.js` |
| Further applications of calculus | Ext 12 Applications of Calculus | `ext12Applications.js` |
| The binomial distribution and sampling distribution of the mean | Ext 12 Binomial Distribution | `ext12Random.js` |

- Differential equations are judged in the tests by differentiating the answer: `test/_tex.mjs`.
- Binomial probabilities are worked from the formula, never from a normal approximation, which the 2024
  syllabus leaves out. Central limit theorem questions give the normal values they need.

### Year 12 Extension 2: what is built

All five focus areas, as "Ext 2 …" topics. The course has no Year 11 part, so it lists no review topics.

| Focus area | Topic key | Generators |
| --- | --- | --- |
| The nature of proof | Ext 2 Proof | `ext2Proof.js` |
| Further work with vectors | Ext 2 Vectors | `ext2Vectors.js` |
| Introduction to complex numbers | Ext 2 Complex Numbers | `ext2Complex.js` |
| Further integration | Ext 2 Integration | `ext2Integration.js` |
| Applications of calculus to mechanics | Ext 2 Mechanics | `ext2Mechanics.js` |

- Complex numbers use polar form, r(cos θ + i sin θ), and not exponential form, which the 2024 syllabus leaves out.
- The t-formulas are used for equations and proofs, not as a substitution for an integral.
- `test/_tex.mjs` works out complex arithmetic and puts complex roots back into their equation.
- Every mechanics question that needs a value for g states it.

## Diagrams

Which diagram each focus area needs, and how to use them: [stage-6-diagrams.md](stage-6-diagrams.md).

## Writing for Years 11–12

- HSC style: parts that build on each other, marks-worthy reasoning, exact
  values where the course expects them.
- Standard, Numeracy and Life Skills questions sit in real settings; keep
  supplied tables (tax, interest factors) on the sheet.
- Many Stage 5 ops can supply the Easy level of a Year 11 sub-topic. Build
  Stage 6 ops on their own keys rather than widening a Stage 5 op.

## s6-std11-formulas: Formulas and equations

Course: Year 11 Standard. Area: Algebra. Outcomes: MST-11-01.

### Substitute into formulas
- Evaluate a subject given the other values; unit changes at Medium.

### Speed, distance, time and stopping distance
- Find any of the three; stopping distance = reaction + braking distance.

### Blood alcohol content (BAC) estimates
- Given BAC formulas for males and females; hours to reach zero BAC; limitations. Keep the tone factual.

### Medication dosage formulas
- Fried's, Young's and Clark's formulas; state clearly these are maths exercises.

### Change the subject of a formula
- Linear and quadratics of the form y = ax² + c, then use the new formula.

### Write and solve equations from words
- Form the equation, solve it, interpret the answer.

## s6-std11-linear: Linear relationships

Course: Year 11 Standard. Area: Algebra. Outcomes: MST-11-02.

### Gradient and y-intercept from a graph or equation
- Read m and c; write y = mx + c from a graph.

### Graph straight lines
- Complete a table, plot, check a point.

### Linear models in context
- Interpret gradient as a rate and intercept as a fixed cost; limitations of the model.

### Direct variation, y = kx
- Find k from one pair, then predict; recognise a line through the origin.

## s6-std11-earning: Earning money

Course: Year 11 Standard. Area: Financial mathematics. Outcomes: MST-11-03.

### Salaries, wages and penalty rates
- Convert between weekly, fortnightly, monthly and yearly pay (52 weeks); overtime and weekend rates.

### Commission, piecework and royalties
- Sliding-scale commission; compare two pay arrangements.

### Leave loading
- Loading as a percentage of normal pay over the leave period.

### Taxable income and tax tables
- Allowable deductions, a given tax table, Medicare levy; table values supplied in the question.
- The rates and their year live in `core/taxRates.js`; Stage 5 already reads them from there.

### Tax instalments, refunds and amounts owing
- Compare tax withheld with tax payable.

## s6-std11-managing: Managing money

Course: Year 11 Standard. Area: Financial mathematics. Outcomes: MST-11-04.

### Discounts, mark-ups, GST and VAT
- Forward and reverse percentage; overseas purchases.

### Payment options and buying on terms
- Deposit plus instalments; compare total cost with cash price and buy-now-pay-later.

### The cost of buying and running a vehicle
- Registration, insurance, fuel, maintenance and finance from a supplied table.

### Household bills
- Electricity, water and gas bills: read the bill, then calculate.

### Budgets and savings
- Complete a budget table; emergency fund targets.

## s6-std11-measure: Applications of measurement

Course: Year 11 Standard. Area: Measurement. Outcomes: MST-11-05.

### Units, prefixes and scientific notation
- Metric conversions including area and volume units; prefixes from nano to tera.

### Perimeter and area of composite shapes
- Including irregular land blocks cut into triangles and trapeziums; right-angled trigonometry where needed.

### Surface area of solids
- Prisms, cylinders, spheres and composites.

### Volume and capacity
- Prisms, cylinders, spheres, cones, pyramids and composites.

### The trapezoidal rule
- One to four applications for area, volume or capacity from a diagram of offsets.

## s6-std11-time: Time and location

Course: Year 11 Standard. Area: Measurement. Outcomes: MST-11-06.

### Time units, 24-hour time and elapsed time
- Timetables and durations across midnight.

### Latitude and longitude
- Locate places; time difference from longitude (15° per hour).

### Time zones and UTC
- Convert between zones, including daylight saving, with offsets supplied.

## s6-std11-networks: Networks, paths and trees

Course: Year 11 Standard. Area: Networks. Outcomes: MST-11-07.

### Network terms and diagrams
- Vertices, edges, degree; draw from a table or map.

### Shortest paths
- Networks with up to 10 vertices; when the shortest path is not the best.

### Minimum spanning trees
- Find the tree and its weight; minimal connector problems.

## s6-std11-data: Data analysis

Course: Year 11 Standard. Area: Statistics. Outcomes: MST-11-08.

### Sampling, surveys and data types
- Sampling methods, survey faults, categorical or numerical.

### Displays of grouped and ungrouped data
- Frequency tables, histograms and polygons; describe skew; spot misleading graphs.

### Mean, median, mode, range and standard deviation
- From lists, tables and graphs; population standard deviation.

### Quartiles, box plots and outliers
- Five-number summary, parallel box plots, 1.5 × IQR fences.

## s6-std1-algebra: Algebraic relationships

Course: Year 12 Standard 1. Area: Algebra. Outcomes: MST-12-S1-01.

### Simultaneous linear equations by graphing
- Read the point of intersection and say what it means.

### Break-even analysis
- Cost and income lines; profit either side of break-even.

### Graphs of practical situations
- Linear and exponential graphs from tables; predict and state limitations.

## s6-std1-invest: Investment

Course: Year 12 Standard 1. Area: Financial mathematics. Outcomes: MST-12-S1-02.

### Simple interest
- I = Prn: find interest, principal, rate or time.

### Compound interest
- FV = PV(1 + r)ⁿ: future value, present value or rate.

### Compare investments
- Simple against compound from numbers or a graph.

## s6-std1-depreciation: Depreciation and loans

Course: Year 12 Standard 1. Area: Financial mathematics. Outcomes: MST-12-S1-03.

### Straight-line depreciation
- S = V₀ − Dn.

### Declining-balance depreciation
- S = V₀(1 − r)ⁿ; compare with straight line.

### Reducing-balance loans
- Month-by-month table for up to three periods; effect of extra repayments.

### Credit cards
- Read a statement; daily compound interest; minimum payments.

## s6-std1-triangles: Right-angled triangles

Course: Year 12 Standard 1. Area: Measurement. Outcomes: MST-12-S1-04.

### Pythagoras' theorem
- Find a side; use in context.

### Find sides and angles with trigonometry
- Degrees and degrees and minutes.

### Elevation, depression and bearings
- True and compass bearings with a diagram.

## s6-std1-ratios: Ratios and rates

Course: Year 12 Standard 1. Area: Measurement. Outcomes: MST-12-S1-05.

### Ratios and dividing a quantity
- Simplify, find a ratio, share in a given ratio.

### Scale drawings, maps and plans
- Actual lengths from a scale; estimate materials and cost.

### Rates and best buys
- Unit rates, convert rates, better buy.

### Speed and fuel consumption
- Distance, speed, time; litres per 100 km.

## s6-std1-bivariate: Bivariate data analysis

Course: Year 12 Standard 1. Area: Statistics. Outcomes: MST-12-S1-06.

### Bivariate data and variables
- Independent and dependent; causal or not.

### Scatter plots and association
- Form, strength and direction.

### Lines of best fit and predictions
- By eye; interpolation against extrapolation.

## s6-std1-probability: Relative frequency and probability

Course: Year 12 Standard 1. Area: Statistics. Outcomes: MST-12-S1-07.

### Sample spaces and simple events
- Probability as fraction, decimal and percentage; complement.

### Two-stage events
- List outcomes, with and without replacement.

### Relative and expected frequency
- Estimate from trials; np.

## s6-std2-algebra: Algebraic relationships

Course: Year 12 Standard 2. Area: Algebra. Outcomes: MST-12-S2-01.

### Simultaneous linear equations
- Graphically and algebraically; build the pair from words; break-even.

### Exponential relationships
- y = k·aˣ and y = k·a⁻ˣ for growth and decay.

### Quadratic relationships
- Vertex and axis from intercepts on a graph; practical maxima.

### Reciprocal relationships and inverse variation
- y = k/x: find k, predict, limitations.

## s6-std2-invest: Investment and loans

Course: Year 12 Standard 2. Area: Financial mathematics. Outcomes: MST-12-S2-02.

### Simple and compound interest
- Including compounding periods; solve for rate or present value.

### Shares and dividends
- Cost of a parcel, return and dividend yield, price graphs.

### Depreciation
- Straight line and declining balance, compared.

### Reducing-balance loans
- Tables for up to four periods; total paid and interest.

### Credit cards
- Statements, fees, interest over a number of days.

## s6-std2-annuities: Annuities

Course: Year 12 Standard 2. Area: Financial mathematics. Outcomes: MST-12-S2-03.

### Model an annuity in a table
- Up to four periods.

### Future and present value from interest-factor tables
- Table supplied with the question; find the contribution needed.

### Compare annuity decisions
- Change the payment, rate or term and compare totals.

## s6-std2-trig: Trigonometry

Course: Year 12 Standard 2. Area: Measurement. Outcomes: MST-12-S2-04.

### Right-angled triangles
- Sides and angles.

### Sine rule
- Sides and angles; the ambiguous case only where the syllabus asks.

### Cosine rule
- Sides and angles.

### Area of a triangle, ½ab sin C
- In land and design contexts.

### Bearings and compass surveys
- True and compass bearings; radial surveys.

## s6-std2-ratios: Ratios and rates

Course: Year 12 Standard 2. Area: Measurement. Outcomes: MST-12-S2-05.

### Ratios and dividing a quantity
- Including three-part ratios.

### Scale drawings, site plans and rainfall
- Area from a plan; rainfall volume V = Ah.

### Rates and best buys
- Convert compound units; compare.

### Speed, fuel and energy consumption
- Watts and kilowatts; kWh costs.

## s6-std2-flow: Network flow

Course: Year 12 Standard 2. Area: Networks. Outcomes: MST-12-S2-06.

### Flow networks and terms
- Source, sink, capacity, inflow and outflow.

### Maximum flow and minimum cut
- Small networks; identify the cut.

### Capacity changes and demand
- Effect of raising or lowering one arc.

## s6-std2-critical: Critical path analysis

Course: Year 12 Standard 2. Area: Networks. Outcomes: MST-12-S2-07.

### Precedence tables and project networks
- Up to 10 activities; draw or complete the network.

### Earliest and latest starting times
- Forward and backward scanning.

### Float, critical path and completion time
- Effect of changing an activity duration.

## s6-std2-bivariate: Bivariate data analysis

Course: Year 12 Standard 2. Area: Statistics. Outcomes: MST-12-S2-08.

### Scatter plots and association
- Form, strength, direction; causality.

### Pearson's correlation coefficient
- Interpret r; calculator values supplied or small sets.

### Least-squares regression line
- Gradient and intercept in context; predict; limitations.

## s6-std2-probability: Relative frequency and probability

Course: Year 12 Standard 2. Area: Statistics. Outcomes: MST-12-S2-09.

### Multistage events and tree diagrams
- Multiply along branches.

### Two-way tables and Venn diagrams
- Complete and read probabilities.

### Relative and expected frequency
- np; compare with theory.

## s6-std2-normal: The normal distribution

Course: Year 12 Standard 2. Area: Statistics. Outcomes: MST-12-S2-10.

### Features of normally distributed data
- Bell curve; mean, median and mode.

### z-scores
- Calculate and compare across data sets.

### The 68–95–99.7 rule
- Probabilities and shaded areas; make a judgement.

## s6-adv11-functions: Working with functions

Course: Year 11 Advanced. Area: Functions. Outcomes: MAV-11-01, MAV-11-02.

### Index laws and surds
- Negative and fractional indices; rationalise binomial denominators.

### Quadratic equations and the discriminant
- Factorise, complete the square, formula; number and nature of roots.

### Functions, notation, domain and range
- Vertical line test, function values, zeros and intercepts.

### Linear functions and inequalities
- Gradient–intercept, general and point–gradient forms; parallel and perpendicular.

### Quadratic, cubic and reciprocal functions
- Sketch, vertex, asymptotes, points of intersection.

### Circles and semicircles
- Centre at the origin: equation from graph and back.

### Even, odd, composite, piecewise and absolute value
- Test symmetry, form composites, graph |ax + b| and solve |ax + b| = k.

### Modelling and variation
- Direct and inverse variation; linear and quadratic models.

## s6-adv11-trig: Trigonometry and measure of angles

Course: Year 11 Advanced. Area: Trigonometric functions. Outcomes: MAV-11-04.

### Exact values and right-angled triangles
- 30°, 45°, 60°; two-dimensional problems.

### Angles of any magnitude
- Related angles and quadrants.

### Sine rule, cosine rule and area
- Including the ambiguous case.

### Radians, arc length and sector area
- Convert; l = rθ, A = ½r²θ.

### Graphs of sin, cos and tan
- Period, amplitude, key points.

## s6-adv11-identities: Trigonometric identities and equations

Course: Year 11 Advanced. Area: Trigonometric functions. Outcomes: MAV-11-05.

### Reciprocal, quotient and Pythagorean identities
- Simplify and find exact values.

### Prove identities
- One side to the other; error to find.

### Solve trigonometric equations
- On a restricted domain, degrees and radians.

## s6-adv11-differentiation: Introduction to differentiation

Course: Year 11 Advanced. Area: Calculus. Outcomes: MAV-11-06.

### Rates of change and first principles
- Secant gradients, limits, first principles for quadratics.

### Power, product, quotient and chain rules
- Mixed differentiation.

### Tangents and normals
- Equation at a point; find the point with a given gradient.

### Stationary points and graphs of the derivative
- Sign of f'(x); sketch f' from f.

### Velocity and other rates
- Displacement to velocity; interpret f′(c).

## s6-adv11-exponentials: Exponential and logarithmic functions

Course: Year 11 Advanced. Area: Exponential and logarithmic functions. Outcomes: MAV-11-07, MAV-11-08.

### Logarithm laws and change of base
- Simplify, expand, evaluate.

### Exponential and logarithmic equations
- Solve exactly and to given places; prove results.

### Graphs of exponential functions and e
- Asymptotes, intercepts, gradient of eˣ.

### Graphs of logarithmic functions
- Reflection in y = x; domain and range.

## s6-adv11-transformations: Graph transformations

Course: Year 11 Advanced. Area: Functions. Outcomes: MAV-11-03.

### Reflections and translations
- Write the new equation; sketch from f(x).

### Dilations
- Horizontal and vertical scale factors.

### Combined transformations
- Order matters; describe the sequence.

### Circles by completing the square
- Centre, radius, domain and range.

## s6-adv11-probability: Probability and data

Course: Year 11 Advanced. Area: Statistical analysis. Outcomes: MAV-11-09, MAV-11-10.

### Sets and Venn diagrams
- Union, intersection, complement; counting rule.

### Addition rule and conditional probability
- P(A|B); test independence.

### Random variables and data types
- Classify variables; relative frequency as probability.

### Displays and summary statistics
- Frequency distributions, centre, spread, box plots.

## s6-adv12-transformations: Further graph transformations and modelling

Course: Year 12 Advanced. Area: Functions. Outcomes: MAV-12-01, MAV-12-02.

### Transformations of trigonometric graphs
- Amplitude, period, phase and centre.

### Solve trigonometric problems graphically
- Number of solutions on a domain.

### Model periodic phenomena
- Tides, temperature; no calculus.

### Logarithmic scales
- Decibels, earthquake magnitude, star magnitude, pH.

## s6-adv12-series: Sequences and series

Course: Year 12 Advanced. Area: Sequences and series. Outcomes: MAV-12-03.

### Sequences and sigma notation
- Terms, partial sums.

### Arithmetic sequences and series
- nth term, sum, linear growth models.

### Geometric sequences and series
- nth term, sum, growth and decay.

### Limiting sums
- Condition |r| < 1; recurring decimals.

## s6-adv12-differential: Differential calculus

Course: Year 12 Advanced. Area: Calculus. Outcomes: MAV-12-04.

### Differentiate exponential functions
- Including base a and the chain rule.

### Differentiate logarithmic functions
- ln f(x) and change of base.

### Differentiate trigonometric functions
- sin, cos, tan and composites.

### Combine the differentiation rules
- Product, quotient and chain together.

## s6-adv12-integral: Integral calculus

Course: Year 12 Advanced. Area: Calculus. Outcomes: MAV-12-05.

### Primitive functions and indefinite integrals
- Power rule, reverse chain rule, initial conditions.

### Definite integrals and the fundamental theorem
- Evaluate; properties.

### Integrals of exponential, reciprocal and trigonometric functions
- Standard forms.

### Areas under and between curves
- Regions below the axis; between two curves.

## s6-adv12-applications: Applications of calculus

Course: Year 12 Advanced. Area: Calculus. Outcomes: MAV-12-06.

### Curve sketching with concavity
- Stationary and inflection points.

### Optimisation
- Build the function, check endpoints.

### Rates of change, growth and decay
- Integrate a rate; exponential models.

### Motion in a straight line
- Displacement, velocity, acceleration.

## s6-adv12-random: Random variables

Course: Year 12 Advanced. Area: Statistical analysis. Outcomes: MAV-12-07.

### Discrete probability distributions
- Expected value, variance, standard deviation.

### Continuous random variables
- Density and cumulative functions; median and quantiles.

### The normal distribution and z-scores
- Empirical rule; compare scores.

## s6-adv12-financial: Financial mathematics

Course: Year 12 Advanced. Area: Financial mathematics. Outcomes: MAV-12-08.

### Compound interest and investments
- Geometric growth of a single sum.

### Annuities
- Series model of regular deposits and withdrawals.

### Reducing-balance loans
- Repayment, amount owing and term from the series.

## s6-ext11-functions: Further work with functions

Course: Year 11 Extension 1. Area: Functions. Outcomes: ME1-11-01.

### Graphical relationships between functions
- y = 1/f(x), |f(x)|, f(|x|), sums and differences; sec, cosec, cot.

### Inverse functions
- One-to-one, restrict domains, find f⁻¹.

### Parametric equations
- Convert lines, parabolas and circles.

### Inequalities
- Cubic, rational and absolute value inequalities.

## s6-ext11-polynomials: Polynomials

Course: Year 11 Extension 1. Area: Functions. Outcomes: ME1-11-02.

### Polynomial graphs and multiplicity
- Degree, leading term, zeroes.

### Division, remainder and factor theorems
- Divide; find unknown coefficients; factorise.

### Sums and products of zeroes
- Quadratics, cubics and quartics.

## s6-ext11-trig: Further trigonometry

Course: Year 11 Extension 1. Area: Trigonometric functions. Outcomes: ME1-11-03.

### Three-dimensional trigonometry
- Towers and bearings in 3D.

### Compound and double angle identities
- Exact values; simplify and prove.

### Further trigonometric equations
- Factorise; a cos x + b sin x in the form R cos(x − α).

## s6-ext11-counting: Permutations and combinations

Course: Year 11 Extension 1. Area: Combinatorics. Outcomes: ME1-11-04.

### Factorials and the multiplication principle
- Staged counting.

### Permutations
- Repeated items and restrictions; circles.

### Combinations
- Selections; nCr identities.

### Probability using counting
- Mixed selections and arrangements by cases.

## s6-ext11-binomial: The binomial theorem

Course: Year 11 Extension 1. Area: Combinatorics. Outcomes: ME1-11-05.

### Pascal's triangle and expansions
- Expand (a + b)ⁿ.

### Find a particular term or coefficient
- Constant term, coefficient of xᵏ.

### Prove binomial identities
- Substitute values; compare coefficients.

## s6-ext12-induction: Proof by mathematical induction

Course: Year 12 Extension 1. Area: Proof. Outcomes: ME1-12-01.

### Prove sums by induction
- Scaffolded: base case, assumption, step.

### Prove divisibility by induction
- Divisibility of powers and polynomials.

### Find the error in a false proof
- Missing base case or broken step.

## s6-ext12-vectors: Introduction to vectors

Course: Year 12 Extension 1. Area: Vectors. Outcomes: ME1-12-02.

### Vector notation in two and three dimensions
- Position vectors, components, magnitude, unit vectors.

### Add, subtract and scale vectors
- Parallel vectors.

### Scalar product and projections
- Angle between vectors, perpendicularity.

### Motion and projectiles
- Velocity and acceleration vectors; flight time, height, range.

## s6-ext12-inverse-trig: Inverse trigonometric functions

Course: Year 12 Extension 1. Area: Trigonometric functions. Outcomes: ME1-12-03.

### Definitions and exact values
- Restricted domains and ranges.

### Graphs and transformations
- Sketch and state domain and range.

### Compositions and equations
- sin(cos⁻¹ x) and similar.

## s6-ext12-calculus: Further calculus skills

Course: Year 12 Extension 1. Area: Calculus. Outcomes: ME1-12-04.

### Derivatives of inverse and parametric functions
- Including inverse trigonometric functions.

### Integration by substitution
- Substitution given or implied.

### Integrals giving inverse trigonometric functions
- Forms with a² − x² and a² + x².

### Integrate sin² and cos²
- Double-angle identities.

## s6-ext12-applications: Further applications of calculus

Course: Year 12 Extension 1. Area: Calculus. Outcomes: ME1-12-05.

### Multiplicity of polynomial zeroes
- Link a repeated zero to the derivative.

### Related rates of change
- Chain rule; approaching a limiting value.

### Areas between curves and volumes of revolution
- About the x- and y-axes.

### Differential equations
- Slope fields, separation of variables, logistic growth.

## s6-ext12-binomial: The binomial distribution and sampling distribution of the mean

Course: Year 12 Extension 1. Area: Statistical analysis. Outcomes: ME1-12-06.

### Bernoulli and binomial distributions
- Probabilities, mean and variance.

### Sampling distribution of the mean
- Mean and standard error.

### The central limit theorem
- Normal approximation with supplied values.

## s6-ext2-proof: The nature of proof

Course: Year 12 Extension 2. Area: Proof. Outcomes: ME2-12-01.

### Language and notation of proof
- Negation, converse, contrapositive, quantifiers.

### Direct proof, contradiction and counterexample
- Prove or disprove.

### Inequality proofs
- Squares, triangle inequality, AM–GM.

### Further mathematical induction
- Inequalities, recursion, calculus and geometry results.

## s6-ext2-vectors: Further work with vectors

Course: Year 12 Extension 2. Area: Vectors. Outcomes: ME2-12-02.

### Vector equations of lines and curves
- 2D and 3D; intersecting and skew lines.

### Circles and spheres
- Vector and Cartesian equations.

### Geometric proofs with vectors
- Cauchy–Schwarz, centres of triangles.

## s6-ext2-complex: Introduction to complex numbers

Course: Year 12 Extension 2. Area: Complex numbers. Outcomes: ME2-12-03.

### Arithmetic with complex numbers
- Conjugates, division, square roots.

### Modulus, argument and polar form
- Convert and interpret on the plane.

### Equations with complex roots
- Conjugate root theorem.

### De Moivre's theorem and roots
- Powers, nth roots, trigonometric identities.

### Lines, curves and regions
- Sketch loci from conditions.

## s6-ext2-integration: Further integration

Course: Year 12 Extension 2. Area: Calculus. Outcomes: ME2-12-04.

### Trigonometric products and t-formulas
- Product-to-sum; t = tan(x/2).

### Substitution and completing the square
- Rational and root integrands.

### Partial fractions
- Linear and irreducible quadratic factors.

### Integration by parts and reduction formulas
- Repeated application; recurrence.

## s6-ext2-mechanics: Applications of calculus to mechanics

Course: Year 12 Extension 2. Area: Mechanics. Outcomes: ME2-12-05.

### Forces and motion in a straight line
- Acceleration forms; Newton's laws.

### Simple harmonic motion
- Prove SHM; period, amplitude, speed.

### Motion without resistance
- Inclined planes and pulleys.

### Resisted motion
- Horizontal and vertical; terminal velocity.

### Projectiles with resistance
- Compare with the no-resistance path.

## s6-num11-m1: Module 1

Course: Year 11 Numeracy. Area: Year 11 modules. Outcomes: N6-2.1, N6-2.2, N6-2.3.

### Whole numbers
- Place value and rounding in everyday numbers.

### Operations with whole numbers
- Shopping, rosters, totals and change.

### Distance, area and volume
- Measure and estimate in practical jobs.

### Time
- Clocks, timetables, durations.

### Data, graphs and tables
- Read tables and graphs.

## s6-num11-m2: Module 2

Course: Year 11 Numeracy. Area: Year 11 modules. Outcomes: N6-2.1, N6-2.2, N6-2.3.

### Fractions and decimals
- Familiar fractions and money decimals.

### Operations with fractions and decimals
- Recipes, discounts, sharing costs.

### Metric relationships
- Convert units.

### Length, mass and capacity
- Choose units; read scales.

### Chance
- Everyday likelihood.

## s6-num12-m3: Module 3

Course: Year 12 Numeracy. Area: Year 12 modules. Outcomes: N6-2.1, N6-2.4, N6-2.5.

### Percentages
- Of an amount, increase and decrease.

### Operations with numbers
- Multi-step practical problems.

### Finance
- Pay, bills, budgets, loans.

### Location, time and temperature
- Maps, travel planning, temperature.

### Space and design
- Plans, scale, packing.

## s6-num12-m4: Module 4

Course: Year 12 Numeracy. Area: Year 12 modules. Outcomes: N6-2.1, N6-2.3, N6-2.6.

### Rates and ratios
- Unit prices, mixtures, speed.

### Statistics and probability
- Averages, spread, simple probability.

### Exploring with NRMT
- A mixed everyday investigation.

## s6-ls-number: Number

Course: Life Skills (Years 11 and 12). Area: Life Skills focus areas. Outcomes: MA-LS-01, MA-LS-02, MA-LS-03, MA-LS-04.

### Whole numbers
- Count, order and compare.

### Place value
- Value of digits; read and record.

### Number problems
- Four operations in everyday settings.

### Patterns
- Continue and describe patterns.

### Fractions
- Name, order and use fractions.

### Decimals
- Money and measurement decimals.

### Percentages
- Benchmarks and percentage of an amount.

## s6-ls-money: Financial mathematics

Course: Life Skills (Years 11 and 12). Area: Life Skills focus areas. Outcomes: MA-LS-05, MA-LS-06.

### Understanding money
- Coins, notes, payment methods.

### Calculating with money
- Totals, change, rounding.

### Earning money
- Pay slips and timesheets.

### Spending money
- Needs and wants, comparing prices, GST.

### Digital money and safety
- Safe payments and scams.

### Budgeting, saving and borrowing
- Simple budgets and repayment totals.

## s6-ls-measurement: Measurement

Course: Life Skills (Years 11 and 12). Area: Life Skills focus areas. Outcomes: MA-LS-07, MA-LS-08, MA-LS-09, MA-LS-10.

### Time
- Clocks, calendars, timetables.

### Length, mass, capacity and temperature
- Choose and read units.

### Perimeter, area and volume
- Rectangles and boxes.

### Energy use
- Watts and household electricity.

### Two- and three-dimensional shapes
- Name, sort and describe.

## s6-ls-maps: Plans, maps and networks

Course: Life Skills (Years 11 and 12). Area: Life Skills focus areas. Outcomes: MA-LS-11, MA-LS-12.

### Position, angles and directions
- Grid references and compass points.

### Maps and travel
- Choose a route.

### Scale and floor plans
- Distances from a plan.

### Networks in everyday life
- Paths and sequences of activities.

## s6-ls-data: Data, statistics and probability

Course: Life Skills (Years 11 and 12). Area: Life Skills focus areas. Outcomes: MA-LS-13, MA-LS-14, MA-LS-15.

### Collect and display data
- Tally, table, column and picture graph.

### Interpret data
- Read graphs; spot trends.

### Chance and probability
- Probability words and simple values.

## s6-ls-project: Mathematics project

Course: Life Skills (Years 11 and 12). Area: Life Skills focus areas. Outcomes: MA-LS-16.

### Choose an area of interest
- Not a question type: a planning sheet.

### Define the problem and make a plan
- Planning sheet.

### Collect and organise information
- Blank tables and prompts.

### Communicate and reflect
- Report prompts.
