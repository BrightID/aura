import { EvaluationCategory } from './types/evaluations';

export const CONFIDENCE_LABELS: Record<number, string> = {
  1: 'Low',
  2: 'Medium',
  3: 'High',
  4: 'Very High',
};

export const confidenceLabel = (value: number): string =>
  CONFIDENCE_LABELS[Math.abs(value)] ?? String(Math.abs(value));

export const categoryLabel: Record<EvaluationCategory, string> = {
  [EvaluationCategory.SUBJECT]: 'Subject',
  [EvaluationCategory.PLAYER]: 'Player',
  [EvaluationCategory.TRAINER]: 'Trainer',
  [EvaluationCategory.MANAGER]: 'Manager',
};

export const categoryEvaluatedBy: Record<
  EvaluationCategory,
  EvaluationCategory
> = {
  [EvaluationCategory.SUBJECT]: EvaluationCategory.PLAYER,
  [EvaluationCategory.PLAYER]: EvaluationCategory.TRAINER,
  [EvaluationCategory.TRAINER]: EvaluationCategory.MANAGER,
  [EvaluationCategory.MANAGER]: EvaluationCategory.MANAGER,
};

/** Each role's Lucide icon, by name in @aura/ui's bundled icons. */
export const roleIcon: Record<EvaluationCategory, string> = {
  [EvaluationCategory.SUBJECT]: 'user',
  [EvaluationCategory.PLAYER]: 'gamepad-2',
  [EvaluationCategory.TRAINER]: 'dumbbell',
  [EvaluationCategory.MANAGER]: 'briefcase',
};

/**
 * Whether a rater may evaluate someone in `category`: true when the rater's
 * level in the role that rates `category` (see categoryEvaluatedBy) is at
 * least 1. `levels` holds the rater's level in each role.
 */
export const canEvaluate = (
  levels: Partial<Record<`${EvaluationCategory}`, number>>,
  category: `${EvaluationCategory}`,
): boolean =>
  (levels[categoryEvaluatedBy[category as EvaluationCategory]] ?? 0) >= 1;
