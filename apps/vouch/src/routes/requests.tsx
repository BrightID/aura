import { For, Show } from 'solid-js';
import { useApp } from '@/app';
import {
  Ago,
  Chip,
  Meta,
  RoleWord,
  Row,
  Section,
  VoteCell,
} from '@/components';
import Icon from '@aura/ui/icon-solid';
import { deriveHistory, deriveRequestQueue, votes } from '@/model/derive';
import { QUESTIONS } from '@/model/questions';
import {
  answerMark,
  answerPath,
  historyRole,
  label,
  ownAnswer,
  sentAsks,
  sentKindName,
  type SentKind,
} from '@/model/view';

/** The heading of one part of the Requests page (To answer or Sent), with its count. */
const Part = (props: { title: string; count: number }) => (
  <h2 class="vouch-section-title a-head" data-level="4">
    {props.title}
    <span class="a-badge" data-variant="secondary" data-size="sm">
      {props.count}
    </span>
  </h2>
);

export default function Requests() {
  const { api } = useApp();
  return (
    <>
      <h1 class="a-head" data-level="2">
        Requests
      </h1>
      <Show
        when={api.state.persona !== 'newcomer'}
        fallback={
          <p class="a-text">Pick a person in Practice to see their requests.</p>
        }
      >
        <Queue p={api.state.persona} />
      </Show>
    </>
  );
}

