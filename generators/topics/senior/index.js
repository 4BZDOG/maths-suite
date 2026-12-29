// generators/topics/senior/index.js — the Stage 6 topics, one per focus area (core/focusAreasSenior.js).
// Each file holds tables of question kinds; seniorTopic() turns them into a generator.
import { seniorTopic } from '../../shared/senior.js';
import { FORMULA_KINDS } from './std11Formulas.js';
import { DRIVING_KINDS } from './std11Driving.js';

export const genStd11Formulas = seniorTopic({ ...FORMULA_KINDS, ...DRIVING_KINDS });
