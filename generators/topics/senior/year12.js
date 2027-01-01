// generators/topics/senior/year12.js — the Year 12 tables as the worksheets use them. Each course's tables
// come from its own files; here the kinds that are one step, or only recall, move from Hard to Medium, and
// the long questions (std12Long.js and the others) join Hard.

import { levelled } from '../../shared/long.js';
import * as B from './std12Bivariate.js';
import * as A from './std12Algebra.js';
import { CURVES_2 as CURVES } from './std12Curves.js';
import * as R from './std12Ratios.js';
import * as S from './std12Rates.js';
import { FLOW_2 as FLOW } from './std12Flow.js';
import { CRITICAL_2 as CRITICAL } from './std12Critical.js';
import * as I from './std12Invest.js';
import * as L from './std12Loans.js';
import { ANNUITIES_2 as ANNUITIES } from './std12Annuities.js';
import { TRIANGLES_1 as TRIANGLES } from './std12Triangles.js';
import { TRIG_2 as TRIG } from './std12Trig.js';
import * as C from './std12Chance.js';
import { NORMAL_2 as NORMAL } from './std12Normal.js';
import * as Q from './std12Long.js';
import { PERIODIC as PERIODIC_A, WAVES as WAVES_A } from './adv12Waves.js';
import { AP as AP_A, LIMITS as LIMITS_A } from './adv12Series.js';
import { D_MIX as D_MIX_A } from './adv12Derivatives.js';
import { AREAS as AREAS_A, INT_MORE as INT_MORE_A } from './adv12Integrals.js';
import { OPTIMISE as OPTIMISE_A, RATES_12 as RATES_A } from './adv12Applications.js';
import { CONTINUOUS as CONTINUOUS_A } from './adv12Random.js';
import { FINANCE_A as MONEY_A } from './adv12Finance.js';
import * as QA from './adv12Long.js';
import { FALSE_PROOFS as FALSE_X, INDUCT_SUMS as SUMS_X } from './ext12Proof.js';
import { COMBINE as COMBINE_X } from './ext12Vectors.js';
import { INV_COMPOSE as COMPOSE_X } from './ext12Inverse.js';
import { D_FURTHER as FURTHER_X } from './ext12Calculus.js';
import { DIFF_EQ as DIFF_X } from './ext12Applications.js';
import { SAMPLING as SAMPLING_X } from './ext12Random.js';
import * as QX from './ext12Long.js';
import { INEQUALITY as INEQUALITY_2, LANGUAGE as LANGUAGE_2, METHODS as METHODS_2 } from './ext2Proof.js';
import { LINES_V as LINES_2 } from './ext2Vectors.js';
import { DE_MOIVRE as MOIVRE_2, LOCI as LOCI_2 } from './ext2Complex.js';
import { BY_PARTS as PARTS_2 } from './ext2Integration.js';
import { RESISTED as RESISTED_2 } from './ext2Mechanics.js';
import * as Q2 from './ext2Long.js';

/** A topic's tables with changes to some of its sub-topics: { key: [kinds that move down, kinds that are added] }. */
const change = (tables, by) => ({ ...tables, ...Object.fromEntries(Object.entries(by).map(([key, [down, more]]) => [key, levelled(tables[key], down, more)])) });

