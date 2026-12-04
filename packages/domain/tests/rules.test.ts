import { describe, expect, test } from 'bun:test';
import { canEvaluate } from '../src/labels';
import { ratingsLeft, unlockedBy } from '../src/levelup';
import { EvaluationCategory } from '../src/types/evaluations';

describe('canEvaluate', () => {
  test('needs level 1 in the role that rates the category', () => {
    expect(canEvaluate({ player: 1 }, 'subject')).toBe(true);
    expect(canEvaluate({ player: 0 }, 'subject')).toBe(false);
    expect(canEvaluate({ player: 3 }, 'player')).toBe(false);
    expect(canEvaluate({ trainer: 1 }, 'player')).toBe(true);
    expect(canEvaluate({ manager: 1 }, 'trainer')).toBe(true);
    expect(canEvaluate({ manager: 2 }, 'manager')).toBe(true);
    expect(canEvaluate({}, 'manager')).toBe(false);
  });
});

describe('level-up rules', () => {
  test('a player gives 3 ratings before training', () => {
    expect(ratingsLeft(0)).toBe(3);
    expect(ratingsLeft(2)).toBe(1);
    expect(ratingsLeft(5)).toBe(0);
  });
  test('trainer unlocks at player level 2, manager at trainer level 1', () => {
    expect(unlockedBy.trainer).toEqual({
      category: EvaluationCategory.PLAYER,
      level: 2,
    });
    expect(unlockedBy.manager).toEqual({
      category: EvaluationCategory.TRAINER,
      level: 1,
    });
  });
});
