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

export const genStd11Formulas = seniorTopic({ ...FORMULA_KINDS, ...DRIVING_KINDS });
export const genStd11Data = seniorTopic({ ...DATA_KINDS, ...SUMMARY_KINDS });
export const genStd11Earning = seniorTopic(EARNING_KINDS);
export const genStd11Linear = seniorTopic(LINEAR_KINDS);
export const genStd11Managing = seniorTopic(MANAGING_KINDS);
export const genStd11Measurement = seniorTopic(MEASUREMENT_KINDS);
export const genStd11Networks = seniorTopic(NETWORK_KINDS);
export const genStd11Time = seniorTopic(TIME_KINDS);