// ── Standard 1 and Standard 2 ───────────────────────────────────────────────────
const VARIABLES = [['betterTest', 'whichCausal', 'smallSample', 'reverse', 'twoColumns'], Q.LONG_VARIABLES];
const SCATTER = [['curveTrap', 'outlierEffect'], Q.LONG_SCATTER];
export const BIVARIATE_1 = change(B.BIVARIATE_1, { variables: VARIABLES, scatter: SCATTER, fit: [['silly', 'judge'], Q.LONG_FIT] });
export const BIVARIATE_2 = change(B.BIVARIATE_2, { scatter: VARIABLES.map((v, i) => [...v, ...SCATTER[i]]), pearson: [['swapped', 'scaleCheck'], Q.LONG_PEARSON], regression: [['linePredict', 'judge'], [...Q.LONG_REGRESSION, ...Q.LONG_FIT]] });
export const ALGEBRA_1 = change(A.ALGEBRA_1, { breakeven: [['limitOf'], [Q.compareDeals]], practical: [['whichModel'], [Q.linearLimits]] });
export const LINEAR_2 = change(A.LINEAR_2, { exponential: [['sensible', 'sameGraph'], [Q.twoModels]] });
export const CURVES_2 = change(CURVES, { quadratic: [['domain', 'equationFromGraph'], [Q.archway]], reciprocal: [['limitation', 'neverZero'], [Q.sharedCost]] });
const MIX = [['changeMix'], [Q.mixOrder]], TRIP = [[], [Q.tripCost]];
export const RATIOS_1 = change(R.RATIOS_1, { ratio: MIX });
export const RATIOS_2 = change(R.RATIOS_2, { ratio: MIX });
export const RATES_1 = change(S.RATES_1, { speed: TRIP });
export const RATES_2 = change(S.RATES_2, { speed: TRIP });
export const FLOW_2 = change(FLOW, { capacity: [['whichUpgrade'], [Q.bestValue]] });
export const CRITICAL_2 = change(CRITICAL, { project: [['mostAfter'], [Q.planFromTable]], critical: [['wasted'], [Q.worthIt]] });
export const INVEST_1 = change(I.INVEST_1, { compare: [[], [Q.simpleOrCompound]] });
export const INVEST_2 = change(I.INVEST_2, { interest: [[], [Q.simpleOrCompound]] });
export const LOANS_1 = change(L.LOANS_1, { loans: [[], [Q.loanChoice]] });
export const LOANS_2 = change(L.LOANS_2, { loans: [[], [Q.loanChoice]] });
export const ANNUITIES_2 = change(ANNUITIES, { model: [['findRate'], [Q.annuityRateChange]] });
export const TRIANGLES_1 = change(TRIANGLES, { practical: [[], [Q.rampRule]] });
export const TRIG_2 = change(TRIG, { bearings: [[], [Q.legsAndReturn]] });
export const CHANCE_1 = change(C.CHANCE_1, { frequency: [[], [Q.feteGame]] });
export const CHANCE_2 = change(C.CHANCE_2, { tables: [['moreLikely'], [Q.testAccuracy]] });
export const NORMAL_2 = change(NORMAL, { rule: [[], [Q.fillMachine]] });

// ── Advanced ────────────────────────────────────────────────────────────────────
export const WAVES = levelled(WAVES_A, ['sameGraph']);
export const PERIODIC = levelled(PERIODIC_A, [], [QA.tideWindow]);
export const AP = levelled(AP_A, ['termAndSum', 'sumFirstExceeds'], [QA.rowsToFill]);
export const LIMITS = levelled(LIMITS_A, [], [QA.bounceOn]);
export const D_MIX = levelled(D_MIX_A, [], [QA.peakAndFade]);
export const INT_MORE = levelled(INT_MORE_A, ['expChainInt']);
export const AREAS = levelled(AREAS_A, [], [QA.halvedRegion]);
export const OPTIMISE = levelled(OPTIMISE_A, [], [QA.cheapestCan]);
export const RATES_12 = levelled(RATES_A, ['whenRate'], [QA.risingFastest]);
export const CONTINUOUS = levelled(CONTINUOUS_A, [], [QA.shapeOfDensity]);
export const FINANCE_A = change(MONEY_A, { loans: [[], [QA.twoRepayments]] });

// ── Extension 1 ─────────────────────────────────────────────────────────────────
export const INDUCT_SUMS = levelled(SUMS_X, [], [QX.sumAndLimit]);
export const FALSE_PROOFS = levelled(FALSE_X, ['lineAndCounter', 'everyOther'], [QX.noBaseCase, QX.stepOfTwo]);
export const COMBINE = levelled(COMBINE_X, [], [QX.collinearPoints]);
export const INV_COMPOSE = levelled(COMPOSE_X, ['tanEquation']);
export const D_FURTHER = levelled(FURTHER_X, ['tangentInverse', 'composite'], [QX.constantPieces]);
export const DIFF_EQ = levelled(DIFF_X, [], [QX.coolingLaw]);
export const SAMPLING = levelled(SAMPLING_X, [], [QX.sampleClaim]);

// ── Extension 2 ─────────────────────────────────────────────────────────────────
export const LANGUAGE = levelled(LANGUAGE_2, ['equivalentForm', 'knights'], [Q2.statementAndConverse, Q2.quantified]);
export const METHODS = levelled(METHODS_2, [], [Q2.irrationalPair]);
export const INEQUALITY = levelled(INEQUALITY_2, [], [Q2.leastByMeans]);
export const LINES_V = levelled(LINES_2, ['unknownParallel'], [Q2.closestToOrigin]);
export const DE_MOIVRE = levelled(MOIVRE_2, [], [Q2.rootsOfOne]);
export const LOCI = levelled(LOCI_2, ['areaOfRegion', 'regionMatch'], [Q2.furthestOnCircle]);
export const BY_PARTS = levelled(PARTS_2, [], [Q2.reductionLadder]);
export const RESISTED = levelled(RESISTED_2, [], [Q2.towardsTerminal]);
