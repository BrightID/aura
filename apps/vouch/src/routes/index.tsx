import { A } from '@solidjs/router';
import { For, Match, Show, Switch, type JSX } from 'solid-js';
import { roleIcon } from '@aura/domain/labels';
import { useApp } from '@/app';
import Icon from '@aura/ui/icon-solid';
import { Ago, Card, Chip, Meta, Row } from '@/components';
import { deriveRequestQueue } from '@/model/derive';
import {
  askName,
  askStatus,
  chipName,
  homeCard,
  isOperator,
  label,
  operatorAsked,
  operatorNo,
  operatorYes,
  requestKinds,
  roleChips,
  sharedControlDone,
} from '@/model/view';

const KIND_NAMES = {
  player: 'player ask',
  trainer: 'trainer ask',
  manager: 'manager ask',
  operator: 'node operator question',
};

// Node operator is a vouch-only role, so its icon lives here.
const ROLE_ICON = { ...roleIcon, operator: 'badge-check' };

/** One step of the node operator setup, ticked when done. */
const Step = (props: { done: boolean; children: JSX.Element }) => (
  <li class="flex items-center gap-2">
    <span data-state={props.done ? 'good' : 'dim'}>
      <Icon name={props.done ? 'circle-check' : 'circle'} />
    </span>
    <span class="flex-1">{props.children}</span>
    <span class="sr-only">{props.done ? 'done' : 'not done'}</span>
  </li>
);

const Title = (props: { children: string; bad?: boolean }) => (
  <h2
    class="a-head flex items-center gap-2"
    data-level="4"
    data-state={props.bad ? 'bad' : undefined}
  >
    <Show when={props.bad}>
      <Icon name="circle-alert" />
    </Show>
    {props.children}
  </h2>
);

export default function Home() {
  const { api, setPracticeOpen } = useApp();
  const p = () => api.state.persona;
  return (
    <Show
      when={p() !== 'newcomer'}
      fallback={
        <Card>
          <Title>Welcome to Vouch</Title>
          <p class="a-text">
            In Vouch, people answer for each other: whether someone should be a
            player, a trainer or a manager, and whether a node operator can be
            trusted with a key.
          </p>
          <p class="a-text" data-variant="muted">
            Pick a person in Practice to see Vouch as they do.
          </p>
          <button
            type="button"
            class="a-button self-start"
            onClick={() => setPracticeOpen(true)}
          >
            <Icon name="user" />
            Pick a person
          </button>
        </Card>
      }
    >
      <SignedIn p={p()} />
    </Show>
  );
}

