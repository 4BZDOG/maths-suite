// =============================================================
// core/acara.js — Australian Curriculum: Mathematics v9.0 codes, and their
// mapping to the NESA focus-area codes in core/outcomes.js.
//
// Descriptor wording is ACARA v9.0 (Years 7–10). The opening words of all 101
// descriptors were checked against the QCAA content description sequence for
// v9.0 (qcaa.qld.edu.au, ac9_maths_yr7-10_cd_sequence.pdf), which also gives
// the counts 30 / 27 / 23 / 21. Proficiency strands were removed in v9.0 and
// embedded in the content descriptions (ACARA, "ac9 maths summary changes"),
// so MAO-WM-01 has no coded equivalent here (see NESA_TO_AC below).
//
// The NESA → AC mapping is at focus-area level. It was checked against the
// descriptor wording, and the corrections are listed in the PR and noted on
// each entry that changed.
// =============================================================

/** Descriptor wording and year, keyed by ACARA v9.0 code. */
export const AC_DESCRIPTORS = {
    // Year 7
    AC9M7N01:   { year: 7, strand: 'Number', text: `describe the relationship between perfect square numbers and square roots, and use squares of numbers and square roots of perfect square numbers to solve problems` },
    AC9M7N02:   { year: 7, strand: 'Number', text: `represent natural numbers as products of powers of prime numbers using exponent notation` },
    AC9M7N03:   { year: 7, strand: 'Number', text: `represent natural numbers in expanded notation using place value and powers of 10` },
    AC9M7N04:   { year: 7, strand: 'Number', text: `find equivalent representations of rational numbers and represent rational numbers on a number line` },
    AC9M7N05:   { year: 7, strand: 'Number', text: `round decimals to a given accuracy appropriate to the context and use appropriate rounding and estimation to check the reasonableness of solutions` },
    AC9M7N06:   { year: 7, strand: 'Number', text: `use the 4 operations with positive rational numbers including fractions, decimals and percentages to solve problems using efficient calculation strategies` },
    AC9M7N07:   { year: 7, strand: 'Number', text: `compare, order and solve problems involving addition and subtraction of integers` },
    AC9M7N08:   { year: 7, strand: 'Number', text: `recognise, represent and solve problems involving ratios` },
    AC9M7N09:   { year: 7, strand: 'Number', text: `use mathematical modelling to solve practical problems, involving rational numbers and percentages, including financial contexts; formulate problems, choosing representations and efficient calculation strategies, using digital tools as appropriate; interpret and communicate solutions in terms of the situation, justifying choices made about the representation` },
    AC9M7A01:   { year: 7, strand: 'Algebra', text: `recognise and use variables to represent everyday formulas algebraically and substitute values into formulas to determine an unknown` },
    AC9M7A02:   { year: 7, strand: 'Algebra', text: `formulate algebraic expressions using constants, variables, operations and brackets` },
    AC9M7A03:   { year: 7, strand: 'Algebra', text: `solve one-variable linear equations with natural number solutions; verify the solution by substitution` },
    AC9M7A04:   { year: 7, strand: 'Algebra', text: `describe relationships between variables represented in graphs of functions from authentic data` },
    AC9M7A05:   { year: 7, strand: 'Algebra', text: `generate tables of values from visually growing patterns or the rule of a function; describe and plot these relationships on the Cartesian plane` },
    AC9M7A06:   { year: 7, strand: 'Algebra', text: `manipulate formulas involving several variables using digital tools, and describe the effect of systematic variation in the values of the variables` },
    AC9M7M01:   { year: 7, strand: 'Measurement', text: `solve problems involving the area of triangles and parallelograms using established formulas and appropriate units` },
    AC9M7M02:   { year: 7, strand: 'Measurement', text: `solve problems involving the volume of right prisms including rectangular and triangular prisms, using established formulas and appropriate units` },
    AC9M7M03:   { year: 7, strand: 'Measurement', text: `describe the relationship between π and the features of circles including the circumference, radius and diameter` },
    AC9M7M04:   { year: 7, strand: 'Measurement', text: `identify corresponding, alternate and co-interior relationships between angles formed when parallel lines are crossed by a transversal; use them to solve problems and explain reasons` },
    AC9M7M05:   { year: 7, strand: 'Measurement', text: `demonstrate that the interior angle sum of a triangle in the plane is 180° and apply this to determine the interior angle sum of other shapes and the size of unknown angles` },
    AC9M7M06:   { year: 7, strand: 'Measurement', text: `use mathematical modelling to solve practical problems involving ratios; formulate problems, interpret and communicate solutions in terms of the situation, justifying choices made about the representation` },
    AC9M7SP01:  { year: 7, strand: 'Space', text: `represent objects in 2 dimensions; discuss and reason about the advantages and disadvantages of different representations` },
    AC9M7SP02:  { year: 7, strand: 'Space', text: `classify triangles, quadrilaterals and other polygons according to their side and angle properties; identify and reason about relationships` },
    AC9M7SP03:  { year: 7, strand: 'Space', text: `describe transformations of a set of points using coordinates in the Cartesian plane, translations and reflections on an axis, and rotations about a given point` },
    AC9M7SP04:  { year: 7, strand: 'Space', text: `design and create algorithms involving a sequence of steps and decisions that will sort and classify sets of shapes according to their attributes, and describe how the algorithms work` },
    AC9M7ST01:  { year: 7, strand: 'Statistics', text: `acquire data sets for discrete and continuous numerical variables and calculate the range, median, mean and mode; make and justify decisions about which measures of central tendency provide useful insights into the nature of the distribution of data` },
    AC9M7ST02:  { year: 7, strand: 'Statistics', text: `create different types of numerical data displays including stem-and-leaf plots using software where appropriate; describe and compare the distribution of data, commenting on the shape, centre and spread including outliers and determining the range, median, mean and mode` },
    AC9M7ST03:  { year: 7, strand: 'Statistics', text: `plan and conduct statistical investigations involving data for discrete and continuous numerical variables; analyse and interpret distributions of data and report findings in terms of shape and summary statistics` },
    AC9M7P01:   { year: 7, strand: 'Probability', text: `identify the sample space for single-stage events; assign probabilities to the outcomes of these events and predict relative frequencies for related events` },
    AC9M7P02:   { year: 7, strand: 'Probability', text: `conduct repeated chance experiments and run simulations with a large number of trials using digital tools; compare predictions about outcomes with observed results, explaining the differences` },
    // Year 8
    AC9M8N01:   { year: 8, strand: 'Number', text: `recognise irrational numbers in applied contexts, including square roots and π` },
    AC9M8N02:   { year: 8, strand: 'Number', text: `establish and apply the exponent laws with positive integer exponents and the zero-exponent, using exponent notation with numbers` },
    AC9M8N03:   { year: 8, strand: 'Number', text: `recognise terminating and recurring decimals, using digital tools as appropriate` },
    AC9M8N04:   { year: 8, strand: 'Number', text: `use the 4 operations with integers and with rational numbers, choosing and using efficient strategies and digital tools where appropriate` },
    AC9M8N05:   { year: 8, strand: 'Number', text: `use mathematical modelling to solve practical problems involving rational numbers and percentages, including financial contexts; formulate problems, choosing efficient calculation strategies and using digital tools where appropriate; interpret and communicate solutions in terms of the situation, reviewing the appropriateness of the model` },
    AC9M8A01:   { year: 8, strand: 'Algebra', text: `create, expand, factorise, rearrange and simplify linear expressions, applying the associative, commutative, identity, distributive and inverse properties` },
    AC9M8A02:   { year: 8, strand: 'Algebra', text: `graph linear relations on the Cartesian plane using digital tools where appropriate; solve linear equations and one-variable inequalities using graphical and algebraic techniques; verify solutions by substitution` },
    AC9M8A03:   { year: 8, strand: 'Algebra', text: `use mathematical modelling to solve applied problems involving linear relations, including financial contexts; formulate problems with linear functions, choosing a representation; interpret and communicate solutions in terms of the situation, reviewing the appropriateness of the model` },
    AC9M8A04:   { year: 8, strand: 'Algebra', text: `experiment with linear functions and relations using digital tools, making and testing conjectures and generalising emerging patterns` },
    AC9M8M01:   { year: 8, strand: 'Measurement', text: `solve problems involving the area and perimeter of irregular and composite shapes using appropriate units` },
    AC9M8M02:   { year: 8, strand: 'Measurement', text: `solve problems involving the volume and capacity of right prisms using appropriate units` },
    AC9M8M03:   { year: 8, strand: 'Measurement', text: `solve problems involving the circumference and area of a circle using formulas and appropriate units` },
    AC9M8M04:   { year: 8, strand: 'Measurement', text: `solve problems involving duration, including using 12- and 24-hour time across multiple time zones` },
    AC9M8M05:   { year: 8, strand: 'Measurement', text: `recognise and use rates to solve problems involving the comparison of 2 related quantities of different units of measure` },
    AC9M8M06:   { year: 8, strand: 'Measurement', text: `use Pythagoras' theorem to solve problems involving the side lengths of right-angled triangles` },
    AC9M8M07:   { year: 8, strand: 'Measurement', text: `use mathematical modelling to solve practical problems involving ratios and rates, including financial contexts; formulate problems; interpret and communicate solutions in terms of the situation, reviewing the appropriateness of the model` },
    AC9M8SP01:  { year: 8, strand: 'Space', text: `identify the conditions for congruence and similarity of triangles and explain the conditions for other sets of common shapes to be congruent or similar, including those formed by transformations` },
    AC9M8SP02:  { year: 8, strand: 'Space', text: `establish properties of quadrilaterals using congruent triangles and angle properties, and solve related problems explaining reasoning` },
    AC9M8SP03:  { year: 8, strand: 'Space', text: `describe the position and location of objects in 3 dimensions in different ways, including using a three-dimensional coordinate system with the use of dynamic geometric software and other digital tools` },
    AC9M8SP04:  { year: 8, strand: 'Space', text: `design, create and test algorithms involving a sequence of steps and decisions that identify congruency or similarity of shapes, and describe how the algorithm works` },
    AC9M8ST01:  { year: 8, strand: 'Statistics', text: `investigate techniques for data collection including census, sampling, experiment and observation, and explain the practicalities and implications of obtaining data through these techniques` },
    AC9M8ST02:  { year: 8, strand: 'Statistics', text: `analyse and report on the distribution of data from primary and secondary sources using random and non-random sampling techniques to select and study samples` },
    AC9M8ST03:  { year: 8, strand: 'Statistics', text: `compare variations in distributions and proportions obtained from random samples of the same size drawn from a population and recognise the effect of sample size on this variation` },
    AC9M8ST04:  { year: 8, strand: 'Statistics', text: `plan and conduct statistical investigations involving samples of a population; use ethical and fair methods to make inferences about the population and report findings, acknowledging uncertainty` },
    AC9M8P01:   { year: 8, strand: 'Probability', text: `recognise that complementary events have a combined probability of one; use this relationship to calculate probabilities in applied contexts` },
    AC9M8P02:   { year: 8, strand: 'Probability', text: `determine all possible combinations for 2 events, using two-way tables, tree diagrams and Venn diagrams, and use these to determine probabilities of specific outcomes in practical situations` },
    AC9M8P03:   { year: 8, strand: 'Probability', text: `conduct repeated chance experiments and simulations, using digital tools to determine probabilities for compound events, and describe results` },
    // Year 9
    AC9M9N01:   { year: 9, strand: 'Number', text: `recognise that the real number system includes the rational numbers and the irrational numbers, and solve problems involving real numbers using digital tools` },
    AC9M9A01:   { year: 9, strand: 'Algebra', text: `apply the exponent laws to numerical expressions with integer exponents and extend to variables` },
    AC9M9A02:   { year: 9, strand: 'Algebra', text: `simplify algebraic expressions, expand binomial products and factorise monic quadratic expressions` },
    AC9M9A03:   { year: 9, strand: 'Algebra', text: `find the gradient of a line segment, the midpoint of the line interval and the distance between 2 distinct points on the Cartesian plane` },
    AC9M9A04:   { year: 9, strand: 'Algebra', text: `identify and graph quadratic functions, solve quadratic equations graphically and numerically, and solve monic quadratic equations with integer roots algebraically, using graphing software and digital tools as appropriate` },
    AC9M9A05:   { year: 9, strand: 'Algebra', text: `use mathematical modelling to solve applied problems involving change including financial contexts; formulate problems, choosing to use either linear or quadratic functions; interpret solutions in terms of the situation; evaluate the model and report methods and findings` },
    AC9M9A06:   { year: 9, strand: 'Algebra', text: `experiment with the effects of the variation of parameters on graphs of related functions, using digital tools, making connections between graphical and algebraic representations, and generalising emerging patterns` },
    AC9M9M01:   { year: 9, strand: 'Measurement', text: `solve problems involving the volume and surface area of right prisms and cylinders using appropriate units` },
    AC9M9M02:   { year: 9, strand: 'Measurement', text: `solve problems involving very small and very large measurements, time scales and intervals expressed in scientific notation` },
    AC9M9M03:   { year: 9, strand: 'Measurement', text: `solve spatial problems, applying angle properties, scale, similarity, Pythagoras' theorem and trigonometry in right-angled triangles` },
    AC9M9M04:   { year: 9, strand: 'Measurement', text: `calculate and interpret absolute, relative and percentage errors in measurements, recognising that all measurements are estimates` },
    AC9M9M05:   { year: 9, strand: 'Measurement', text: `use mathematical modelling to solve practical problems involving direct proportion, rates, ratio and scale, including financial contexts; formulate the problems and interpret solutions in terms of the situation; evaluate the model and report methods and findings` },
    AC9M9SP01:  { year: 9, strand: 'Space', text: `recognise the constancy of the sine, cosine and tangent ratios for a given angle in right-angled triangles using properties of similarity` },
    AC9M9SP02:  { year: 9, strand: 'Space', text: `apply the enlargement transformation to shapes and objects using dynamic geometry software as appropriate; identify and explain aspects that remain the same and those that change` },
    AC9M9SP03:  { year: 9, strand: 'Space', text: `design, test and refine algorithms involving a sequence of steps and decisions based on geometric constructions and theorems; discuss and evaluate refinements` },
    AC9M9ST01:  { year: 9, strand: 'Statistics', text: `analyse reports of surveys in digital media and elsewhere for information on how data was obtained to estimate population means and medians` },
    AC9M9ST02:  { year: 9, strand: 'Statistics', text: `analyse how different sampling methods can affect the results of surveys and how choice of representation can be used to support a particular point of view` },
    AC9M9ST03:  { year: 9, strand: 'Statistics', text: `represent the distribution of multiple data sets for numerical variables using comparative representations; compare data distributions with consideration of centre, spread and shape, and the effect of outliers on these measures` },
    AC9M9ST04:  { year: 9, strand: 'Statistics', text: `choose appropriate forms of display or visualisation for a given type of data; justify selections and interpret displays for a given context` },
    AC9M9ST05:  { year: 9, strand: 'Statistics', text: `plan and conduct statistical investigations involving the collection and analysis of different kinds of data; report findings and discuss the strength of evidence to support any conclusions` },
    AC9M9P01:   { year: 9, strand: 'Probability', text: `list all outcomes for compound events both with and without replacement, using lists, tree diagrams, tables or arrays; assign probabilities to outcomes` },
    AC9M9P02:   { year: 9, strand: 'Probability', text: `calculate relative frequencies from given or collected data to estimate probabilities of events involving "and", inclusive "or" and exclusive "or"` },
    AC9M9P03:   { year: 9, strand: 'Probability', text: `design and conduct repeated chance experiments and simulations, using digital tools to compare probabilities of simple events to related compound events, and describe results` },
    // Year 10
    AC9M10N01:  { year: 10, strand: 'Number', text: `recognise the effect of using approximations of real numbers in repeated calculations and compare the results when using exact representations` },
    AC9M10A01:  { year: 10, strand: 'Algebra', text: `expand, factorise and simplify expressions and solve equations algebraically, applying exponent laws involving products, quotients and powers of variables, and the distributive property` },
    AC9M10A02:  { year: 10, strand: 'Algebra', text: `solve linear inequalities and simultaneous linear equations in 2 variables; interpret solutions graphically and communicate solutions in terms of the situation` },
    AC9M10A03:  { year: 10, strand: 'Algebra', text: `recognise the connection between algebraic and graphical representations of exponential relations and solve related exponential equations, using digital tools where appropriate` },
    AC9M10A04:  { year: 10, strand: 'Algebra', text: `use mathematical modelling to solve applied problems involving growth and decay, including financial contexts; formulate problems, choosing to apply linear, quadratic or exponential models; interpret solutions in terms of the situation; evaluate and modify models as necessary and report assumptions, methods and findings` },
    AC9M10A05:  { year: 10, strand: 'Algebra', text: `experiment with functions and relations using digital tools, making and testing conjectures and generalising emerging patterns` },
    AC9M10M01:  { year: 10, strand: 'Measurement', text: `solve problems involving the surface area and volume of composite objects using appropriate units` },
    AC9M10M02:  { year: 10, strand: 'Measurement', text: `interpret and use logarithmic scales in applied contexts involving small and large quantities and change` },
    AC9M10M03:  { year: 10, strand: 'Measurement', text: `solve practical problems applying Pythagoras' theorem and trigonometry of right-angled triangles, including problems involving direction and angles of elevation and depression` },
    AC9M10M04:  { year: 10, strand: 'Measurement', text: `identify the impact of measurement errors on the accuracy of results in practical contexts` },
    AC9M10M05:  { year: 10, strand: 'Measurement', text: `use mathematical modelling to solve practical problems involving proportion and scaling of objects; formulate problems and interpret solutions in terms of the situation; evaluate and modify models as necessary, and report assumptions, methods and findings` },
    AC9M10SP01: { year: 10, strand: 'Space', text: `apply deductive reasoning to proofs involving shapes in the plane and use theorems to solve spatial problems` },
    AC9M10SP02: { year: 10, strand: 'Space', text: `interpret networks and network diagrams used to represent relationships in practical situations and describe connectedness` },
    AC9M10SP03: { year: 10, strand: 'Space', text: `design, test and refine solutions to spatial problems using algorithms and digital tools; communicate and justify solutions` },
    AC9M10ST01: { year: 10, strand: 'Statistics', text: `analyse claims, inferences and conclusions of statistical reports in the media, including ethical considerations and identification of potential sources of bias` },
    AC9M10ST02: { year: 10, strand: 'Statistics', text: `compare data distributions for continuous numerical variables using appropriate data displays including boxplots; discuss the shapes of these distributions in terms of centre, spread, shape and outliers in the context of the data` },
    AC9M10ST03: { year: 10, strand: 'Statistics', text: `construct scatterplots and comment on the association between the 2 numerical variables in terms of strength, direction and linearity` },
    AC9M10ST04: { year: 10, strand: 'Statistics', text: `construct two-way tables and discuss possible relationship between categorical variables` },
    AC9M10ST05: { year: 10, strand: 'Statistics', text: `plan and conduct statistical investigations of situations that involve bivariate data; evaluate and report findings with consideration of limitations of any inferences` },
    AC9M10P01:  { year: 10, strand: 'Probability', text: `use the language of "if … then", "given", "of", "knowing that" to describe and interpret situations involving conditional probability` },
    AC9M10P02:  { year: 10, strand: 'Probability', text: `design and conduct repeated chance experiments and simulations using digital tools to model conditional probability and interpret results` },
};

