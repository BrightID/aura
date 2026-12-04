import { EvaluationCategory } from '@aura/domain/types/evaluations';

/**
 * Each role's accent colour, which core's role switcher and role tabs use to
 * mark the active role. The role icons are `roleIcon` in @aura/domain.
 */
export const roleColor: Record<EvaluationCategory, string> = {
  [EvaluationCategory.SUBJECT]: '#E67E22',
  [EvaluationCategory.PLAYER]: '#8341DE',
  [EvaluationCategory.TRAINER]: '#5B9969',
  [EvaluationCategory.MANAGER]: '#3B82F6',
};
