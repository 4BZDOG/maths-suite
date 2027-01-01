// =============================================================
// core/formulaSheet.js — the formula reference sheet, as data.
//
// Two tables, both pure (no DOM, no jsPDF), so the PDF drawer and the tests share them:
//   FORMULA_CARDS      every card the sheet can print, keyed by a stable id
//   SUB_OP_FORMULAS    for each sub-operation (topic → op key → card ids): the cards
//                      that op's questions need
//
// The sheet for a set is built from the questions actually printed in that set:
// `formulaCardsFor(questions)` returns the union of their cards, in catalogue order.
// An op with no formula listed carries `[]` (explicit: it needs none), so a new sub-op
// without an entry is caught by test/formula-sheet.test.mjs.
//
// Granularity is per sub-op. An op that uses one of several formulas (e.g. Area and
// perimeter, which mixes rectangle, triangle and circle) lists all of them.
// =============================================================

export const FORMULA_CARDS = {
    'order-of-operations': { name: 'Order of Operations', topic: 'Integers', formulas: ['BODMAS: Brackets, Orders, Division, Multiplication, Addition, Subtraction'] },
    'negative-numbers':    { name: 'Negative Numbers', topic: 'Integers', formulas: ['(−) × (−) = (+)', '(+) × (−) = (−)', '(−) ÷ (−) = (+)'] },
    'place-value':         { name: 'Place Value', topic: 'Decimals', formulas: ['Tenths: ÷10  Hundredths: ÷100  Thousandths: ÷1000'] },
    'rounding-rule':       { name: 'Rounding Rule', topic: 'Rounding', formulas: ['If next digit ≥ 5, round up; otherwise round down'] },
    'significant-figures': { name: 'Sig. Figs.', topic: 'Rounding', formulas: ['Count from first non-zero digit'] },
    'fraction-add':        { name: 'Add/Subtract', topic: 'Fractions', formulas: ['Find LCD, then a/LCD ± b/LCD'] },
    'fraction-multiply':   { name: 'Multiply', topic: 'Fractions', formulas: ['a/b × c/d = (a×c)/(b×d)'] },
    'fraction-divide':     { name: 'Divide', topic: 'Fractions', formulas: ['a/b ÷ c/d = a/b × d/c'] },
    'mixed-number':        { name: 'Mixed Number', topic: 'Fractions', formulas: ['Convert to improper fraction first'] },
    'percentage-of':       { name: 'Percentage', topic: 'Percentages', formulas: ['p% of x = (p ÷ 100) × x'] },
    'percentage-increase': { name: 'Percentage Increase', topic: 'Percentages', formulas: ['New = Original × (1 + r/100)'] },
    'percentage-decrease': { name: 'Percentage Decrease', topic: 'Percentages', formulas: ['New = Original × (1 − r/100)'] },
    'percentage-change':   { name: 'Percentage Change', topic: 'Percentages', formulas: ['Change % = (change ÷ original) × 100'] },
    'solve-linear':        { name: 'Solve Linear', topic: 'Algebra', formulas: ['ax + b = c  →  x = (c − b) ÷ a'] },
    'substitution':        { name: 'Substitution', topic: 'Algebra', formulas: ['Replace the variable with the given value'] },
    'expand':              { name: 'Expand', topic: 'Algebra', formulas: ['a(b + c) = ab + ac'] },
    'factorise':           { name: 'Factorise', topic: 'Algebra', formulas: ['ab + ac = a(b + c)'] },
    'index-laws':          { name: 'Index Laws', topic: 'Indices', formulas: ['aᵐ × aⁿ = aᵐ⁺ⁿ    aᵐ ÷ aⁿ = aᵐ⁻ⁿ', '(aᵐ)ⁿ = aᵐⁿ    a⁰ = 1'] },
    // Stage 5 only, so the Stage 4 index law card does not show negative indices.
    'negative-index':      { name: 'Negative Index', topic: 'Indices', formulas: ['a⁻ⁿ = 1 ÷ aⁿ'] },
    'linear-gradient':     { name: 'Gradient', topic: 'Linear Relationships', formulas: ['m = (y₂ − y₁) ÷ (x₂ − x₁)', 'y = mx + c  (m = gradient, c = y-intercept)'] },
    'midpoint-distance':   { name: 'Midpoint and Distance', topic: 'Linear Relationships', formulas: ['Midpoint = ((x₁ + x₂) ÷ 2, (y₁ + y₂) ÷ 2)', 'd = √((x₂ − x₁)² + (y₂ − y₁)²)'] },
    'rectangle':           { name: 'Rectangle', topic: 'Geometry', formulas: ['A = l × w', 'P = 2(l + w)'] },
    'triangle':            { name: 'Triangle', topic: 'Geometry', formulas: ['A = ½ × b × h'] },
    'parallelogram':       { name: 'Parallelogram', topic: 'Geometry', formulas: ['A = b × h'] },
    'trapezium':           { name: 'Trapezium', topic: 'Geometry', formulas: ['A = ½ × (a + b) × h'] },
    'circle':              { name: 'Circle', topic: 'Geometry', formulas: ['A = π r²', 'C = 2π r'], hint: 'π ≈ 3.14' },
    'pythagoras':          { name: 'Pythagoras', topic: 'Geometry', formulas: ['a² + b² = c²'] },
    'prism-surface-area':  { name: 'Surface Area (Prism)', topic: 'Geometry', formulas: ['SA = 2(lw + lh + wh)'] },
    'prism-volume':        { name: 'Prism', topic: 'Volume', formulas: ['V = A × h    (A = area of the cross-section)', 'Rectangular prism: V = l × w × h'] },
    'cylinder':            { name: 'Cylinder', topic: 'Volume', formulas: ['V = π r² h', 'Curved SA = 2π r h    Total SA = 2π r² + 2π r h'], hint: 'π ≈ 3.14' },
    'cone':                { name: 'Cone', topic: 'Volume', formulas: ['V = (1/3) × π r² h', 'Curved SA = π r l    l² = r² + h²'], hint: 'π ≈ 3.14' },
    'sphere':              { name: 'Sphere', topic: 'Volume', formulas: ['V = (4/3) × π r³', 'Surface area = 4π r²'], hint: 'π ≈ 3.14' },
    'pyramid':             { name: 'Pyramid', topic: 'Volume', formulas: ['V = (1/3) × A × h    (A = base area)', 'Square base: SA = b² + 2bl    (l = slant height)'] },
    'angles-on-line':      { name: 'Angles on a Line', topic: 'Geometry', formulas: ['Sum = 180°'] },
    'angles-at-point':     { name: 'Angles at a Point', topic: 'Geometry', formulas: ['Sum = 360°'] },
    'parallel-lines':      { name: 'Parallel Lines', topic: 'Geometry', formulas: ['Co-interior: sum = 180°', 'Alternate: equal', 'Corresponding: equal'] },
    'mean':                { name: 'Mean', topic: 'Statistics', formulas: ['Mean = sum ÷ count'] },
    'median':              { name: 'Median', topic: 'Statistics', formulas: ['Middle value when data is sorted'] },
    'mode':                { name: 'Mode', topic: 'Statistics', formulas: ['Most frequent value'] },
    'range':               { name: 'Data Range', topic: 'Statistics', formulas: ['Range = max − min'] },
    'iqr':                 { name: 'IQR', topic: 'Statistics', formulas: ['IQR = Q3 − Q1'] },
    'simple-interest':     { name: 'Simple Interest', topic: 'Financial Maths', formulas: ['I = P × r × n', 'r = annual rate as a decimal, n = years'] },
    'compound-interest':   { name: 'Compound Interest', topic: 'Financial Maths', formulas: ['A = P(1 + r)ⁿ', 'r = annual rate as a decimal, n = periods'] },
    'depreciation':        { name: 'Depreciation', topic: 'Financial Maths', formulas: ['V = P(1 − r)ⁿ', 'r = rate as a decimal'] },
    'sohcahtoa':           { name: 'SOHCAHTOA', topic: 'Trigonometry', formulas: ['sin θ = opp/hyp', 'cos θ = adj/hyp', 'tan θ = opp/adj'] },
    'finding-an-angle':    { name: 'Finding an Angle', topic: 'Trigonometry', formulas: ['θ = sin⁻¹(opp/hyp)', 'θ = cos⁻¹(adj/hyp)', 'θ = tan⁻¹(opp/adj)'] },
    'probability':         { name: 'Probability', topic: 'Probability', formulas: ['P(event) = favourable outcomes ÷ total outcomes'] },
    'complementary':       { name: 'Complementary', topic: 'Probability', formulas: ['P(not A) = 1 − P(A)'] },
    'probability-range':   { name: 'Probability Range', topic: 'Probability', formulas: ['0 ≤ P(event) ≤ 1'] },
    'ratio':               { name: 'Ratio', topic: 'Ratios & Rates', formulas: ['Simplify by dividing both parts by HCF'] },
    'rate':                { name: 'Rate', topic: 'Ratios & Rates', formulas: ['Rate = quantity ÷ time (e.g. km/h)'] },
    'unitary-method':      { name: 'Unitary Method', topic: 'Ratios & Rates', formulas: ['Find value for 1 unit, then scale'] },
    'parabola':            { name: 'Parabola', topic: 'Non-linear Relationships', formulas: ['y = ax²  (opens up if a > 0, down if a < 0)'] },
    'exponential':         { name: 'Exponential', topic: 'Non-linear Relationships', formulas: ['y = aˣ  (always positive)'] },
    // Year 11 Standard: the formulas its syllabus and reference sheet name
    'penalty-rates':       { name: 'Penalty Rates', topic: 'Std 11 Earning', formulas: ['Time-and-a-half = 1.5 × normal rate', 'Double time = 2 × normal rate'] },
    'leave-loading':       { name: 'Leave Loading', topic: 'Std 11 Earning', formulas: ['Loading = 17.5% × 4 weeks of normal pay'] },
    'taxable-income':      { name: 'Taxable Income', topic: 'Std 11 Earning', formulas: ['Taxable income = gross income − deductions', 'Medicare levy = 2% of taxable income'] },
    'straight-line':       { name: 'Straight Line', topic: 'Std 11 Linear', formulas: ['y = mx + c', 'm = rise ÷ run = (y2 − y1) ÷ (x2 − x1)'] },
    'direct-variation':    { name: 'Direct Variation', topic: 'Std 11 Linear', formulas: ['y = kx, so k = y ÷ x'] },
    'gst':                 { name: 'GST', topic: 'Std 11 Managing', formulas: ['Price with GST = price × 1.1', 'GST in a price = price ÷ 11'] },
    'on-terms':            { name: 'Buying on Terms', topic: 'Std 11 Managing', formulas: ['Total cost = deposit + number of payments × payment', 'Interest = total cost − cash price'] },
    'trapezoidal':         { name: 'Trapezoidal Rule', topic: 'Std 11 Measurement', formulas: ['A ≈ h ÷ 2 × (first + last)', 'Add one application for each strip'] },
    'solids-area':         { name: 'Surface Area', topic: 'Std 11 Measurement', formulas: ['Cylinder: 2πr² + 2πrh', 'Sphere: 4πr²'] },
    'solids-volume':       { name: 'Volume', topic: 'Std 11 Measurement', formulas: ['Prism or cylinder: V = Ah', 'Pyramid or cone: V = Ah ÷ 3', 'Sphere: V = 4πr³ ÷ 3'] },
    'spanning-tree':       { name: 'Spanning Tree', topic: 'Std 11 Networks', formulas: ['Edges in a tree = vertices − 1', 'Sum of degrees = 2 × edges'] },
    'longitude-time':      { name: 'Longitude and Time', topic: 'Std 11 Time', formulas: ['15° of longitude = 1 hour', '1° of longitude = 4 minutes'] },
    'std-dev':             { name: 'Standard Deviation', topic: 'Std 11 Data', formulas: ['σ measures spread: read σx from the calculator'] },
    'outliers':            { name: 'Outliers', topic: 'Std 11 Data', formulas: ['Below Q1 − 1.5 × IQR', 'Above Q3 + 1.5 × IQR'] },
    'speed':               { name: 'Speed', topic: 'Std 11 Formulas', formulas: ['speed = distance ÷ time', 'km/h ÷ 3.6 = m/s'] },
    'stopping-distance':   { name: 'Stopping Distance', topic: 'Std 11 Formulas', formulas: ['stopping distance = reaction distance + braking distance'] },
    'bac':                 { name: 'Blood Alcohol Content', topic: 'Std 11 Formulas', formulas: ['Male: BAC = (10N − 7.5H) ÷ (6.8M)', 'Female: BAC = (10N − 7.5H) ÷ (5.5M)', 'Hours to zero = BAC ÷ 0.015'] },
    'medication':          { name: 'Medication for a Child', topic: 'Std 11 Formulas', formulas: ['Fried: months × adult dose ÷ 150', 'Young: years × adult dose ÷ (years + 12)', 'Clark: mass in kg × adult dose ÷ 70'] },
    'pearson': { name: 'Correlation Coefficient', topic: 'Std 2 Bivariate', formulas: ['−1 ≤ r ≤ 1', 'Close to 1 or −1: strong. Close to 0: weak'] },
    'break-even': { name: 'Break-even', topic: 'Std 1 Algebra', formulas: ['Break-even: revenue = cost', 'Profit = revenue − cost'] },
    'inverse-variation': { name: 'Inverse Variation', topic: 'Std 2 Algebra', formulas: ['y = k ÷ x', 'k = x × y'] },
    'axis-midpoint': { name: 'Axis of Symmetry', topic: 'Std 2 Algebra', formulas: ['Halfway between the x-intercepts', 'It passes through the vertex'] },
    'rate-conversions': { name: 'Rates', topic: 'Std 1 Ratios', formulas: ['speed = distance ÷ time', 'fuel used = distance ÷ 100 × L per 100 km', 'km/h ÷ 3.6 = m/s'] },
    'rainfall': { name: 'Rainfall and Energy', topic: 'Std 2 Ratios', formulas: ['V = A × h, with h in metres', '1 mm of rain on 1 m² is 1 L', 'energy (kWh) = power (kW) × hours'] },
    'network-flow': { name: 'Network Flow', topic: 'Std 2 Flow', formulas: ['At each vertex: inflow = outflow', 'Maximum flow = capacity of the minimum cut'] },
    'critical-path': { name: 'Critical Path', topic: 'Std 2 Critical Path', formulas: ['EST: the longest path to the activity', 'Float = LST − EST', 'Critical activities have no float'] },
    'salvage': { name: 'Salvage Value', topic: 'Std 1 Loans', formulas: ['Straight-line: S = V₀ − Dn', 'Declining-balance: S = V₀(1 − r)ⁿ'] },
    'loan-table': { name: 'Loan Table', topic: 'Std 1 Loans', formulas: ['Interest = start balance × rate for the period', 'End = start + interest − payment'] },
    'dividend-yield': { name: 'Shares', topic: 'Std 2 Investment', formulas: ['Dividend = dividend yield × share price', 'Yield = dividend ÷ share price × 100%'] },
    'annuity-table': { name: 'Annuity Table', topic: 'Std 2 Annuities', formulas: ['Interest = start balance × rate for the period', 'End = start + interest + contribution'] },
    'interest-factors': { name: 'Interest Factors', topic: 'Std 2 Annuities', formulas: ['FV or PV = contribution × factor', 'Rate per period = annual rate ÷ periods in a year'] },
    'bearings': { name: 'Bearings', topic: 'Std 1 Triangles', formulas: ['True bearing: clockwise from north, three figures', 'Opposite direction: add or subtract 180°'] },
    'sine-rule': { name: 'Sine Rule', topic: 'Std 2 Trigonometry', formulas: ['a ÷ sin A = b ÷ sin B = c ÷ sin C'] },
    'cosine-rule': { name: 'Cosine Rule', topic: 'Std 2 Trigonometry', formulas: ['c² = a² + b² − 2ab cos C', 'cos C = (a² + b² − c²) ÷ 2ab'] },
    'triangle-area-rule': { name: 'Area of a Triangle', topic: 'Std 2 Trigonometry', formulas: ['A = ½ab sin C', 'C is the angle between a and b'] },
    'frequency-chance': { name: 'Relative and Expected Frequency', topic: 'Std 1 Probability', formulas: ['Relative frequency = times it happened ÷ number of trials', 'Expected frequency = np'] },
    'multistage-chance': { name: 'Multistage Events', topic: 'Std 2 Probability', formulas: ['P(A and B) = P(A) × P(B)', 'Multiply along branches, then add the outcomes you want'] },
    'z-score': { name: 'z-scores', topic: 'Std 2 Normal Distribution', formulas: ['z = (x − μ) ÷ σ', 'x = μ + zσ'] },
    'normal-rule': { name: 'The 68\u201395\u201399.7 Rule', topic: 'Std 2 Normal Distribution', formulas: ['68% within 1 standard deviation of the mean', '95% within 2, 99.7% within 3'] },
    'index-rules': { name: 'Index Laws', topic: 'Adv 11 Functions', formulas: ['aᵐ × aⁿ = aᵐ⁺ⁿ and aᵐ ÷ aⁿ = aᵐ⁻ⁿ', 'a⁻ⁿ = 1 ÷ aⁿ and a^(1/n) = ⁿ√a'] },
    'discriminant': { name: 'Quadratic Equations', topic: 'Adv 11 Functions', formulas: ['x = (−b ± √(b² − 4ac)) ÷ 2a', 'Δ = b² − 4ac: two roots if Δ > 0, one if Δ = 0, none if Δ < 0'] },
    'lines-adv': { name: 'Straight Lines', topic: 'Adv 11 Functions', formulas: ['Through (p, q): y − q = m(x − p)', 'Parallel: equal gradients. Perpendicular: gradients multiply to −1'] },
    'circle-eq': { name: 'Circle', topic: 'Adv 11 Functions', formulas: ['(x − a)² + (y − b)² = r²'] },
    'exact-values': { name: 'Exact Values', topic: 'Adv 11 Trigonometry', formulas: ['sin 30° = ½, cos 30° = √3 ÷ 2, tan 30° = 1 ÷ √3', 'sin 45° = cos 45° = 1 ÷ √2, tan 45° = 1'] },
    'radians': { name: 'Radians', topic: 'Adv 11 Trigonometry', formulas: ['π radians = 180°', 'Arc l = rθ. Sector A = ½r²θ'] },
    'trig-identities': { name: 'Trigonometric Identities', topic: 'Adv 11 Identities', formulas: ['sin²θ + cos²θ = 1', '1 + tan²θ = sec²θ and 1 + cot²θ = cosec²θ', 'tan θ = sin θ ÷ cos θ'] },
    'first-principles': { name: 'First Principles', topic: 'Adv 11 Differentiation', formulas: ['f′(x) = limit of (f(x + h) − f(x)) ÷ h as h → 0'] },
    'diff-rules': { name: 'Differentiation Rules', topic: 'Adv 11 Differentiation', formulas: ['d/dx (xⁿ) = nxⁿ⁻¹', 'Product: uv′ + vu′. Quotient: (vu′ − uv′) ÷ v²', 'Chain: dy/dx = dy/du × du/dx'] },
    'tangent-normal': { name: 'Tangents and Normals', topic: 'Adv 11 Differentiation', formulas: ['At (p, q): y − q = m(x − p), with m = f′(p)', 'Gradient of the normal = −1 ÷ m'] },
    'log-laws': { name: 'Logarithms', topic: 'Adv 11 Logarithms', formulas: ['logₐx + logₐy = logₐ(xy) and logₐx − logₐy = logₐ(x ÷ y)', 'logₐ(xⁿ) = n logₐx', 'logₐx = ln x ÷ ln a'] },
    'transform-rules': { name: 'Transformations', topic: 'Adv 11 Transformations', formulas: ['y = f(x − h) + k moves h right and k up', 'y = kf(x) stretches by k from the x-axis', 'y = f(x ÷ k) stretches by k from the y-axis'] },
    'addition-rule': { name: 'Probability Rules', topic: 'Adv 11 Probability', formulas: ['P(A ∪ B) = P(A) + P(B) − P(A ∩ B)', 'P(A | B) = P(A ∩ B) ÷ P(B)', 'Independent: P(A ∩ B) = P(A) × P(B)'] },
    'wave-rules': { name: 'Sine and Cosine Graphs', topic: 'Adv 12 Waves and Scales', formulas: ['y = k sin(a(x + b)) + c: amplitude k, centre y = c', 'Period = 2π ÷ a (π ÷ a for tan)'] },
    'arith-series': { name: 'Arithmetic Series', topic: 'Adv 12 Series', formulas: ['Tₙ = a + (n − 1)d', 'Sₙ = n ÷ 2 × (2a + (n − 1)d) = n ÷ 2 × (a + l)'] },
    'geo-series': { name: 'Geometric Series', topic: 'Adv 12 Series', formulas: ['Tₙ = arⁿ⁻¹', 'Sₙ = a(rⁿ − 1) ÷ (r − 1)', 'Limiting sum = a ÷ (1 − r), when −1 < r < 1'] },
    'diff-more': { name: 'More Derivatives', topic: 'Adv 12 Differentiation', formulas: ['d/dx of eˣ is eˣ, and of aˣ is aˣ ln a', 'd/dx of ln x is 1 ÷ x, and of logₐx is 1 ÷ (x ln a)', 'd/dx of sin x is cos x, of cos x is −sin x, of tan x is sec²x'] },
    'integral-rules': { name: 'Integration Rules', topic: 'Adv 12 Integration', formulas: ['∫xⁿ dx = xⁿ⁺¹ ÷ (n + 1) + C', '∫f′(x)f(x)ⁿ dx = f(x)ⁿ⁺¹ ÷ (n + 1) + C', '∫ from a to b of f(x) dx = F(b) − F(a)'] },
    'integral-more': { name: 'More Integrals', topic: 'Adv 12 Integration', formulas: ['∫eˣ dx = eˣ + C and ∫(1 ÷ x) dx = ln|x| + C', '∫sin x dx = −cos x + C, ∫cos x dx = sin x + C', '∫sec²x dx = tan x + C'] },
    'second-derivative': { name: 'Second Derivative', topic: 'Adv 12 Calculus Applications', formulas: ['f″(x) > 0: concave up. f″(x) < 0: concave down', 'f″(x) = 0 and a change of concavity: point of inflection'] },
    'growth-decay': { name: 'Growth and Decay', topic: 'Adv 12 Calculus Applications', formulas: ['If dQ/dt = kQ, then Q = Aeᵏᵗ', 'A is the value of Q when t = 0'] },
    'calculus-motion': { name: 'Motion', topic: 'Adv 12 Calculus Applications', formulas: ['v = dx/dt and a = dv/dt', 'Integrate a to get v, and v to get x'] },
    'discrete-rv': { name: 'Discrete Random Variables', topic: 'Adv 12 Random Variables', formulas: ['E(X) = Σ x P(X = x)', 'Var(X) = E(X²) − (E(X))²'] },
    'continuous-rv': { name: 'Continuous Random Variables', topic: 'Adv 12 Random Variables', formulas: ['F(x) = P(X ≤ x) and f(x) = F′(x)', 'E(X) = ∫ x f(x) dx, over all x'] },
    'graph-links': { name: 'Related Graphs', topic: 'Ext 11 Functions', formulas: ['y = 1 ÷ f(x): zeroes become vertical asymptotes', 'y = |f(x)|: reflect the part below the x-axis', 'y = f(|x|): keep x ≥ 0 and reflect it in the y-axis'] },
    'inverse-rules': { name: 'Inverse Functions', topic: 'Ext 11 Functions', formulas: ['Swap x and y, then make y the subject', 'The domain and range swap', 'The graphs reflect in the line y = x'] },
    'parametric-rules': { name: 'Parametric Equations', topic: 'Ext 11 Functions', formulas: ['Make t the subject of one equation and substitute', 'x = r cos θ, y = r sin θ is x² + y² = r²'] },
    'inequality-rules': { name: 'Inequalities', topic: 'Ext 11 Functions', formulas: ['|ax + b| < k means −k < ax + b < k', 'Multiply by the square of an unknown denominator'] },
    'poly-theorems': { name: 'Polynomial Theorems', topic: 'Ext 11 Polynomials', formulas: ['P(x) = A(x)Q(x) + R(x)', 'Dividing by x − a leaves the remainder P(a)', 'x − a is a factor when P(a) = 0'] },
    'zero-sums': { name: 'Sums and Products of Zeroes', topic: 'Ext 11 Polynomials', formulas: ['Sum: −b ÷ a. Sum in pairs: c ÷ a', 'Product: c ÷ a for a quadratic, −d ÷ a for a cubic'] },
    'compound-angles': { name: 'Compound Angles', topic: 'Ext 11 Trigonometry', formulas: ['sin(A + B) = sin A cos B + cos A sin B', 'cos(A + B) = cos A cos B − sin A sin B', 'tan(A + B) = (tan A + tan B) ÷ (1 − tan A tan B)'] },
    'double-angles': { name: 'Double Angles', topic: 'Ext 11 Trigonometry', formulas: ['sin 2A = 2 sin A cos A', 'cos 2A = cos²A − sin²A = 2cos²A − 1 = 1 − 2sin²A', 'tan 2A = 2 tan A ÷ (1 − tan²A)'] },
    'auxiliary-angle': { name: 'R sin(x + α)', topic: 'Ext 11 Trigonometry', formulas: ['a sin x + b cos x = R sin(x + α)', 'R = √(a² + b²) and tan α = b ÷ a'] },
    'counting-rules': { name: 'Counting', topic: 'Ext 11 Counting', formulas: ['Ordered: nPr = n! ÷ (n − r)!', 'Unordered: nCr = n! ÷ (r!(n − r)!)', 'Round a circle: (n − 1)!'] },
    'binomial-theorem': { name: 'Binomial Theorem', topic: 'Ext 11 Binomial Theorem', formulas: ['General term of (a + b)ⁿ: nCr × aⁿ⁻ʳ × bʳ', 'nCr = (n − 1)C(r − 1) + (n − 1)Cr'] },
    'induction-steps': { name: 'Mathematical Induction', topic: 'Ext 12 Proof by Induction', formulas: ['Show it is true for the first value', 'Assume it is true for n = k', 'Show it is then true for n = k + 1', 'Conclude for every n from the first value'] },
    'vector-rules': { name: 'Vectors', topic: 'Ext 12 Vectors', formulas: ['|xi + yj + zk| = √(x² + y² + z²)', 'AB = b − a, for position vectors a and b', 'Unit vector: a ÷ |a|'] },
    'scalar-product': { name: 'Scalar Product', topic: 'Ext 12 Vectors', formulas: ['a · b = x₁x₂ + y₁y₂ + z₁z₂ = |a||b| cos θ', 'Perpendicular vectors: a · b = 0', 'Projection of a onto b: (a · b ÷ b · b) b'] },
    'projectile-vectors': { name: 'Projectile Motion', topic: 'Ext 12 Vectors', formulas: ['a = −gj', 'v = V cos θ i + (V sin θ − gt) j', 'r = Vt cos θ i + (Vt sin θ − ½gt²) j'] },
    'inverse-trig-ranges': { name: 'Inverse Trigonometric Functions', topic: 'Ext 12 Inverse Trigonometry', formulas: ['y = sin⁻¹x: −π/2 ≤ y ≤ π/2', 'y = cos⁻¹x: 0 ≤ y ≤ π', 'y = tan⁻¹x: −π/2 < y < π/2', 'sin⁻¹x + cos⁻¹x = π/2'] },
    'inverse-trig-calculus': { name: 'Calculus with Inverse Functions', topic: 'Ext 12 Calculus Skills', formulas: ['sin⁻¹x has derivative 1 ÷ √(1 − x²)', 'tan⁻¹x has derivative 1 ÷ (1 + x²)', '∫1 ÷ √(a² − x²) dx = sin⁻¹(x ÷ a) + C', '∫a ÷ (a² + x²) dx = tan⁻¹(x ÷ a) + C'] },
    'substitution-rule': { name: 'Integration by Substitution', topic: 'Ext 12 Calculus Skills', formulas: ['Let u = g(x), so du = g′(x) dx', 'Change the limits to values of u'] },
    'squares-trig': { name: 'Squares of Sine and Cosine', topic: 'Ext 12 Calculus Skills', formulas: ['sin²x = ½(1 − cos 2x)', 'cos²x = ½(1 + cos 2x)'] },
    'multiplicity-rule': { name: 'Multiplicity', topic: 'Ext 12 Applications of Calculus', formulas: ['A zero of multiplicity n of P(x)', 'has multiplicity n − 1 in P′(x)'] },
    'chain-rates': { name: 'Related Rates', topic: 'Ext 12 Applications of Calculus', formulas: ['dV/dt = dV/dr × dr/dt', 'dQ/dt = k(Q − P) gives Q = P + Ae^(kt)'] },
    'volume-revolution': { name: 'Volumes of Revolution', topic: 'Ext 12 Applications of Calculus', formulas: ['About the x-axis: V = π∫y² dx', 'About the y-axis: V = π∫x² dy'] },
    'separable-rule': { name: 'Separable Equations', topic: 'Ext 12 Applications of Calculus', formulas: ['dy/dx = f(x)g(y): ∫1 ÷ g(y) dy = ∫f(x) dx', 'dy/dx = ky gives y = Ae^(kx)'] },
    'binomial-distribution': { name: 'Binomial Distribution', topic: 'Ext 12 Binomial Distribution', formulas: ['P(X = r) = nCr × pʳ × (1 − p)ⁿ⁻ʳ', 'E(X) = np', 'Var(X) = np(1 − p)'] },
    'sample-mean-rule': { name: 'The Sample Mean', topic: 'Ext 12 Binomial Distribution', formulas: ['E(X̄) = μ', 'Var(X̄) = σ² ÷ n', 'Nearly normal when n ≥ 30'] },
};

