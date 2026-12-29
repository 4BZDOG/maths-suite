// generators/topics/senior/index.js — the Stage 6 topics, one per focus area (core/focusAreasSenior.js).
// Each file holds tables of question kinds; seniorTopic() turns them into a generator.
import { seniorTopic } from '../../shared/senior.js';
import { FORMULA_KINDS } from './std11Formulas.js';
import { DRIVING_KINDS } from './std11Driving.js';
import { DATA_KINDS } from './std11Data.js';
import { SUMMARY_KINDS } from './std11Summary.js';
import { EARNING_KINDS } from './std11Earning.js';
import { LINEAR_KINDS } from './std11Linear.js';
import { MANAGING_KINDS } from './std11Managing.js';
import { MEASUREMENT_KINDS } from './std11Units.js';
import { NETWORK_KINDS } from './std11Networks.js';
import { TIME_KINDS } from './std11Time.js';
import { BIVARIATE_1, BIVARIATE_2 } from './std12Bivariate.js';
import { ALGEBRA_1, LINEAR_2 } from './std12Algebra.js';
import { CURVES_2 } from './std12Curves.js';
import { RATIOS_1, RATIOS_2 } from './std12Ratios.js';
import { RATES_1, RATES_2 } from './std12Rates.js';
import { FLOW_2 } from './std12Flow.js';
import { CRITICAL_2 } from './std12Critical.js';

export const genStd11Formulas = seniorTopic({ ...FORMULA_KINDS, ...DRIVING_KINDS });
export const genStd11Data = seniorTopic({ ...DATA_KINDS, ...SUMMARY_KINDS });
export const genStd11Earning = seniorTopic(EARNING_KINDS);
export const genStd11Linear = seniorTopic(LINEAR_KINDS);
export const genStd11Managing = seniorTopic(MANAGING_KINDS);
export const genStd11Measurement = seniorTopic(MEASUREMENT_KINDS);
export const genStd11Networks = seniorTopic(NETWORK_KINDS);
export const genStd11Time = seniorTopic(TIME_KINDS);
export const genStd1Bivariate = seniorTopic(BIVARIATE_1);
export const genStd2Bivariate = seniorTopic(BIVARIATE_2);
export const genStd1Algebra = seniorTopic(ALGEBRA_1);
export const genStd2Algebra = seniorTopic({ ...LINEAR_2, ...CURVES_2 });
export const genStd1Ratios = seniorTopic({ ...RATIOS_1, ...RATES_1 });
export const genStd2Ratios = seniorTopic({ ...RATIOS_2, ...RATES_2 });
export const genStd2Flow = seniorTopic(FLOW_2);
export const genStd2CriticalPath = seniorTopic(CRITICAL_2);
