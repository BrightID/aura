import { expect, test } from 'bun:test';
import { isLivePath } from '@/live/config';
import { answerLook } from '@/live/writer';

// The header tells live screens from practice ones by the browser's path,
// which carries the router base when Vouch is served under /vouch/.
test('a live route under the /vouch/ base is live', () => {
  const id = 'A'.repeat(43);
  expect(isLivePath(`/vouch/live/${id}`, '/vouch/')).toBe(true);
  expect(isLivePath(`/vouch/live/${id}/evidence`, '/vouch/')).toBe(true);
  expect(isLivePath('/vouch/requests', '/vouch/')).toBe(false);
  expect(isLivePath(`/live/${id}`, '/')).toBe(true);
});

const answer = (state: string) =>
  ({ answer: { yes: true, confidence: 3 }, state }) as never;

// Undoing an answer in its window leaves it in state 'failed'. Neither button
// shows it as given.
test('an undone live answer leaves both buttons unchosen', () => {
  expect(answerLook(answer('failed'), true, 2)).toEqual({
    chosen: false,
    pending: false,
    filled: 0,
    label: 'Yes, confidence 2 of 4',
  });
});

// Only an applied answer shows as given. Until then the chosen button is
// pending: it reads Sending…, and its label ends ", sending".
test('a live answer shows as given only once applied', () => {
  expect(answerLook(answer('holding'), true, 2)).toEqual({
    chosen: true,
    pending: true,
    filled: 3,
    label: 'Yes, confidence 3 of 4, sending',
  });
  expect(answerLook(answer('applied'), true, 2)).toEqual({
    chosen: true,
    pending: false,
    filled: 3,
    label: 'Yes, confidence 3 of 4',
  });
  expect(answerLook(answer('applied'), false, 2).chosen).toBe(false);
});
