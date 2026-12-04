import { useParams } from '@solidjs/router';
import { For, Match, Show, Switch, createSignal, onCleanup } from 'solid-js';
import { readCoreSession } from '@aura/domain/core-session';
import { AnswerButton, Back, Card, Chip, ShortId } from '@/components';
import { LIVE, isOperatorId } from '@/live/config';
import {
  LiveAnswer,
  answerAction,
  answerGate,
  answerLook,
} from '@/live/writer';
import { Q, QUESTIONS, QUESTION_TEXT } from '@/model/questions';

const STATE_TEXT = {
  holding: 'Sending soon',
  submitting: 'Sending',
  submitted: 'Sent; waiting for the node to apply it',
  unconfirmed: 'Sent; the node has not confirmed it yet',
  applied: 'Applied by the node',
  failed: 'Not applied',
} as const;

/** The chip colour of each write state: only applied is good. */
const STATE_CHIP = {
  holding: 'pending',
  submitting: 'pending',
  submitted: 'pending',
  unconfirmed: 'pending',
  applied: 'good',
  failed: 'bad',
} as const;

/** Answer the three Interfold questions about one operator on the node (not a practice persona), as the apps/core user. */
export default function LiveAnswerScreen() {
  const params = useParams();
  const operator = () => params.operator ?? '';
  // Whoever is signed in to apps/core in this browser. While nobody is, a
  // sign-in in another tab shows here at once: that tab writes core's login
  // store under a generated key, whose name core keeps in the localStorage
  // key aura-core-auth. This screen cannot know the key in advance, so every
  // storage event rereads the session. Once someone is signed in, the account shown never
  // changes. The writer reads the session again when it signs (`evaluator` is
  // the account shown), so after another tab signs in as someone else, or
  // signs out, answers fail instead of signing as anyone else.
  const [session, setSession] = createSignal(readCoreSession());
  const onStorage = () => {
    if (!session()) setSession(readCoreSession());
  };
  window.addEventListener('storage', onStorage);
  onCleanup(() => window.removeEventListener('storage', onStorage));
  return (
    <>
      <Back to="/" />
      <h1 class="a-head" data-level="2">
        Answer about an operator
      </h1>
      <dl class="grid grid-cols-[auto_1fr] items-center gap-x-3 text-sm">
        <dt class="text-muted-foreground">Operator</dt>
        <dd>
          <ShortId id={operator()} />
        </dd>
        <Show
          when={
            answerGate(session(), operator(), isOperatorId) === 'ready' &&
            session()
          }
        >
          {(me) => (
            <>
              <dt class="text-muted-foreground">Answering as</dt>
              <dd>
                <ShortId id={me().brightId} />
              </dd>
              <dt class="text-muted-foreground">Sent to</dt>
              <dd class="break-all">{LIVE.nodeUrl}</dd>
            </>
          )}
        </Show>
      </dl>
      <Switch>
        <Match
          when={answerGate(session(), operator(), isOperatorId) === 'invalid'}
        >
          <p class="a-text">
            This link is not valid: it does not name a BrightID.
          </p>
        </Match>
        <Match
          when={
            answerGate(session(), operator(), isOperatorId) === 'signed-out'
          }
        >
          <p class="a-text">
            Sign in to Aura first: your answers are signed with your Aura login.
          </p>
          <a class="a-button self-start" href="/core/">
            Sign in to Aura
          </a>
        </Match>
        <Match when={session()}>
          {(me) => (
            <>
              {/* Keyed, so moving to another operator's link replaces the
                  Question components; each one's onCleanup disposes its answer. */}
              <Show when={operator()} keyed>
                {(op) => (
                  <For each={QUESTIONS}>
                    {(q) => (
                      <Question
                        operator={op}
                        question={q}
                        evaluator={me().brightId}
                      />
                    )}
                  </For>
                )}
              </Show>
            </>
          )}
        </Match>
      </Switch>
    </>
  );
}

function Question(props: {
  operator: string;
  question: number;
  evaluator: string;
}) {
  const [confidence, setConfidence] = createSignal(2);
  const [sent, setSent] = createSignal<LiveAnswer>();
  // When this question goes away (leaving the screen, or another operator's
  // link) its latest answer is disposed: one still in its undo window is never
  // sent, and polling ends. An earlier answer was replaced only once it was
  // applied or failed without a post, so it has nothing running.
  onCleanup(() => sent()?.dispose());
  // A failed answer that sent a post is never replaced: a new Yes or No
  // retries it, so its post is polled before anything else is signed. The
  // node keeps the evaluation it applied last, so without that poll an
  // earlier answer the node applies late would overwrite the newer one.
  const answer = (yes: boolean) => {
    const last = sent();
    if (answerAction(last) === 'retry')
      return last!.retry({ yes, confidence: confidence() });
    setSent(
      new LiveAnswer(
        {
          operator: props.operator,
          question: props.question,
          yes,
          confidence: confidence(),
        },
        {
          nodeUrl: LIVE.nodeUrl,
          session: readCoreSession,
          evaluator: props.evaluator,
        },
      ),
    );
  };
  const busy = () => answerAction(sent()) === 'none';
  return (
    <Card>
      <span class="font-medium">{Q[props.question]}</span>
      <p class="a-text" data-variant="small">
        {QUESTION_TEXT[props.question]}
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <span class="a-text" data-variant="small" id={`conf-${props.question}`}>
          Confidence
        </span>
        <div
          class="a-toggle-group"
          role="group"
          aria-labelledby={`conf-${props.question}`}
        >
          <For each={[1, 2, 3, 4]}>
            {(c) => (
              <button
                type="button"
                class="a-toggle"
                data-variant="outline"
                data-size="sm"
                aria-pressed={confidence() === c}
                disabled={busy()}
                onClick={() => setConfidence(c)}
              >
                {c}
              </button>
            )}
          </For>
        </div>
      </div>
      <div class="flex gap-2">
        <For each={[true, false]}>
          {(yes) => (
            <AnswerButton
              yes={yes}
              chosen={answerLook(sent(), yes, confidence()).chosen}
              pending={answerLook(sent(), yes, confidence()).pending}
              filled={answerLook(sent(), yes, confidence()).filled}
              disabled={busy()}
              label={answerLook(sent(), yes, confidence()).label}
              onClick={() => answer(yes)}
            />
          )}
        </For>
      </div>
      <Show when={sent()}>
        {(a) => (
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm">{a().answer.yes ? 'Yes' : 'No'}</span>
            <Chip
              status={STATE_TEXT[a().state]}
              state={STATE_CHIP[a().state]}
            />
            <Show when={a().state === 'failed' && a().error}>
              <span class="text-sm">{a().error}</span>
            </Show>
            <Show when={a().state === 'holding'}>
              <button
                class="a-button"
                data-variant="ghost"
                data-size="sm"
                onClick={() => a().undo()}
              >
                Undo
              </button>
            </Show>
            <Show when={a().state === 'unconfirmed'}>
              <button
                class="a-button"
                data-variant="ghost"
                data-size="sm"
                onClick={() => a().checkAgain()}
              >
                Check again
              </button>
            </Show>
            <Show when={a().state === 'failed' && a().error !== 'Undone'}>
              <button
                class="a-button"
                data-variant="ghost"
                data-size="sm"
                onClick={() => a().retry({ confidence: confidence() })}
              >
                Retry
              </button>
            </Show>
          </div>
        )}
      </Show>
    </Card>
  );
}
