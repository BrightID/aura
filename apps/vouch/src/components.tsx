import { A } from '@solidjs/router';
import { For, Show, createSignal, onCleanup, type JSX } from 'solid-js';
import { iconUrl } from '@aura/ui/icon';
import { answerKey, useApp } from '@/app';
import type { Vote } from '@/adapter/types';
import { choiceKey } from '@/model/derive';
import {
  ago,
  confidenceFromHold,
  label,
  ownAnswer,
  stateClass,
  type AnswerKind,
} from '@/model/view';

// The small pieces the screens share.

/** A Lucide icon from @aura/ui, sized by the font size. Decorative only. */
export const Icon = (props: { name: string; class?: string }) => (
  <span
    class={`a-icon ${props.class ?? ''}`}
    style={{ '--icon-url': `url('${iconUrl(props.name)}')` }}
    aria-hidden="true"
  />
);

export const Card = (props: { children: JSX.Element }) => (
  <section class="a-card flex flex-col gap-3" data-variant="default">
    {props.children}
  </section>
);

/**
 * A heading, with an optional count, over a list of rows with a rule between
 * each. With `collapsible` it is a <details>, and `open` sets whether it
 * starts open; the person can still open and close it.
 */
export function Section(props: {
  title: string;
  count?: number;
  level?: 4 | 5;
  collapsible?: boolean;
  open?: boolean;
  children: JSX.Element;
}) {
  const heading = () => (
    <>
      {props.title}
      <Show when={props.count !== undefined}>
        <span class="a-badge" data-variant="secondary" data-size="sm">
          {props.count}
        </span>
      </Show>
    </>
  );
  const body = () => <div class="vouch-list">{props.children}</div>;
  return (
    <Show
      when={props.collapsible}
      fallback={
        <section class="flex flex-col gap-2">
          <h2 class="vouch-section-title a-head" data-level={props.level ?? 5}>
            {heading()}
          </h2>
          {body()}
        </section>
      }
    >
      <details class="vouch-section" open={props.open}>
        <summary
          class="vouch-section-title a-head"
          data-level={props.level ?? 5}
        >
          <Icon name="chevron-right" class="vouch-caret" />
          {heading()}
        </summary>
        <div class="pt-2">{body()}</div>
      </details>
    </Show>
  );
}

/**
 * Small facts, such as a time and a count, side by side with a faint dot
 * between them, instead of one string joined with "·".
 */
export const Meta = (props: { children: JSX.Element }) => (
  <span class="vouch-meta">{props.children}</span>
);

/**
 * An id, such as a BrightID or key, with a button that copies it and the
 * whole id in the tooltip. An id longer than 14 characters shows as its first
 * 6 and last 4 characters; a shorter one shows whole.
 */
