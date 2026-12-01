import { boundedLoops } from './rules/bounded-loops.js';
import { cognitiveComplexity } from './rules/cognitive-complexity.js';
import { cyclomaticComplexity } from './rules/cyclomatic-complexity.js';
import { mustUseResult } from './rules/must-use-result.js';
import { noModuloBias } from './rules/no-modulo-bias.js';
import { noUnboundedRecursion } from './rules/no-unbounded-recursion.js';
import { noWeakRandom } from './rules/no-weak-random.js';
import { requireAssertionDensity } from './rules/require-assertion-density.js';
import { requireDisableReason } from './rules/require-disable-reason.js';
import { requireUsing } from './rules/require-using.js';

export const rules = {
  'bounded-loops': boundedLoops,
  'cognitive-complexity': cognitiveComplexity,
  'cyclomatic-complexity': cyclomaticComplexity,
  'must-use-result': mustUseResult,
  'no-modulo-bias': noModuloBias,
  'no-unbounded-recursion': noUnboundedRecursion,
  'no-weak-random': noWeakRandom,
  'require-assertion-density': requireAssertionDensity,
  'require-disable-reason': requireDisableReason,
  'require-using': requireUsing,
};

export default { rules };