/**
 * NESA focus-area code → ACARA v9.0 codes that teach the same content.
 * An empty list means there is no coded AC equivalent.
 *
 * Stage 4 corrections to the first draft:
 *  - MAO-WM-01: v9.0 removed the proficiency strands, so there are no coded
 *    "Proficiencies". The processes sit in the content descriptors (mathematical
 *    modelling, computational thinking, statistical investigation, probability
 *    experiments and simulations), so this is left uncoded.
 *  - FRC: AC9M8N01 (irrational numbers, square roots, π) moves to IND. AC9M7N03
 *    is about natural numbers, so it is removed.
 *  - IND: gains AC9M8N01 (roots and π).
 *  - ALG: gains AC9M7A06 (formula manipulation), moved from LIN.
 *  - LIN: loses AC9M7A06 (moved to ALG) and AC9M7SP03 (transformations; NESA
 *    Stage 4 has no transformations outcome).
 *  - GEO: loses AC9M7SP01 (representing 2D objects; not a property of figures).
 *  - DAT-C-01: keeps only AC9M7ST02. AC9M8ST01 (data collection) and AC9M7ST03
 *    (planning investigations) are processes, not classifying and displaying data.
 *  - DAT-C-02: loses AC9M8ST03 and AC9M8ST04 (sampling variation and inference
 *    are beyond Stage 4).
 *  - RAT: keeps AC9M7A04 with a caveat. The descriptor says "authentic data", not
 *    distance–time graphs.
 *
 * Stage 5 corrections to the first draft:
 *  - RAT-P-01: loses AC9M10A05 (general function experimentation).
 *  - RAT-P-02: loses AC9M7A04 (a Year 7 descriptor).
 *
 * Cross-year: MA4-VOL-C-01 includes AC9M9M01 (Year 9, cylinders), because NESA
 * covers cylinders in Stage 4. MA5-FIN-C-01 includes AC9M7N09 (Year 7 financial
 * modelling), which Stage 5 financial maths builds on.
 * Not mapped: AC9M8M04 (time across time zones) has no NESA outcome in Stage 4
 * (the Time topic carries no outcome code), and AC9M7SP04, AC9M8SP03, AC9M8SP04
 * and AC9M9SP03 have no NESA equivalent.
 */
