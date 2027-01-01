// =============================================================
// generators/topics/index.js
// The topic registry: every topic the dispatcher can generate, in the
// order that ALL_SUBTOPICS (and so the topic plan's shuffle) uses.
//   category  the colour group of the sheet's topic pill
//   generate  (rng, diff, allowedOps, opts) => question or null
//   ops       { [sub-op key]: (rng, diff, ctx) => question or null }, one
//             entry per SUB_OPS key; ctx is { stage, includePath } plus the hint switches,
//             the same shape the exam variants take. The dispatcher calls these.
// Add a topic here, in SUB_OPS (generators/subOps.js) and in the
// friendly-name and outcome tables in core/.
// The order of the entries is part of a seed's output: append new
// topics at the end.
// =============================================================

import { genGeometry } from './measurement/geometryEngine.js';
import { genDecimals } from './number/decimals.js';
import { genFractions } from './number/fractions.js';
import { genIntegers } from './number/integers.js';
import { genPercentages } from './number/percentages.js';
import { genRatiosRates } from './number/ratiosRates.js';
import { genRounding } from './number/rounding.js';
import { genDataViz } from './statistics/dataViz.js';
import { genProbability } from './statistics/probability.js';
import { genStatistics } from './statistics/statistics.js';
import { genFinancial } from './finance/financial.js';
import { genArea } from './measurement/area.js';
import { genLength } from './measurement/length.js';
import { genProperties } from './measurement/properties.js';
import { genPythagoras } from './measurement/pythagoras.js';
import { genTime } from './measurement/time.js';
import { genTrigonometry } from './measurement/trigonometry.js';
import { genVolume } from './measurement/volume.js';
import { genAlgebra } from './algebra/algebra.js';
import { genAlgebraicIndices } from './algebra/algebraicIndices.js';
import { genEquations } from './algebra/equations.js';
import { genIndices } from './algebra/indices.js';
import { genLinear } from './algebra/linear.js';
import { genNonLinear } from './algebra/nonLinear.js';
import { genFunctions } from './path/functions.js';
import { genLogarithms } from './path/logarithms.js';
import { genNetworks } from './path/networks.js';
import { genPolynomials } from './path/polynomials.js';
import { genVariation } from './path/variation.js';
import { genWholeNumbers } from './primary/wholeNumbers.js';
import { genShapesArea } from './primary/shapesArea.js';
import { genLengthPerimeter } from './primary/lengthPerimeter.js';
import { genAddSubtract } from './primary/addSubtract.js';
import { genMultiplyDivide } from './primary/multiplyDivide.js';
import { genFractionsPrimary } from './primary/fractionsPrimary.js';
import { genDataPrimary } from './primary/dataPrimary.js';
import { genChancePrimary } from './primary/chancePrimary.js';
import { genTimeMass } from './primary/timeMass.js';
import { genShapes3D } from './primary/shapes3d.js';
import {
    genStd11Data, genStd11Earning, genStd11Formulas, genStd11Linear, genStd11Managing, genStd11Measurement, genStd11Networks, genStd11Time, genStd1Bivariate, genStd2Bivariate, genStd1Algebra, genStd2Algebra, genStd1Ratios, genStd2Ratios, genStd2Flow, genStd2CriticalPath, genStd1Investment, genStd1Loans, genStd2Investment, genStd2Annuities, genStd1Triangles, genStd2Trigonometry, genStd1Probability, genStd2Probability, genStd2NormalDistribution,
    genAdv11Functions, genAdv11Trigonometry, genAdv11Identities, genAdv11Differentiation, genAdv11Logarithms, genAdv11Transformations, genAdv11Probability,
    genAdv12WavesAndScales, genAdv12Series, genAdv12Differentiation, genAdv12Integration, genAdv12CalculusApplications, genAdv12RandomVariables, genAdv12Finance,
    genExt11Functions, genExt11Polynomials, genExt11Trigonometry, genExt11Counting, genExt11BinomialTheorem,
    genExt12ProofByInduction, genExt12Vectors, genExt12InverseTrigonometry, genExt12CalculusSkills, genExt12ApplicationsOfCalculus, genExt12BinomialDistribution,
    genExt2Proof, genExt2Vectors, genExt2ComplexNumbers, genExt2Integration, genExt2Mechanics,
} from './senior/index.js';
import { SUB_OPS } from '../subOps.js';