/** Catalogue order: the order cards print in, so a set's sheet reads the same every time. */
const CARD_ORDER = Object.keys(FORMULA_CARDS);

const NONE = [];

/**
 * topic → op key → the card ids that op's questions need (`[]` = none).
 * Every op in SUB_OPS has an entry; test/formula-sheet.test.mjs checks that.
 */
export const SUB_OP_FORMULAS = {
    'Integers': {
        'order-compare': NONE, 'add': NONE, 'subtract': NONE,
        'multiply': ['negative-numbers'], 'divide': ['negative-numbers'],
        'bodmas': ['order-of-operations'], 'directed-context': NONE,
    },
    'Decimals': {
        'place-value': ['place-value'], 'add-subtract': NONE, 'multiply-divide': NONE,
    },
    'Rounding': {
        'nearest': ['rounding-rule'], 'decimal-places': ['rounding-rule'],
        'sig-figs': ['significant-figures', 'rounding-rule'], 'sci-notation': NONE, 'measurement-error': NONE,
    },
    'Fractions': {
        'simplify-convert': ['mixed-number'], 'fraction-of': ['fraction-multiply'],
        'add-subtract': ['fraction-add'], 'multiply-divide': ['fraction-multiply', 'fraction-divide'],
    },
    'Percentages': {
        'fdp-convert-order': NONE, 'find-pct': ['percentage-of'],
        'increase-decrease': ['percentage-increase', 'percentage-decrease'],
        'reverse-change': ['percentage-change'],
    },
    'Algebra': {
        'terminology': NONE, 'word-expression': NONE, 'substitution': ['substitution'],
        'like-terms': NONE, 'multiply-terms': ['expand'], 'indices-laws': ['index-laws', 'negative-index'],
        'expand-simplify': ['expand'], 'expand': ['expand'], 'special-products': ['expand'],
        'alg-fractions-core': NONE, 'factorise-hcf': ['factorise'], 'factorise-bracket': ['factorise'],
        'factorise-grouping': ['factorise'], 'factorise': ['factorise'], 'factorise-nonmonic': ['factorise'],
        'alg-fractions': NONE, 'solve': ['solve-linear'], 'quadratic-solve': NONE, 'simultaneous': NONE,
        'surds-simplify': NONE, 'surds-operate': NONE, 'surds-rationalise': NONE,
    },
    'Geometry': {
        'angles': ['angles-on-line', 'angles-at-point', 'parallel-lines'],
        'area-perimeter': ['rectangle', 'triangle', 'parallelogram', 'trapezium'],
        'circles': ['circle'], 'pythagoras': ['pythagoras'], 'surface-area': ['prism-surface-area', 'cylinder'],
        'composite-volume': ['prism-volume'], 'similar-triangles': NONE,
    },
    'Statistics': {
        'mode-range': ['mode', 'range'], 'mean-median': ['mean', 'median'], 'stem-leaf': ['median'],
        'frequency-histogram': ['mean'], 'iqr': ['iqr'], 'five-number-summary': ['iqr'],
        'box-plot': ['iqr'], 'std-dev': NONE, 'compare-data': ['range', 'median'],
        'bivariate': NONE, 'scatter': NONE, 'line-of-best-fit': NONE,
        'statistical-inquiry': NONE, 'distribution-shape': NONE,
    },
    'Financial Maths': {
        'markup-profit': NONE, 'gst': NONE, 'currency': NONE, 'income-types': NONE, 'wages': NONE,
        'commission': NONE, 'income-tax': NONE, 'simple-interest': ['simple-interest'],
        'compound-interest': ['compound-interest'], 'simple-vs-compound': ['simple-interest', 'compound-interest'],
        'compound-period': ['compound-interest'], 'depreciation': ['depreciation'],
        'term-payments': NONE, 'loans-bnpl': NONE,
    },
    'Trigonometry': {
        'trig-ratios': ['sohcahtoa'], 'find-side': ['sohcahtoa'], 'find-angle': ['sohcahtoa', 'finding-an-angle'],
        'applications': ['sohcahtoa'], 'exact-values': NONE, 'sine-rule': NONE, 'cosine-rule': NONE,
        'area-rule': NONE, 'elevation-depression': ['sohcahtoa'], 'bearings': NONE,
        'trig-3d': ['pythagoras', 'sohcahtoa'], 'obtuse-angles': NONE, 'trig-equations': ['finding-an-angle'],
        'trig-graphs': NONE,
    },
    'Non-linear Relationships': {
        'parabola-features': ['parabola'], 'table-equation': NONE, 'growth-decay': ['exponential'],
        'match-graph': ['parabola', 'exponential'], 'identify-graph': ['parabola'],
        'exponential-graph': ['exponential'], 'identify-graph-path': ['parabola'], 'parabola-sketch': ['parabola'],
    },
    'Probability': {
        'theoretical': ['probability', 'probability-range'], 'experimental': ['probability'],
        'complementary': ['complementary'], 'multi-event': NONE, 'replacement': NONE, 'tree-grid': NONE,
        'venn': NONE, 'two-way': ['probability'], 'conditional': NONE,
    },
    'Ratios & Rates': {
        'simplify': ['ratio'], 'equivalent': ['ratio'], 'unit-ratio': ['unitary-method'],
        'divide-ratio': ['ratio'], 'map-scale': ['ratio'], 'unit-rate': ['rate', 'unitary-method'],
        'speed': ['rate'], 'distance-time-graph': ['rate'],
    },
    'Indices': {
        'divisibility': NONE, 'primes': NONE, 'hcf-lcm': NONE, 'indices-evaluate': NONE, 'roots': NONE,
        'indices-multiply': ['index-laws'], 'indices-divide': ['index-laws'], 'indices-power': ['index-laws'],
        'indices-zero': ['index-laws'], 'indices-negative': ['index-laws', 'negative-index'], 'indices-fraction': ['index-laws', 'negative-index'],
    },
    'Algebraic Indices': {
        'alg-multiply': ['index-laws', 'negative-index'], 'alg-divide': ['index-laws', 'negative-index'], 'alg-power': ['index-laws', 'negative-index'],
        'alg-coefficients': NONE, 'alg-zero': ['index-laws', 'negative-index'], 'alg-negative': ['index-laws', 'negative-index'],
        'alg-negative-evaluate': ['index-laws', 'negative-index'], 'alg-fraction': ['index-laws', 'negative-index'],
    },
    'Equations': {
        'one-step': ['solve-linear'], 'two-step': ['solve-linear'], 'brackets': ['solve-linear', 'expand'],
        'both-sides': ['solve-linear'], 'fractions': ['solve-linear'], 'substitution': ['substitution'],
        'word-problems': ['solve-linear'], 'inequalities': NONE, 'simultaneous': NONE,
        'quadratic-square': NONE, 'complete-square': NONE, 'quad-formula': NONE,
        'simultaneous-nonlinear': NONE, 'change-subject': NONE, 'cubic-equations': NONE,
    },
    'Linear Relationships': {
        'pattern-rule': NONE, 'plot-line': NONE, 'intercepts': NONE, 'linear-models': NONE,
        'gradient-two-points': ['linear-gradient'], 'midpoint': ['midpoint-distance'],
        'distance': ['midpoint-distance'], 'line-equation': ['linear-gradient'],
        'graph-gradient-intercept': ['linear-gradient'], 'equation-from-gp': ['linear-gradient'],
        'general-form': NONE, 'parallel-perp': ['linear-gradient'],
    },
    'Properties of Geometrical Figures': {
        'angles': ['angles-on-line', 'angles-at-point', 'parallel-lines'], 'classify-shapes': NONE,
        'quad-properties': NONE, 'angle-sums': ['angles-on-line'], 'exterior-angle': NONE,
        'angle-pairs': ['parallel-lines'], 'congruent-tests': NONE, 'proof-reasons': NONE,
        'similar-ratio': NONE, 'similar-area-volume': NONE, 'circle-geometry': NONE, 'circle-reasons': NONE,
    },
    'Variation & Rates of Change': {
        'direct-variation': NONE, 'inverse-variation': NONE, 'rates-of-change': ['linear-gradient'],
        'rate-graphs': NONE,
    },
    'Length': {
        'unit-convert': NONE, 'perimeter': ['rectangle'], 'composite-perimeter': ['rectangle', 'circle', 'pythagoras'], 'circumference': ['circle'],
    },
    'Area': {
        'area-perimeter': ['rectangle', 'triangle', 'parallelogram', 'trapezium'], 'circles': ['circle'],
        'composite-area': ['rectangle', 'triangle', 'trapezium', 'circle'], 'area-units': NONE, 'nets': ['prism-surface-area', 'cylinder', 'pythagoras'],
        'surface-area': ['prism-surface-area', 'cylinder'], 'surface-area-path': ['pyramid', 'cone', 'sphere'],
    },
    'Volume': {
        'views': NONE, 'prism': ['prism-volume', 'triangle', 'trapezium'], 'capacity': ['prism-volume'], 'cylinder': ['cylinder'],
        'composite-removed': ['prism-volume', 'cylinder'],
        'pyramid': ['pyramid'], 'cone': ['cone'], 'sphere': ['sphere'],
    },
    'Time': { 'convert': NONE, 'duration': NONE, 'zones': NONE },
    "Pythagoras' Theorem": {
        'identify': ['pythagoras'], 'hypotenuse': ['pythagoras'], 'short-side': ['pythagoras'], 'triads': ['pythagoras'],
    },
    'Data Classification and Visualisation': {
        'data-type': NONE, 'tally': NONE, 'frequency-total': NONE, 'dot-plot-read': NONE, 'column-line': NONE, 'sector-divided': NONE, 'graph-choice': NONE,
    },
    'Networks': { 'degree-sum': NONE, 'euler-trail': NONE, 'euler': NONE },
    'Polynomials': { 'degree': NONE, 'remainder': NONE, 'factor-theorem': NONE },
    'Logarithms': { 'evaluate': NONE, 'laws': NONE, 'solve': NONE, 'exp-equations-logs': NONE },
    'Functions': { 'evaluate': NONE, 'inverse-composite': NONE, 'domain-range': NONE, 'hyperbola': NONE, 'circle': NONE },
    'Whole Numbers': { 'place-value': NONE, 'order-compare': NONE, 'partition': NONE, rounding: NONE, decimals: NONE, factors: NONE, negatives: NONE, percentages: NONE },
    'Shapes and Area': { 'shape-features': NONE, symmetry: NONE, area: NONE, 'area-triangles': NONE, transform: NONE },
    'Length and Perimeter': { length: NONE, perimeter: NONE, 'fraction-length': NONE, position: NONE, angles: NONE },
    'Primary 3D Shapes': { objects: NONE, nets: NONE, capacity: NONE, volume: NONE },
    'Primary Time and Mass': { mass: NONE, 'clock-time': NONE, 'time-units': NONE, 'time-24': NONE, duration: NONE },
    'Primary Chance': { 'chance-words': NONE, outcomes: NONE, experiments: NONE, probability: NONE },
    'Primary Data': { 'sort-tally': NONE, 'picture-graph': NONE, 'column-graph': NONE, 'dot-plot': NONE, 'line-graph': NONE, interpret: NONE },
    'Primary Fractions': { parts: NONE, 'frac-line': NONE, equivalent: NONE, mixed: NONE, compare: NONE, 'add-sub': NONE, 'fraction-of': NONE },
    'Addition and Subtraction': { mental: NONE, written: NONE, missing: NONE, problems: NONE, decimals: NONE },
    'Std 11 Formulas': { substitute: NONE, speed: ['speed', 'stopping-distance'], bac: ['bac'], medication: ['medication'], subject: NONE, worded: NONE },
    'Std 11 Data': { sampling: NONE, displays: NONE, centre: ['mean', 'std-dev'], quartiles: ['iqr', 'outliers'] },
    'Std 11 Earning': { pay: ['penalty-rates'], commission: NONE, loading: ['leave-loading'], tax: ['taxable-income'], refund: ['taxable-income'] },
    'Std 11 Linear': { gradient: ['straight-line'], graphing: ['straight-line'], models: ['straight-line'], variation: ['direct-variation'] },
    'Std 11 Managing': { prices: ['gst'], terms: ['on-terms'], vehicle: NONE, bills: NONE, budgets: NONE },
    'Std 11 Measurement': { units: NONE, area: NONE, surface: ['solids-area'], volume: ['solids-volume'], trapezoidal: ['trapezoidal'] },
    'Std 11 Networks': { terms: ['spanning-tree'], shortest: NONE, spanning: ['spanning-tree'] },
    'Std 11 Time': { elapsed: NONE, location: ['longitude-time'], zones: NONE },
    'Std 1 Bivariate': { variables: NONE, scatter: NONE, fit: ['straight-line'] },
    'Std 2 Bivariate': { scatter: NONE, pearson: ['pearson'], regression: ['straight-line'] },
    'Std 1 Algebra': { simultaneous: NONE, breakeven: ['break-even'], practical: NONE },
    'Std 2 Algebra': { simultaneous: NONE, exponential: NONE, quadratic: ['axis-midpoint'], reciprocal: ['inverse-variation'] },
    'Std 1 Ratios': { ratio: NONE, scale: NONE, rates: NONE, speed: ['rate-conversions'] },
    'Std 2 Ratios': { ratio: NONE, scale: ['trapezoidal', 'rainfall'], rates: NONE, speed: ['rate-conversions', 'rainfall'] },
    'Std 2 Flow': { terms: ['network-flow'], maximum: ['network-flow'], capacity: NONE },
    'Std 2 Critical Path': { project: NONE, starts: ['critical-path'], critical: ['critical-path'] },
    'Std 1 Investment': { simple: ['simple-interest'], compound: ['compound-interest'], compare: ['simple-interest', 'compound-interest'] },
    'Std 1 Loans': { straight: ['salvage'], declining: ['salvage'], loans: ['loan-table'], cards: NONE },
    'Std 2 Investment': { interest: ['simple-interest', 'compound-interest'], shares: ['dividend-yield'], depreciation: ['salvage'], loans: ['loan-table'], cards: NONE },
    'Std 2 Annuities': { model: ['annuity-table'], factors: ['interest-factors'], decide: ['interest-factors'] },
    'Std 1 Triangles': { pythagoras: ['pythagoras'], trig: ['sohcahtoa', 'finding-an-angle'], practical: ['bearings'] },
    'Std 2 Trigonometry': { right: ['sohcahtoa', 'finding-an-angle'], sine: ['sine-rule'], cosine: ['cosine-rule'], area: ['triangle-area-rule'], bearings: ['bearings'] },
    'Std 1 Probability': { simple: ['probability', 'complementary'], 'two-stage': ['probability'], frequency: ['frequency-chance'] },
    'Std 2 Probability': { multistage: ['multistage-chance', 'complementary'], tables: ['probability'], frequency: ['frequency-chance'] },
    'Std 2 Normal Distribution': { features: NONE, z: ['z-score'], rule: ['normal-rule'] },
    'Adv 11 Functions': { indices: ['index-rules'], quadratics: ['discriminant'], functions: NONE, lines: ['lines-adv'], curves: ['discriminant'], circles: ['circle-eq'], types: NONE, models: ['direct-variation', 'inverse-variation'] },
    'Adv 11 Trigonometry': { exact: ['exact-values', 'sohcahtoa'], any: ['exact-values'], rules: ['sine-rule', 'cosine-rule', 'triangle-area-rule'], radians: ['radians'], graphs: NONE },
    'Adv 11 Identities': { identities: ['trig-identities'], prove: ['trig-identities'], equations: ['exact-values', 'trig-identities'] },
    'Adv 11 Differentiation': { principles: ['first-principles'], rules: ['diff-rules'], tangents: ['tangent-normal', 'diff-rules'], stationary: ['diff-rules'], motion: ['diff-rules'] },
    'Adv 11 Logarithms': { laws: ['log-laws'], equations: ['log-laws'], 'exp-graphs': NONE, 'log-graphs': NONE },
    'Adv 11 Transformations': { moves: ['transform-rules'], dilations: ['transform-rules'], combined: ['transform-rules'], circles: ['circle-eq'] },
    'Adv 11 Probability': { sets: ['addition-rule'], conditional: ['addition-rule'], random: NONE, summary: ['mean', 'std-dev', 'outliers'] },
    'Adv 12 Waves and Scales': { waves: ['wave-rules'], solve: ['wave-rules'], periodic: ['wave-rules'], scales: ['log-laws'] },
    'Adv 12 Series': { sigma: ['arith-series'], arithmetic: ['arith-series'], geometric: ['geo-series'], limits: ['geo-series'] },
    'Adv 12 Differentiation': { exponential: ['diff-more', 'diff-rules'], logarithmic: ['diff-more', 'diff-rules'], trig: ['diff-more', 'diff-rules'], mixed: ['diff-more', 'diff-rules'] },
    'Adv 12 Integration': { primitives: ['integral-rules'], definite: ['integral-rules'], functions: ['integral-more'], areas: ['integral-rules', 'integral-more'] },
    'Adv 12 Calculus Applications': { concavity: ['second-derivative'], optimise: ['second-derivative'], rates: ['growth-decay'], motion: ['calculus-motion'] },
    'Adv 12 Random Variables': { discrete: ['discrete-rv'], continuous: ['continuous-rv'], normal: ['z-score'] },
    'Adv 12 Finance': { compound: ['compound-interest'], annuities: ['geo-series'], loans: ['geo-series'] },
    'Ext 11 Functions': { graphs: ['graph-links'], inverse: ['inverse-rules'], parametric: ['parametric-rules'], inequalities: ['inequality-rules'] },
    'Ext 11 Polynomials': { graphs: ['poly-theorems'], theorems: ['poly-theorems'], zeroes: ['zero-sums'] },
    'Ext 11 Trigonometry': { space: ['sine-rule', 'cosine-rule'], compound: ['compound-angles', 'double-angles'], equations: ['double-angles', 'auxiliary-angle'] },
    'Ext 11 Counting': { factorial: ['counting-rules'], permutations: ['counting-rules'], combinations: ['counting-rules'], probability: ['counting-rules'] },
    'Ext 11 Binomial Theorem': { expand: ['binomial-theorem'], term: ['binomial-theorem'], identities: ['binomial-theorem'] },
    'Ext 12 Proof by Induction': { sums: ['induction-steps'], multiples: ['induction-steps'], errors: ['induction-steps'] },
    'Ext 12 Vectors': { notation: ['vector-rules'], combine: ['vector-rules'], scalar: ['scalar-product'], motion: ['projectile-vectors'] },
    'Ext 12 Inverse Trigonometry': { values: ['inverse-trig-ranges'], graphs: ['inverse-trig-ranges'], compose: ['inverse-trig-ranges'] },
    'Ext 12 Calculus Skills': { derivatives: ['inverse-trig-calculus'], substitution: ['substitution-rule'], inverse: ['inverse-trig-calculus'], squares: ['squares-trig'] },
    'Ext 12 Applications of Calculus': { multiplicity: ['multiplicity-rule'], rates: ['chain-rates'], volumes: ['volume-revolution'], equations: ['separable-rule'] },
    'Ext 12 Binomial Distribution': { binomial: ['binomial-distribution'], sampling: ['sample-mean-rule'], clt: ['sample-mean-rule'] },
    'Multiplication and Division': { groups: NONE, facts: NONE, divide: NONE, multiply: NONE, 'decimals-x': NONE, 'order-ops': NONE },
};

/**
 * The cards one question needs: its topic's entry for its sub-op. A question with no
 * sub-op key (or an unknown one) needs none.
 */
export function formulaIdsFor(question) {
    const byOp = SUB_OP_FORMULAS[question?.topic];
    return (byOp && question.subOp && byOp[question.subOp]) || NONE;
}

/**
 * The formula cards a set needs: the union of its questions' cards, in catalogue order.
 * Returns card objects `{ id, name, topic, formulas, hint? }`.
 */
export function formulaCardsFor(questions) {
    const needed = new Set();
    for (const q of questions || []) for (const id of formulaIdsFor(q)) needed.add(id);
    return CARD_ORDER.filter(id => needed.has(id)).map(id => ({ id, ...FORMULA_CARDS[id] }));
}