export function ShortId(props: { id: string }) {
  const [copied, setCopied] = createSignal(false);
  const short = () =>
    props.id.length > 14
      ? `${props.id.slice(0, 6)}…${props.id.slice(-4)}`
      : props.id;
  const copy = async () => {
    try {
      // navigator.clipboard is missing outside secure contexts (plain http).
      await navigator.clipboard.writeText(props.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Nothing to copy with; the id is still in the tooltip.
    }
  };
  return (
    <span class="inline-flex items-center gap-1">
      <code class="text-sm" title={props.id}>
        {short()}
      </code>
      <button
        type="button"
        class="a-button"
        data-variant="ghost"
        data-size="icon-sm"
        aria-label={copied() ? 'Copied' : `Copy ${props.id}`}
        onClick={() => void copy()}
      >
        <Icon name={copied() ? 'check' : 'copy'} />
      </button>
    </span>
  );
}

export const Ago = (props: { time?: string }) => (
  <time
    datetime={props.time}
    title={props.time && new Date(props.time).toLocaleString()}
  >
    {ago(props.time)}
  </time>
);

const STATE_ICON: Record<string, string> = {
  good: 'circle-check',
  bad: 'circle-alert',
  pending: 'clock',
};

/**
 * A status word in its state's colour and icon, so the state does not rest
 * on colour alone. `state` overrides the state read from the word.
 */
export function Chip(props: { status: string; state?: string }) {
  const state = () => props.state ?? stateClass(props.status);
  return (
    <span class="a-badge gap-1" data-size="sm" data-state={state()}>
      <Show when={STATE_ICON[state()]}>{(name) => <Icon name={name()} />}</Show>
      {props.status}
    </span>
  );
}

/** A role name in its role colour. */
export const RoleWord = (props: { role: string; children: JSX.Element }) => (
  <span class="role-word" data-role={props.role}>
    {props.children}
  </span>
);

/**
 * The ← Back link. It always opens `to`, the page the caller names (Home or
 * Requests), with ?room= kept. It never steps back in browser history, which
 * could leave Vouch: a page opened from a shared link has no Vouch page behind
 * it. Vouch also runs inside the landing site (apps/landing), whose link
 * handling gives every Vouch history entry the same router depth, so a depth
 * check cannot tell where Vouch's entries start either.
 */
export function Back(props: { to: '/' | '/requests' }) {
  const { href } = useApp();
  return (
    <A
      href={href(props.to)}
      class="a-button self-start"
      data-variant="ghost"
      data-size="sm"
    >
      <Icon name="arrow-left" />
      Back
    </A>
  );
}

/** A list row. When `href` is given, the row links there and ends in a chevron. */
export function Row(props: {
  title: JSX.Element;
  sub?: JSX.Element;
  tail?: JSX.Element;
  href?: string;
}) {
  const body = (
    <>
      <span class="flex min-w-0 flex-1 flex-col">
        <span class="truncate font-medium">{props.title}</span>
        <Show when={props.sub}>
          <span class="text-sm text-muted-foreground">{props.sub}</span>
        </Show>
      </span>
      <span class="flex shrink-0 items-center gap-1">
        {props.tail}
        <Show when={props.href}>
          <Icon name="chevron-right" class="text-muted-foreground" />
        </Show>
      </span>
    </>
  );
  return (
    <Show when={props.href} fallback={<div class="vouch-row">{body}</div>}>
      <A class="vouch-row" data-tap href={props.href!}>
        {body}
      </A>
    </Show>
  );
}

/** Two dots for the first answers to one question, No first, and a count of the rest. */
export function VoteCell(props: { votes: Vote[] }) {
  const no = () => props.votes.some((x) => !x.yes);
  const shown = () =>
    (no()
      ? [
          ...props.votes.filter((x) => !x.yes),
          ...props.votes.filter((x) => x.yes),
        ]
      : props.votes
    ).slice(0, 2);
  const extra = () => Math.max(0, props.votes.length - 2);
  return (
    <span
      class="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${props.votes.filter((x) => x.yes).length} Yes, ${props.votes.filter((x) => !x.yes).length} No`}
    >
      <For each={[0, 1]}>
        {(i) => <span class="vote-dot" data-yes={shown()[i]?.yes} />}
      </For>
      <Show when={extra()}>
        <span class="text-xs text-muted-foreground">+{extra()}</span>
      </Show>
    </span>
  );
}

export function VoteList(props: { votes: Vote[] }) {
  const { api } = useApp();
  return (
    <Show
      when={props.votes.length}
      fallback={
        <p class="a-text" data-variant="muted">
          No answers recorded.
        </p>
      }
    >
      <For each={props.votes}>
        {(v) => (
          <div class="flex justify-between gap-2 text-sm">
            <Meta>
              <span>{label(api, v.r)}</span>
              <b data-state={v.yes ? 'good' : 'bad'}>{v.yes ? 'Yes' : 'No'}</b>
              <span>confidence {v.c}</span>
            </Meta>
            <Ago time={v.t} />
          </div>
        )}
      </For>
    </Show>
  );
}

export function DoneState(props: {
  title: string;
  next?: string;
  onNext?: () => void;
}) {
  return (
    <div class="a-card flex flex-col items-start gap-2" data-variant="default">
      <span class="flex items-center gap-2 font-semibold" data-state="good">
        <Icon name="circle-check" />
        {props.title}
      </span>
      <Show when={props.next}>
        <button type="button" class="a-button" onClick={props.onNext}>
          {props.next}
        </button>
      </Show>
    </div>
  );
}

/**
 * Press and hold: the confidence grows the longer the button is held (see
 * confidenceFromHold), and the answer is given on release. A click without a
 * press, such as from the keyboard, answers at confidence 1.
 */
function holdToAnswer(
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
      start = performance.now();
      setHeld(1);
      timer = setInterval(
        () => setHeld(confidenceFromHold(performance.now() - start)),
        60,
      );
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // setPointerCapture throws if the pointer is already gone. Capture only
        // keeps the hold going when the pointer slides off the button, so
        // the hold works without it.
      }
    },
    onPointerUp() {
      if (!timer) return;
      const conf = confidenceFromHold(performance.now() - start);
      stop();
      // The browser fires a click right after this pointerup. Without this
      // guard that click would answer a second time, at confidence 1.
      clickUntil = Date.now() + 600;
      onAnswer(conf);
    },
    onClick() {
      if (Date.now() > clickUntil) onAnswer(1);
    },
  };
}

