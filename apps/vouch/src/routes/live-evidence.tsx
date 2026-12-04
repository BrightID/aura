import { useParams } from '@solidjs/router';
import { For, Match, Switch, createResource } from 'solid-js';
import { Ago, Back, Card, Meta, ShortId } from '@/components';
import { LIVE, isOperatorId } from '@/live/config';
import { evidenceView, readEvidence } from '@/live/evidence';

/** The Interfold answers the node holds about one operator. */
export default function LiveEvidence() {
  const params = useParams();
  const operator = () => params.operator ?? '';
  const [answers, { refetch }] = createResource(
    () => (isOperatorId(operator()) ? operator() : false),
    (id) => readEvidence(LIVE.nodeUrl, id),
  );
  return (
    <>
      <Back to="/" />
      <h1 class="a-head" data-level="2">
        Interfold answers
      </h1>
      <dl class="grid grid-cols-[auto_1fr] items-center gap-x-3 text-sm">
        <dt class="text-muted-foreground">Operator</dt>
        <dd>
          <ShortId id={operator()} />
        </dd>
      </dl>
      <Switch>
        <Match when={!isOperatorId(operator())}>
          <p class="a-text">
            This link is not valid: it does not name a BrightID.
          </p>
        </Match>
        <Match when={evidenceView(answers) === 'error'}>
          <Card>
            <p class="a-text">
              Could not read the answers from {LIVE.nodeUrl}:{' '}
              {String(answers.error?.message ?? answers.error)}
            </p>
            <button
              class="a-button self-start"
              data-size="sm"
              onClick={() => void refetch()}
            >
              Try again
            </button>
          </Card>
        </Match>
        <Match when={evidenceView(answers) === 'loading'}>
          <div class="flex flex-col gap-3" role="status" aria-label="Reading…">
            <For each={[1, 2, 3]}>{() => <span class="a-skeleton h-10" />}</For>
          </div>
        </Match>
        <Match when={answers()}>
          {(list) => (
            <>
              <p class="a-text" data-variant="small">
                Admission is not determined: no rule for admitting an operator
                has been accepted.
              </p>
              <p class="a-text" data-variant="muted">
                Records returned by {LIVE.nodeUrl}. They carry no signatures
                that this page checks.
              </p>
              <section class="a-card vouch-list" data-variant="default">
                <For
                  each={list()}
                  fallback={<p class="a-text">No Interfold answers yet.</p>}
                >
                  {(a) => (
                    <div class="flex flex-col gap-1 py-2">
                      <Meta>
                        <span class="font-medium">{a.question}</span>
                        <b data-state={a.yes ? 'good' : 'bad'}>
                          {a.yes ? 'Yes' : 'No'}
                        </b>
                        <span>confidence {a.confidence}</span>
                      </Meta>
                      <span class="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <ShortId id={a.evaluator} />
                        <Ago time={new Date(a.modified).toISOString()} />
                      </span>
                    </div>
                  )}
                </For>
              </section>
            </>
          )}
        </Match>
      </Switch>
    </>
  );
}
