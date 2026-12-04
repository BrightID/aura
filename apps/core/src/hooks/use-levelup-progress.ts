import { createMemo } from 'solid-js';
import { useMyEvaluations } from '@/hooks/use-my-evaluations';
import { useSubjectVerifications } from '@/hooks/use-subject-verifications';
import { authStore } from '@/store/auth';
import { categoryLabel } from '@aura/domain/labels';
import {
  PLAYER_RATINGS_BEFORE_TRAINING,
  ratingsLeft,
  unlockedBy,
} from '@aura/domain/levelup';
import { EvaluationCategory } from '@aura/domain/types/evaluations';

export interface LevelupProgress {
  isUnlocked: boolean;
  reason: string;
  percent: number;
}

export function useLevelupProgress(category: () => EvaluationCategory) {
  const subjectId = () => authStore.user?.brightId ?? '';
  const playerEval = useSubjectVerifications(
    subjectId,
    () => EvaluationCategory.PLAYER,
  );
  const trainerEval = useSubjectVerifications(
    subjectId,
    () => EvaluationCategory.TRAINER,
  );
  const { myRatings } = useMyEvaluations();

  const ratingsToBeDone = createMemo(() => {
    const r = myRatings();
    if (!r) return undefined;
    return ratingsLeft(r.filter((x) => Number(x.rating)).length);
  });

  return createMemo<LevelupProgress>(() => {
    switch (category()) {
      case EvaluationCategory.PLAYER: {
        const todo = ratingsToBeDone() ?? 0;
        return {
          isUnlocked: todo <= 0,
          reason: `${todo} more evaluation${todo > 1 ? 's' : ''} to unlock Level Up`,
          percent:
            ((myRatings()?.length ?? 0) / PLAYER_RATINGS_BEFORE_TRAINING) * 100,
        };
      }
      case EvaluationCategory.TRAINER:
      case EvaluationCategory.MANAGER: {
        const need = unlockedBy[category()]!;
        const lvl = (
          need.category === EvaluationCategory.PLAYER ? playerEval : trainerEval
        ).auraLevel();
        return {
          isUnlocked: !!lvl && lvl >= need.level,
          reason: `Reach ${categoryLabel[need.category]} level ${need.level} to unlock`,
          percent: lvl ?? 0,
        };
      }
      default:
        return { isUnlocked: false, reason: '', percent: 0 };
    }
  });
}