/**
 * The look of a Yes or No answer button: its colour, its word, and four
 * confidence marks, `filled` of them lit. Practice and live answers share it;
 * each wires its own handlers.
 */
export function AnswerButton(props: {
  yes: boolean;
  chosen: boolean;
  pending?: boolean;
  filled: number;
  disabled?: boolean;
  label: string;
  onPointerDown?: (
    e: PointerEvent & { currentTarget: HTMLButtonElement },
  ) => void;
  onPointerUp?: () => void;
  onPointerCancel?: () => void;
  onClick: () => void;
}) {
  const word = props.yes ? 'Yes' : 'No';
  return (
    <button
      type="button"
      class="a-button answer-slot w-full"
      data-color={props.yes ? 'success' : 'destructive'}
      data-variant={props.chosen ? undefined : 'outline'}
      aria-pressed={props.chosen}
      aria-label={props.label}
      disabled={props.disabled}
      onPointerDown={(e) => props.onPointerDown?.(e)}
      onPointerUp={() => props.onPointerUp?.()}
      onPointerCancel={() => props.onPointerCancel?.()}
      onClick={() => props.onClick()}
    >
      <span class="flex items-center gap-1">
        <Show
          when={props.chosen && props.pending}
          fallback={
            <>
              <Show when={props.chosen}>
                <Icon name="check" />
              </Show>
              {word}
            </>
          }
        >
          Sending…
        </Show>
      </span>
      <span class="conf-segs" aria-hidden="true">
        <For each={[1, 2, 3, 4]}>
          {(i) => <i data-filled={props.filled >= i} />}
        </For>
      </span>
    </button>
  );
}

function AnswerSlot(props: {
  yes: boolean;
  chosen: boolean;
  pending: boolean;
  conf: number;
  onAnswer: (conf: number) => void;
  onUndo: () => void;
}) {
  const [held, setHeld] = createSignal(0);
  const hold = holdToAnswer(setHeld, (conf) => props.onAnswer(conf));
  onCleanup(hold.stop);
  const word = props.yes ? 'Yes' : 'No';
  return (
    <div class="flex flex-1 flex-col items-center gap-1">
      <AnswerButton
        yes={props.yes}
        chosen={props.chosen}
        pending={props.pending}
        filled={held() || (props.chosen ? props.conf : 0)}
        label={word + (props.chosen ? `, confidence ${props.conf} of 4` : '')}
        onPointerDown={hold.onPointerDown}
        onPointerUp={hold.onPointerUp}
        onPointerCancel={hold.stop}
        onClick={hold.onClick}
      />
      <Show when={props.pending && props.chosen}>
        <button
          type="button"
          class="a-button"
          data-variant="ghost"
          data-size="sm"
          onClick={props.onUndo}
        >
          Undo
        </button>
      </Show>
    </div>
  );
}