export const NESA_TO_AC = {
    // ---- Stage 4 (Years 7–8) ----
    'MAO-WM-01':    [],
    'MA4-INT-C-01': ['AC9M7N07', 'AC9M8N04'],
    'MA4-FRC-C-01': ['AC9M7N04', 'AC9M7N05', 'AC9M7N06', 'AC9M8N03', 'AC9M8N04', 'AC9M7N09', 'AC9M8N05'],
    'MA4-RAT-C-01': ['AC9M7N08', 'AC9M7M06', 'AC9M7A04', 'AC9M8M05', 'AC9M8M07'],
    'MA4-ALG-C-01': ['AC9M7A01', 'AC9M7A02', 'AC9M7A06', 'AC9M8A01'],
    'MA4-IND-C-01': ['AC9M7N01', 'AC9M7N02', 'AC9M8N01', 'AC9M8N02'],
    'MA4-EQU-C-01': ['AC9M7A03', 'AC9M8A02'],
    'MA4-LIN-C-01': ['AC9M7A04', 'AC9M7A05', 'AC9M8A02', 'AC9M8A03', 'AC9M8A04'],
    'MA4-LEN-C-01': ['AC9M7M03', 'AC9M8M01', 'AC9M8M03'],
    'MA4-PYT-C-01': ['AC9M8M06'],
    'MA4-ARE-C-01': ['AC9M7M01', 'AC9M8M01', 'AC9M8M03'],
    'MA4-VOL-C-01': ['AC9M7M02', 'AC9M8M02', 'AC9M9M01'],
    'MA4-ANG-C-01': ['AC9M7M04', 'AC9M7M05'],
    'MA4-GEO-C-01': ['AC9M7SP02', 'AC9M8SP02'],
    'MA4-DAT-C-01': ['AC9M7ST02'],
    'MA4-DAT-C-02': ['AC9M7ST01', 'AC9M7ST02', 'AC9M8ST02'],
    'MA4-PRO-C-01': ['AC9M7P01', 'AC9M7P02', 'AC9M8P01'],

    // ---- Stage 5 (Years 9–10): Core and Path ----
    'MA5-FIN-C-01': ['AC9M7N09', 'AC9M8N05', 'AC9M8A03', 'AC9M9A05'],
    'MA5-FIN-C-02': ['AC9M10A04'],
    'MA5-ALG-C-01': ['AC9M9A02', 'AC9M10A01'],
    'MA5-ALG-P-01': ['AC9M9A02', 'AC9M10A01'],
    'MA5-ALG-P-02': ['AC9M10A01'],
    'MA5-IND-C-01': ['AC9M8N02', 'AC9M9A01'],
    'MA5-IND-P-01': ['AC9M9A01', 'AC9M10A01'],
    'MA5-IND-P-02': ['AC9M9N01', 'AC9M10N01'],
    'MA5-EQU-C-01': ['AC9M8A02', 'AC9M10A01'],
    'MA5-EQU-P-01': ['AC9M8A02', 'AC9M9A04', 'AC9M10A02'],
    'MA5-EQU-P-02': ['AC9M10A01', 'AC9M10A02'],
    'MA5-RAT-P-01': ['AC9M9M05', 'AC9M10M05'],
    'MA5-RAT-P-02': ['AC9M9A05', 'AC9M10A04'],
    'MA5-LIN-C-01': ['AC9M8A02', 'AC9M9A03'],
    'MA5-LIN-C-02': ['AC9M8A02', 'AC9M8A03', 'AC9M8A04', 'AC9M9A06'],
    'MA5-LIN-P-01': ['AC9M9A03', 'AC9M9A06', 'AC9M10A05'],
    'MA5-NLI-C-01': ['AC9M9A04', 'AC9M9A05', 'AC9M10A03', 'AC9M10A04'],
    'MA5-NLI-C-02': ['AC9M9A04', 'AC9M9A06', 'AC9M10A03'],
    'MA5-NLI-P-01': ['AC9M9A06', 'AC9M10A05'],
    'MA5-FNC-P-01': ['AC9M10A02', 'AC9M10A05'],
    'MA5-LOG-P-01': ['AC9M10M02'],
    'MA5-POL-P-01': [],
    'MA5-MAG-C-01': ['AC9M9M02', 'AC9M9M04', 'AC9M10N01', 'AC9M10M04'],
    'MA5-TRG-C-01': ['AC9M9SP01', 'AC9M9M03'],
    'MA5-TRG-C-02': ['AC9M10M03'],
    'MA5-TRG-P-01': ['AC9M10M03'],
    'MA5-TRG-P-02': [],
    'MA5-ARE-C-01': ['AC9M9M01', 'AC9M10M01'],
    'MA5-ARE-P-01': ['AC9M10M01'],
    'MA5-VOL-C-01': ['AC9M9M01', 'AC9M10M01'],
    'MA5-VOL-P-01': ['AC9M10M01'],
    'MA5-GEO-C-01': ['AC9M8SP01', 'AC9M9M03', 'AC9M9SP02', 'AC9M10M05'],
    'MA5-GEO-P-01': ['AC9M8SP01', 'AC9M8SP02', 'AC9M10SP01'],
    'MA5-GEO-P-02': ['AC9M10SP01'],
    'MA5-CIR-P-01': ['AC9M10SP01'],
    'MA5-NET-P-01': ['AC9M10SP02'],
    'MA5-DAT-C-01': ['AC9M9ST01', 'AC9M9ST02', 'AC9M9ST03', 'AC9M9ST04', 'AC9M10ST01', 'AC9M10ST02'],
    'MA5-DAT-C-02': ['AC9M10ST03', 'AC9M10ST04', 'AC9M10ST05'],
    'MA5-DAT-P-01': ['AC9M9ST05', 'AC9M10ST05'],
    'MA5-PRO-C-01': ['AC9M8P02', 'AC9M8P03', 'AC9M9P01', 'AC9M9P02', 'AC9M9P03'],
    'MA5-PRO-P-01': ['AC9M8P02', 'AC9M9P02', 'AC9M10P01', 'AC9M10P02'],
    // Stages 1 to 3 (Years 1–6): uncoded until the Year 1–6 AC v9.0 descriptors are
    // added to AC_DESCRIPTORS, with the first generator for those stages.
    'MA1-RWN-01': [], 'MA1-RWN-02': [], 'MA1-CSQ-01': [], 'MA1-FG-01': [], 'MA1-GM-01': [],
    'MA1-GM-02': [], 'MA1-GM-03': [], 'MA1-2DS-01': [], 'MA1-2DS-02': [], 'MA1-3DS-01': [],
    'MA1-3DS-02': [], 'MA1-NSM-01': [], 'MA1-NSM-02': [], 'MA1-DATA-01': [], 'MA1-DATA-02': [],
    'MA1-CHAN-01': [],
    'MA2-RN-01': [], 'MA2-RN-02': [], 'MA2-AR-01': [], 'MA2-AR-02': [], 'MA2-MR-01': [],
    'MA2-MR-02': [], 'MA2-PF-01': [], 'MA2-GM-01': [], 'MA2-GM-02': [], 'MA2-GM-03': [],
    'MA2-2DS-01': [], 'MA2-2DS-02': [], 'MA2-2DS-03': [], 'MA2-3DS-01': [], 'MA2-3DS-02': [],
    'MA2-NSM-01': [], 'MA2-NSM-02': [], 'MA2-DATA-01': [], 'MA2-DATA-02': [], 'MA2-CHAN-01': [],
    'MA3-RN-01': [], 'MA3-RN-02': [], 'MA3-RN-03': [], 'MA3-AR-01': [], 'MA3-MR-01': [],
    'MA3-MR-02': [], 'MA3-RQF-01': [], 'MA3-RQF-02': [], 'MA3-GM-01': [], 'MA3-GM-02': [],
    'MA3-GM-03': [], 'MA3-2DS-01': [], 'MA3-2DS-02': [], 'MA3-2DS-03': [], 'MA3-3DS-01': [],
    'MA3-3DS-02': [], 'MA3-NSM-01': [], 'MA3-NSM-02': [], 'MA3-DATA-01': [], 'MA3-DATA-02': [],
    'MA3-CHAN-01': [],
    // Stage 6: the Australian Curriculum senior subjects are not mapped.
    'MST-11-01': [], 'MST-11-02': [], 'MST-11-03': [], 'MST-11-04': [], 'MST-11-05': [], 'MST-11-06': [],
    'MST-11-07': [], 'MST-11-08': [], 'MST-12-S1-01': [], 'MST-12-S1-02': [], 'MST-12-S1-03': [], 'MST-12-S1-04': [],
    'MST-12-S1-05': [], 'MST-12-S1-06': [], 'MST-12-S1-07': [], 'MST-12-S2-01': [], 'MST-12-S2-02': [], 'MST-12-S2-03': [],
    'MST-12-S2-04': [], 'MST-12-S2-05': [], 'MST-12-S2-06': [], 'MST-12-S2-07': [], 'MST-12-S2-08': [], 'MST-12-S2-09': [],
    'MST-12-S2-10': [], 'MAV-11-01': [], 'MAV-11-02': [], 'MAV-11-03': [], 'MAV-11-04': [], 'MAV-11-05': [],
    'MAV-11-06': [], 'MAV-11-07': [], 'MAV-11-08': [], 'MAV-11-09': [], 'MAV-11-10': [], 'MAV-12-01': [],
    'MAV-12-02': [], 'MAV-12-03': [], 'MAV-12-04': [], 'MAV-12-05': [], 'MAV-12-06': [], 'MAV-12-07': [],
    'MAV-12-08': [], 'ME1-11-01': [], 'ME1-11-02': [], 'ME1-11-03': [], 'ME1-11-04': [], 'ME1-11-05': [],
    'ME1-12-01': [], 'ME1-12-02': [], 'ME1-12-03': [], 'ME1-12-04': [], 'ME1-12-05': [], 'ME1-12-06': [],
    'ME2-12-01': [], 'ME2-12-02': [], 'ME2-12-03': [], 'ME2-12-04': [], 'ME2-12-05': [], 'N6-1.1': [],
    'N6-1.2': [], 'N6-1.3': [], 'N6-2.1': [], 'N6-2.2': [], 'N6-2.3': [], 'N6-2.4': [],
    'N6-2.5': [], 'N6-2.6': [], 'N6-3.1': [], 'N6-3.2': [], 'MA-LS-01': [], 'MA-LS-02': [],
    'MA-LS-03': [], 'MA-LS-04': [], 'MA-LS-05': [], 'MA-LS-06': [], 'MA-LS-07': [], 'MA-LS-08': [],
    'MA-LS-09': [], 'MA-LS-10': [], 'MA-LS-11': [], 'MA-LS-12': [], 'MA-LS-13': [], 'MA-LS-14': [],
    'MA-LS-15': [], 'MA-LS-16': [],
};

/** ACARA codes mapped to a NESA focus area, in mapping order ([] when uncoded). */
export function acCodesFor(nesaCode) {
    return NESA_TO_AC[nesaCode] ?? [];
}

/** Hover text for a list of AC codes: one "code: descriptor" line each. */
export function acTitleFor(codes) {
    return codes
        .map(c => `${c}: ${AC_DESCRIPTORS[c]?.text ?? ''}`)
        .join('\n');
}

/** Compact label for a list of AC codes, e.g. "AC9M7N04 AC9M7N05". */
export function acLabelFor(codes) {
    return codes.join(' ');
}
