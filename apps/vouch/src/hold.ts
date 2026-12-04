import { confidenceFromHold } from '@/model/view';

/**
 * Press and hold: the confidence grows the longer the button is held (see
 * confidenceFromHold), and the answer is given on release. A click with no
 * pointerdown before it, such as Enter or Space on the keyboard, answers at
 * confidence 1.
 */
export function holdToAnswer(
  setHeld: (conf: number) => void,
  onAnswer: (conf: number) => void,
) {
  let start = 0;
  let clickUntil = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
    setHeld(0);
  };
  return {
    stop,
    onPointerDown(e: PointerEvent & { currentTarget: HTMLButtonElement }) {
      // Only the primary button (left click, touch or pen) starts a hold.
      // onPointerUp answers whenever a hold is running, so a right- or
      // middle-click that started one would send an answer on release.
      if (e.button !== 0) return;
      // A second finger on the button while a hold runs starts nothing: a
      // second timer would overwrite the first, which then never stops.
      if (timer) return;
      start = performance.now();
      let level = 1;
      setHeld(1);
      timer = setInterval(() => {
        const next = confidenceFromHold(performance.now() - start);
        // A short buzz at each new level, on phones that can, so the person
        // feels confidence rise without looking at the button's four
        // confidence marks.
        if (next > level) navigator.vibrate?.(10);
        level = next;
        setHeld(next);
      }, 60);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // setPointerCapture throws if the pointer is already gone. Without
        // capture, a release off the button sends no pointerup here, so the
        // hold runs on until a release on the button, a pointercancel, or
        // the button's removal.
      }
    },
    onPointerUp() {
      if (!timer) return;
      const conf = confidenceFromHold(performance.now() - start);
      stop();
      // The browser fires a click right after this pointerup. onClick
      // ignores clicks for the next 600 ms, longer than that gap, so the
      // click does not answer a second time at confidence 1.
      clickUntil = Date.now() + 600;
      onAnswer(conf);
    },
    onClick() {
      if (Date.now() > clickUntil) onAnswer(1);
    },
  };
}