export const TOPICS = {
    'Integers': { category: 'Number', generate: genIntegers },
    'Decimals': { category: 'Number', generate: genDecimals },
    'Rounding': { category: 'Number', generate: genRounding },
    'Fractions': { category: 'Number', generate: genFractions },
    'Percentages': { category: 'Number', generate: genPercentages },
    'Algebra': { category: 'Algebra', generate: genAlgebra },
    'Geometry': { category: 'Geometry', generate: genGeometry },
    'Statistics': { category: 'Statistics', generate: genStatistics },
    'Financial Maths': { category: 'Financial Maths', generate: genFinancial },
    'Trigonometry': { category: 'Trigonometry', generate: genTrigonometry },
    'Non-linear Relationships': { category: 'Algebra', generate: genNonLinear },
    'Probability': { category: 'Probability', generate: genProbability },
    'Ratios & Rates': { category: 'Number', generate: genRatiosRates },
    'Indices': { category: 'Algebra', generate: genIndices },
    'Algebraic Indices': { category: 'Algebra', generate: genAlgebraicIndices },
    'Equations': { category: 'Algebra', generate: genEquations },
    'Linear Relationships': { category: 'Algebra', generate: genLinear },
    'Properties of Geometrical Figures': { category: 'Geometry', generate: genProperties },
    'Variation & Rates of Change': { category: 'Algebra', generate: genVariation },
    'Length': { category: 'Geometry', generate: genLength },
    'Area': { category: 'Geometry', generate: genArea },
    'Volume': { category: 'Geometry', generate: genVolume },
    'Time': { category: 'Geometry', generate: genTime },
    "Pythagoras' Theorem": { category: 'Geometry', generate: genPythagoras },
    'Data Classification and Visualisation': { category: 'Statistics', generate: genDataViz },
    'Networks': { category: 'Algebra', generate: genNetworks },
    'Polynomials': { category: 'Algebra', generate: genPolynomials },
    'Logarithms': { category: 'Algebra', generate: genLogarithms },
    'Functions': { category: 'Algebra', generate: genFunctions },
    // Primary stages (Stages 1 to 3)
    'Whole Numbers': { category: 'Number', generate: genWholeNumbers },
    'Shapes and Area': { category: 'Geometry', generate: genShapesArea },
    'Length and Perimeter': { category: 'Geometry', generate: genLengthPerimeter },
    'Addition and Subtraction': { category: 'Number', generate: genAddSubtract },
    'Multiplication and Division': { category: 'Number', generate: genMultiplyDivide },
    'Primary Fractions': { category: 'Number', generate: genFractionsPrimary },
    'Primary Data': { category: 'Statistics', generate: genDataPrimary },
    'Primary Chance': { category: 'Statistics', generate: genChancePrimary },
    'Primary Time and Mass': { category: 'Geometry', generate: genTimeMass },
    'Primary 3D Shapes': { category: 'Geometry', generate: genShapes3D },
    // Stage 6 (one topic per focus area)
    'Std 11 Formulas': { category: 'Algebra', generate: genStd11Formulas },
    'Std 11 Data': { category: 'Statistics', generate: genStd11Data },
    'Std 11 Earning': { category: 'Financial Maths', generate: genStd11Earning },
    'Std 11 Linear': { category: 'Algebra', generate: genStd11Linear },
    'Std 11 Managing': { category: 'Financial Maths', generate: genStd11Managing },
    'Std 11 Measurement': { category: 'Geometry', generate: genStd11Measurement },
    'Std 11 Networks': { category: 'Algebra', generate: genStd11Networks },
    'Std 11 Time': { category: 'Geometry', generate: genStd11Time },
    'Std 1 Bivariate': { category: 'Statistics', generate: genStd1Bivariate },
    'Std 2 Bivariate': { category: 'Statistics', generate: genStd2Bivariate },
    'Std 1 Algebra': { category: 'Algebra', generate: genStd1Algebra },
    'Std 2 Algebra': { category: 'Algebra', generate: genStd2Algebra },
    'Std 1 Ratios': { category: 'Number', generate: genStd1Ratios },
    'Std 2 Ratios': { category: 'Number', generate: genStd2Ratios },
    'Std 2 Flow': { category: 'Algebra', generate: genStd2Flow },
    'Std 2 Critical Path': { category: 'Algebra', generate: genStd2CriticalPath },
    'Std 1 Investment': { category: 'Number', generate: genStd1Investment },
    'Std 1 Loans': { category: 'Number', generate: genStd1Loans },
    'Std 2 Investment': { category: 'Number', generate: genStd2Investment },
    'Std 2 Annuities': { category: 'Number', generate: genStd2Annuities },
    'Std 1 Triangles': { category: 'Trigonometry', generate: genStd1Triangles },
    'Std 2 Trigonometry': { category: 'Trigonometry', generate: genStd2Trigonometry },
    'Std 1 Probability': { category: 'Statistics', generate: genStd1Probability },
    'Std 2 Probability': { category: 'Statistics', generate: genStd2Probability },
    'Std 2 Normal Distribution': { category: 'Statistics', generate: genStd2NormalDistribution },
    'Adv 11 Functions': { category: 'Algebra', generate: genAdv11Functions },
    'Adv 11 Trigonometry': { category: 'Trigonometry', generate: genAdv11Trigonometry },
    'Adv 11 Identities': { category: 'Trigonometry', generate: genAdv11Identities },
    'Adv 11 Differentiation': { category: 'Algebra', generate: genAdv11Differentiation },
    'Adv 11 Logarithms': { category: 'Algebra', generate: genAdv11Logarithms },
    'Adv 11 Transformations': { category: 'Algebra', generate: genAdv11Transformations },
    'Adv 11 Probability': { category: 'Statistics', generate: genAdv11Probability },
    'Adv 12 Waves and Scales': { category: 'Trigonometry', generate: genAdv12WavesAndScales },
    'Adv 12 Series': { category: 'Algebra', generate: genAdv12Series },
    'Adv 12 Differentiation': { category: 'Algebra', generate: genAdv12Differentiation },
    'Adv 12 Integration': { category: 'Algebra', generate: genAdv12Integration },
    'Adv 12 Calculus Applications': { category: 'Algebra', generate: genAdv12CalculusApplications },
    'Adv 12 Random Variables': { category: 'Statistics', generate: genAdv12RandomVariables },
    'Adv 12 Finance': { category: 'Number', generate: genAdv12Finance },
    'Ext 11 Functions': { category: 'Algebra', generate: genExt11Functions },
    'Ext 11 Polynomials': { category: 'Algebra', generate: genExt11Polynomials },
    'Ext 11 Trigonometry': { category: 'Trigonometry', generate: genExt11Trigonometry },
    'Ext 11 Counting': { category: 'Probability', generate: genExt11Counting },
    'Ext 11 Binomial Theorem': { category: 'Algebra', generate: genExt11BinomialTheorem },
    'Ext 12 Proof by Induction': { category: 'Algebra', generate: genExt12ProofByInduction },
    'Ext 12 Vectors': { category: 'Trigonometry', generate: genExt12Vectors },
    'Ext 12 Inverse Trigonometry': { category: 'Trigonometry', generate: genExt12InverseTrigonometry },
    'Ext 12 Calculus Skills': { category: 'Algebra', generate: genExt12CalculusSkills },
    'Ext 12 Applications of Calculus': { category: 'Algebra', generate: genExt12ApplicationsOfCalculus },
    'Ext 12 Binomial Distribution': { category: 'Probability', generate: genExt12BinomialDistribution },
    'Ext 2 Proof': { category: 'Algebra', generate: genExt2Proof },
    'Ext 2 Vectors': { category: 'Trigonometry', generate: genExt2Vectors },
    'Ext 2 Complex Numbers': { category: 'Algebra', generate: genExt2ComplexNumbers },
    'Ext 2 Integration': { category: 'Algebra', generate: genExt2Integration },
    'Ext 2 Mechanics': { category: 'Algebra', generate: genExt2Mechanics },
};

// One entry point per sub-op. Each topic generator already makes one sub-op
// at a time, so an entry asks its topic for that key alone; the topic picks
// no random op of its own when it has only one to choose from (step 6b).
for (const [topic, t] of Object.entries(TOPICS)) {
    t.ops = Object.fromEntries((SUB_OPS[topic] || []).map(({ key }) =>
        [key, (rng, diff, ctx) => t.generate(rng, diff, [key], ctx)]));
}