/** Not now / Ignore for `subject`'s request, each with an undo window. */
export function ChoiceControl(props: { subject: string }) {
  const app = useApp();
  const key = () => choiceKey(app.api.state.persona, props.subject);
  const chosen = () => app.api.state.choices[key()];
  const pending = () => app.pendingChoices[key()];
  const button = (kind: 'later' | 'ignored', text: string) => (
    <Show
      when={pending()?.kind !== kind}
      fallback={
        <span>
          {kind === 'later' ? 'Skipping…' : 'Ignoring…'}{' '}
          <button
            type="button"
            class="a-button"
            data-variant="ghost"
            data-size="sm"
            onClick={() => app.undoChoice(props.subject)}
          >
            Undo
          </button>
        </span>
      }
    >
      <button
        type="button"
        class="a-button"
        data-variant="ghost"
        data-size="sm"
        aria-label={
          kind === 'later' ? 'Skip this request for later (Not now)' : undefined
        }
        onClick={() => app.defer(props.subject, kind)}
      >
        {text}
      </button>
    </Show>
  );
  return (
    <div class="flex items-center gap-2 text-sm" aria-live="polite">
      <Show when={chosen() !== 'ignored'} fallback={<span>Ignored</span>}>
        <Show when={chosen() === 'later'}>
          <span>Skipped</span>
        </Show>
        {button('later', 'Not now')}
        {button('ignored', 'Ignore')}
      </Show>
    </div>
  );
}

const GROUP_LABEL: Record<AnswerKind, string> = {
  question: '',
  player: 'Player request',
  trainer: 'Trainer rating',
  manager: 'Manager rating',
};

/** Yes and No for one question, the answer's status line, and Not now / Ignore. */
export function AnswerControl(props: {
  kind: AnswerKind;
  subject: string;
  question?: number;
}) {
  const app = useApp();
  const q = () => props.question ?? 0;
  const key = () =>
    answerKey(app.api.state.persona, props.kind, props.subject, q());
  const entry = () => app.pendingAnswers[key()];
  const record = () =>
    ownAnswer(app.api, app.api.state.persona, props.kind, props.subject, q());
  const conf = () => {
    const c = entry()?.conf ?? record()?.conf;
    return Number.isInteger(c) && c! >= 1 && c! <= 4 ? c! : 1;
  };
  const slot = (yes: boolean) => (
    <AnswerSlot
      yes={yes}
      chosen={
        entry() ? entry()!.yes === yes : !!record() && record()!.yes === yes
      }
      pending={!!entry()}
      conf={conf()}
      onAnswer={(c) => app.answer(props.kind, props.subject, q(), yes, c)}
      onUndo={() => app.undoAnswer(key())}
    />
  );
  return (
    <div class="flex flex-col gap-2">
      <div
        class="flex gap-2"
        role="group"
        aria-label={GROUP_LABEL[props.kind] || `Question ${q() + 1}`}
      >
        {slot(true)}
        {slot(false)}
      </div>
      <p class="text-sm" aria-live="polite">
        <Show
          when={!entry()}
          fallback={
            <Meta>
              <span>Confidence {entry()?.conf} of 4</span>
              <span>Tap again or Undo</span>
            </Meta>
          }
        >
          <Show when={record()}>
            {(r) => (
              <Meta>
                <b data-state={r().yes ? 'good' : 'bad'}>
                  Answered {r().yes ? 'Yes' : 'No'}
                </b>
                <span>confidence {r().conf || 1}</span>
                <Ago time={r().time} />
                <Show when={r().edited}>
                  <span>Edited</span>
                </Show>
              </Meta>
            )}
          </Show>
        </Show>
      </p>
      <Show when={props.kind !== 'question' || q() === 0}>
        <ChoiceControl subject={props.subject} />
      </Show>
    </div>
  );
}
