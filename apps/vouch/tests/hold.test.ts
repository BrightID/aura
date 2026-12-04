import { expect, test } from 'bun:test';
import { holdToAnswer } from '@/hold';

// A second finger on a held button must not start a second timer: the first
// would keep running after release, buzzing the phone and relighting the
// button's confidence marks.
test('a second press during a hold leaves no timer running after release', async () => {
  const held: number[] = [];
  const answers: number[] = [];
  const hold = holdToAnswer(
    (c) => held.push(c),
    (c) => answers.push(c),
  );
  const press = (id: number) =>
    hold.onPointerDown({
      button: 0,
      pointerId: id,
      currentTarget: { setPointerCapture() {} },
    } as never);
  press(1);
  press(2);
  hold.onPointerUp();
  const after = held.length;
  await new Promise((r) => setTimeout(r, 200));
  expect(held.length).toBe(after);
  expect(answers).toEqual([1]);
});