function Queue(props: { p: string }) {
  const { api, href } = useApp();
  const queue = () => deriveRequestQueue(api, props.p);
  const operators = () => queue().incoming.filter((x) => x.type !== 'manager');
  const managers = () => queue().incoming.filter((x) => x.type === 'manager');
  const waitingOnYou = () =>
    queue().incoming.length + queue().player.length + queue().trainer.length;
  const sent = () => sentAsks(api, props.p);
  const sentKinds = () => [...new Set(sent().open.map((x) => x.request))];
  const history = () => deriveHistory(api, props.p);
  const answeredCount = () =>
    history().length + sent().finishedRoleAsks.length + sent().finished.length;
  const askee = (to: string) =>
    to === 'team'
      ? 'Interfold team'
      : to.startsWith('link:')
        ? 'Someone you sent a link to'
        : label(api, to);
  const roleAnswer = (kind: SentKind, to: string) =>
    api.state.answers.find(
      (a) =>
        a.domain === 'interfold' &&
        a.subject === props.p &&
        a.rater === to &&
        a.role === kind,
    );

  const empty = () =>
    !waitingOnYou() &&
    !queue().later.length &&
    !queue().ignored.length &&
    !sent().open.length &&
    !answeredCount();

  // Each row links to its own answer page; no row has Yes or No buttons here.
  // At Tailwind's lg width (1024px) and up, To answer is the left column and
  // Sent and Done the right one; below that they stack.
  return (
    <Show
      when={!empty()}
      fallback={
        <p class="a-text flex items-center gap-2" data-variant="muted">
          <Icon name="inbox" />
          Nothing here yet. Requests you get and send will show up here.
        </p>
      }
    >
      <div class="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-8">
        <div class="flex min-w-0 flex-col gap-4">
          <Part title="To answer" count={waitingOnYou()} />
          <Show when={!waitingOnYou()}>
            <p class="a-text flex items-center gap-2" data-variant="muted">
              <Icon name="inbox" />
              Nothing waiting on you.
            </p>
          </Show>
          <Show when={queue().player.length}>
            <Section title="Player asks" count={queue().player.length}>
              <For each={queue().player}>
                {(x) => (
                  <Row
                    href={href(answerPath(x))}
                    title={label(api, x.from)}
                    tail={
                      ownAnswer(api, props.p, 'player', x.from, 0) && (
                        <Chip status="Answered" />
                      )
                    }
                    sub={
                      <Meta>
                        <span>
                          Wants to be a{' '}
                          <RoleWord role="player">player</RoleWord>
                        </span>
                        <Ago time={x.time} />
                      </Meta>
                    }
                  />
                )}
              </For>
            </Section>
          </Show>
          <Show when={queue().trainer.length}>
            <Section title="Trainer asks" count={queue().trainer.length}>
              <For
                each={[...queue().trainer].sort((a, b) =>
                  b.time.localeCompare(a.time),
                )}
              >
                {(x) => (
                  <Row
                    href={href(answerPath(x))}
                    title={label(api, x.from)}
                    tail={
                      ownAnswer(api, props.p, 'trainer', x.from, 0) && (
                        <Chip status="Answered" />
                      )
                    }
                    sub={
                      <Meta>
                        <span>
                          Wants to be a{' '}
                          <RoleWord role="trainer">trainer</RoleWord>
                        </span>
                        <Ago time={x.time} />
                      </Meta>
                    }
                  />
                )}
              </For>
            </Section>
          </Show>
          <Show when={managers().length}>
            <Section title="Manager asks" count={managers().length}>
              <For each={managers()}>
                {(x) => (
                  <Row
                    href={href(answerPath(x))}
                    title={label(api, x.from)}
                    tail={<Chip status={x.status} />}
                    sub={
                      <Meta>
                        <span>
                          Wants to be a{' '}
                          <RoleWord role="manager">manager</RoleWord>
                        </span>
                        <Ago time={x.time} />
                      </Meta>
                    }
                  />
                )}
              </For>
            </Section>
          </Show>
          <Show when={operators().length}>
            <Section title="Node operator questions" count={operators().length}>
              <For each={operators()}>
                {(x) => {
                  const subject = () =>
                    api.getVerifications(x.from).categories.subject?.level;
                  return (
                    <Row
                      href={href(answerPath(x))}
                      title={
                        <>
                          {label(api, x.from)}{' '}
                          <span class="text-sm font-normal text-muted-foreground">
                            <Ago time={x.time} />
                          </span>
                        </>
                      }
                      tail={<Chip status={x.status} />}
                      sub={
                        <span class="flex flex-wrap items-center gap-2">
                          <span
                            class="inline-flex gap-3"
                            aria-label="Answers for keyholder, self-custody and disclosure"
                          >
                            <For each={QUESTIONS}>
                              {(q) => (
                                <VoteCell votes={votes(api, x.from, q)} />
                              )}
                            </For>
                          </span>
                          <Chip
                            status={
                              subject()
                                ? `Unique · L${subject()}`
                                : 'Not verified unique'
                            }
                          />
                        </span>
                      }
                    />
                  );
                }}
              </For>
            </Section>
          </Show>
          <Show when={queue().later.length}>
            <Section
              title="Later"
              count={queue().later.length}
              collapsible
              open={false}
            >
              <For each={queue().later}>
                {(x) => (
                  <Row
                    href={href(answerPath(x))}
                    title={label(api, x.from)}
                    sub={
                      <Meta>
                        <span>{deferredWhat(x.type)}</span>
                        <Ago time={x.time} />
                      </Meta>
                    }
                  />
                )}
              </For>
            </Section>
          </Show>
          <Show when={queue().ignored.length}>
            <Section
              title="Ignored"
              count={queue().ignored.length}
              collapsible
              open={false}
            >
              <For each={queue().ignored}>
                {(x) => (
                  <Row
                    title={label(api, x.from)}
                    tail={
                      <button
                        type="button"
                        class="a-button"
                        data-variant="ghost"
                        data-size="sm"
                        onClick={() =>
                          api.requests.restore({ from: x.from, to: props.p })
                        }
                      >
                        Un-ignore
                      </button>
                    }
                    sub={
                      <Meta>
                        <span>{deferredWhat(x.type)}</span>
                        <Ago time={x.time} />
                      </Meta>
                    }
                  />
                )}
              </For>
            </Section>
          </Show>
        </div>
        <div class="flex min-w-0 flex-col gap-4">
          <Show when={sent().open.length}>
            <Part title="Sent" count={sent().open.length} />
          </Show>
          <For each={sentKinds()}>
            {(kind) => {
              const asks = () => sent().open.filter((x) => x.request === kind);
              return (
                <Section title={`${sentKindName(kind)} ask`}>
                  <div class="flex flex-col gap-1 py-2">
                    <span class="a-text" data-variant="muted">
                      {yesCount(asks())} of {asks().length} Yes
                    </span>
                    <progress
                      class="a-progress"
                      value={yesCount(asks())}
                      max={asks().length}
                      aria-label={`${sentKindName(kind)} ask answers`}
                    />
                  </div>
                  <For each={asks()}>
                    {(x) => (
                      <Row
                        title={askee(x.to)}
                        tail={<Chip status={x.answered} />}
                        sub={
                          <Meta>
                            <Ago time={x.time} />
                            <Show
                              when={
                                (kind === 'trainer' || kind === 'manager') &&
                                x.answered !== 'Waiting'
                              }
                            >
                              <span>
                                confidence{' '}
                                {roleAnswer(kind, x.to)?.conf || x.conf || 1}
                              </span>
                            </Show>
                          </Meta>
                        }
                      />
                    )}
                  </For>
                </Section>
              );
            }}
          </For>

          <Show when={answeredCount()}>
            <Section title="Done" count={answeredCount()} level={4} collapsible>
              <For each={history()}>
                {(row) => {
                  const role = historyRole(row);
                  return (
                    <Row
                      href={href(
                        `/past/${encodeURIComponent(row.subject)}${role ? '/' + role : ''}`,
                      )}
                      title={label(api, row.subject)}
                      sub={
                        <Meta>
                          <For
                            each={[...row.answers].sort(
                              (a, b) => a.question - b.question,
                            )}
                          >
                            {(a) => (
                              <span>
                                {answerMark(a)}{' '}
                                <b data-state={a.yes ? 'good' : 'bad'}>
                                  {a.yes ? 'Yes' : 'No'}
                                </b>
                              </span>
                            )}
                          </For>
                          <Show when={row.player}>
                            <span>
                              Rated in <b data-state="good">Yes</b>
                            </span>
                          </Show>
                          <Ago time={row.time} />
                        </Meta>
                      }
                    />
                  );
                }}
              </For>
              <For each={sent().finishedRoleAsks}>
                {(role) => (
                  <Row
                    title={`${role === 'trainer' ? 'Trainer' : 'Manager'} ask`}
                    tail={<Chip status="Done" />}
                    sub={`You're a ${role}`}
                  />
                )}
              </For>
              <For each={sent().finished}>
                {(x) => (
                  <Row
                    title={askee(x.to)}
                    tail={<Chip status="Answered" />}
                    sub={
                      <Meta>
                        <span>{sentKindName(x.request)} ask</span>
                        <Ago time={x.time} />
                      </Meta>
                    }
                  />
                )}
              </For>
            </Section>
          </Show>
          <p class="a-text" data-variant="muted">
            {queue().active.length
              ? queue().incoming.some((x) => x.status === 'Seated')
                ? 'Seated: can hold threshold-council tickets.'
                : 'Answer when you’re ready.'
              : 'You’re done here.'}
          </p>
        </div>
      </div>
    </Show>
  );
}

const yesCount = (asks: { answered: string }[]) =>
  asks.filter((x) => x.answered === 'Yes').length;

const deferredWhat = (type: string) =>
  type === 'player'
    ? 'Wants to be a player'
    : type === 'trainer'
      ? 'Rate as trainer'
      : 'Asked you';