function SignedIn(props: { p: string }) {
  const { api, href } = useApp();
  const chips = () => roleChips(api, props.p);
  const queue = () => deriveRequestQueue(api, props.p);
  const nodes = () => api.disclosure.get(props.p).nodes;
  const asked = () => operatorAsked(api, props.p);
  const yes = () => operatorYes(api, props.p);
  const card = () => homeCard(api, props.p);

  const nodeRows = () => (
    <For each={nodes()}>
      {(node, i) => (
        <Row
          title={`Node ${i() + 1}`}
          sub={
            <Meta>
              <span>{node.location}</span>
              <Ago time={node.added} />
            </Meta>
          }
        />
      )}
    </For>
  );
  // What the operator told us, as label and value side by side.
  const setup = () => (
    <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-border pt-3 text-sm">
      <For each={nodes()}>
        {(node, i) => (
          <>
            <dt class="text-muted-foreground">Node {i() + 1}</dt>
            <dd>{node.location}</dd>
          </>
        )}
      </For>
      <dt class="text-muted-foreground">Shared control</dt>
      <dd>
        {api.disclosure
          .get(props.p)
          .controlRelationships.map((id) => label(api, id))
          .join(', ') || 'Just me'}
      </dd>
    </dl>
  );
  const asks = () => (
    <Show when={asked().length}>
      <section class="flex flex-col gap-1">
        <h3 class="a-head" data-level="5">
          Your asks
        </h3>
        <div class="vouch-list">
          <For each={asked()}>
            {(x) => (
              <Row
                title={askName(api, x)}
                tail={<Chip status={askStatus(api, props.p, x.to)} />}
                sub={<Ago time={x.time} />}
              />
            )}
          </For>
        </div>
      </section>
    </Show>
  );

  return (
    <>
      <h1 class="a-head" data-level="2">
        Hi, {label(api, props.p)}
      </h1>
      <Show when={chips().items.length}>
        <div class="flex flex-wrap gap-2" aria-label="Your roles">
          <For each={chips().items}>
            {(chip) => (
              <span class="a-badge role-chip gap-1" data-role={chip.role}>
                <span class="role-word" data-role={chip.role}>
                  <Icon name={ROLE_ICON[chip.role]} />
                </span>
                {chipName(chip.role)}
                <Show
                  when={chip.state}
                  fallback={chip.level ? ` L${chip.level}` : ''}
                >
                  {' · '}
                  <span
                    data-state={
                      chip.state === 'seated'
                        ? 'good'
                        : chip.state === 'held back'
                          ? 'bad'
                          : 'dim'
                    }
                  >
                    {chip.state}
                  </span>
                </Show>
              </span>
            )}
          </For>
        </div>
        <Show when={chips().openAsk}>
          {(ask) => (
            <A class="vouch-link" href={href('/requests')}>
              {ask().role === 'trainer' ? 'Trainer' : 'Manager'} ask ·{' '}
              {ask().yes} of {ask().required} Yes <Icon name="arrow-right" />
            </A>
          )}
        </Show>
      </Show>
      <Show when={queue().active.length}>
        <A
          class="a-card flex items-center gap-4 no-underline"
          data-variant="default"
          data-interactive
          href={href('/requests')}
        >
          <span class="a-head" data-level="2">
            {queue().active.length}
          </span>
          <span class="flex min-w-0 flex-1 flex-col gap-1">
            <span class="font-medium">
              {queue().active.length === 1
                ? 'Request waiting on you'
                : 'Requests waiting on you'}
            </span>
            <span class="flex flex-wrap gap-1" aria-label="Requests by kind">
              <For
                each={Object.entries(requestKinds(queue().active)).filter(
                  ([, n]) => n,
                )}
              >
                {([kind, n]) => (
                  <span
                    class="a-badge role-chip"
                    data-size="sm"
                    data-role={kind}
                  >
                    {n} {KIND_NAMES[kind as keyof typeof KIND_NAMES]}
                    {n === 1 ? '' : 's'}
                  </span>
                )}
              </For>
            </span>
          </span>
          <Icon name="chevron-right" class="text-muted-foreground" />
        </A>
      </Show>
      <Show when={!queue().active.length && !isOperator(api, props.p)}>
        <p class="a-text flex items-center gap-2" data-variant="muted">
          <Icon name="inbox" />
          Nothing waiting on you right now.
        </p>
      </Show>
      {/* An operator sees the setup checklist until homeCard() returns
          all-set or held-back; then the card for that result, in the Switch
          below, replaces it. homeCard()'s other results (choose-role,
          list-nodes, more-nodes, shared-control, player, trainer, manager)
          have no card of their own in the Switch yet: each card would open
          a setup flow Vouch does not have. Add each card together with its
          flow. */}
      <Show
        when={
          isOperator(api, props.p) &&
          card() !== 'all-set' &&
          card() !== 'held-back'
        }
      >
        <Card>
          <Show when={card() === 'waiting'}>
            <p class="a-text flex items-center gap-2" data-state="good">
              <Icon name="circle-check" />
              You've done your part. Now we wait for their answers.
            </p>
          </Show>
          <h2 class="a-head" data-level="4">
            Node operator setup
          </h2>
          <Show when={yes() < 2}>
            <p class="a-text" data-variant="muted">
              You'll need 2 endorsements to run a node.
            </p>
          </Show>
          <ul class="flex flex-col gap-2 text-sm">
            <Step done>Key</Step>
            <Step done={!!nodes().length}>Nodes</Step>
            <Step done={sharedControlDone(api, props.p)}>Shared control</Step>
            <Step done={yes() >= 2}>
              <span class="flex flex-col gap-1">
                <Meta>
                  <span>Endorsed {yes()} of 2 Yes</span>
                  <Show when={asked().length}>
                    <span>{asked().length} asked</span>
                  </Show>
                </Meta>
                <progress
                  class="a-progress"
                  value={Math.min(yes(), 2)}
                  max={2}
                  aria-label="Endorsements"
                />
              </span>
            </Step>
          </ul>
          <Show when={card() === 'waiting' || card() === 'get-endorsed'}>
            {setup()}
            {asks()}
          </Show>
        </Card>
      </Show>
      <Switch>
        <Match when={card() === 'held-back'}>
          <Card>
            <Title bad>Held back by a No</Title>
            <p class="a-text" data-variant="muted">
              {label(api, operatorNo(api, props.p)!.r)} answered No on{' '}
              {operatorNo(api, props.p)!.question}
            </p>
          </Card>
        </Match>
        <Match when={card() === 'all-set'}>
          <Card>
            <Title>You're all set as a node operator</Title>
            <div class="vouch-list">{nodeRows()}</div>
            <A class="vouch-link" href={href('/partner')}>
              What Interfold sees <Icon name="arrow-right" />
            </A>
          </Card>
        </Match>
      </Switch>
    </>
  );
}
