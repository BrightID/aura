import { EvaluationCategory } from './types/evaluations';

/** Ratings a player gives before core opens Level Up for the player role. */
export const PLAYER_RATINGS_BEFORE_TRAINING = 3;

/** Ratings a player still has to give, given how many they have given. */
export const ratingsLeft = (given: number): number =>
  Math.max(PLAYER_RATINGS_BEFORE_TRAINING - given, 0);

/**
 * The level in another role a person must reach before core opens Level Up
 * for the trainer role, and for the manager role.
 */
export const unlockedBy: Partial<
  Record<EvaluationCategory, { category: EvaluationCategory; level: number }>
> = {
  [EvaluationCategory.TRAINER]: {
    category: EvaluationCategory.PLAYER,
    level: 2,
  },
  [EvaluationCategory.MANAGER]: {
    category: EvaluationCategory.TRAINER,
    level: 1,
  },
};
