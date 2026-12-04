import {
  useLocation,
  useNavigate,
  type RouteSectionProps,
} from '@solidjs/router';
import { For, Show, createEffect, createSignal } from 'solid-js';
import { useApp } from '@/app';
import Icon from '@aura/ui/icon-solid';
import { isLivePath } from '@/live/config';
import { deriveRequestQueue } from '@/model/derive';
import { PERSONAS, label, personaLabel } from '@/model/view';

/** The header, the Practice drawer and the tabs around every page. */
export default function Shell(props: RouteSectionProps) {
  const app = useApp();
  const { api, sync } = app;
  const navigate = useNavigate();
  // The live routes send real answers to the node, so on them the header says
  // Live, not Practice, and hides the button that picks a practice person.
  const location = useLocation();
  const live = () => isLivePath(location.pathname, import.meta.env.BASE_URL);
  const atHome = () =>
    location.pathname.replace(/\/$/, '') ===
    import.meta.env.BASE_URL.replace(/\/$/, '');
  // True on Requests and on the /answer and /past pages its rows open, so
  // the Requests tab keeps aria-current="page" on all three.
  const inRequests = () =>
    /\/(requests|answer|past)(\/|$)/.test(
      location.pathname.slice(import.meta.env.BASE_URL.length - 1),
    );
  const persona = () => api.state.persona;
  const waiting = () =>
    persona() === 'newcomer'
      ? 0
      : deriveRequestQueue(api, persona()).active.length;
  const [drawer, setDrawer] = createSignal<HTMLDialogElement>();
  createEffect(() => {
    const dialog = drawer();
    if (!dialog) return;
    if (!app.practiceOpen()) dialog.close();
    else if (!dialog.open) dialog.showModal();
  });

  const created = () => Object.keys(api.state.identities);
  const inUse = (id: string) =>
    !!sync
      ?.here()
      .some((x) => x.browserId !== sync.browserId && x.persona === id);
  const here = () =>
    sync ? new Set(sync.here().map((x) => x.browserId)).size : 0;
  const name = () =>
    persona() === 'newcomer' ? 'Pick a person' : label(api, persona());
  /** One person in the drawer's list; picking it closes the drawer. */
  const personRow = (id: string, text: string) => (
    <button
      type="button"
      class="vouch-row w-full text-left"
      data-tap
      aria-pressed={persona() === id}
      onClick={() => choose(id)}
    >
      <span class="a-avatar" data-size="sm" aria-hidden="true">
        {text.slice(0, 1).toUpperCase()}
      </span>
      <span class="min-w-0 flex-1 truncate">{text}</span>
      <Show when={inUse(id)}>
        <span class="a-badge" data-size="sm" data-variant="secondary">
          in use
        </span>
      </Show>
      <Show when={persona() === id}>
        <Icon name="check" class="text-primary" />
      </Show>
    </button>
  );
  // Tapping the person already chosen only closes the drawer, so the page
  // stays where it was.
  const choose = (id: string) => {
    app.setPracticeOpen(false);
    if (id === persona()) return;
    app.setPersona(id);
    navigate(app.href('/'));
  };

  const [teamCode, setTeamCode] = createSignal('');
  const [resetError, setResetError] = createSignal('');
  const resetRoom = async (e: SubmitEvent) => {
    e.preventDefault();
    setResetError('');
    try {
      if (!(await sync!.reset(teamCode()))) setResetError('Wrong team code');
    } catch {
      // A network failure needs no message here: the room sync's status line
      // in this drawer already reads "Not synced · retrying".
    }
  };

  return (
    // At Tailwind's lg width (1024px) and up, the Home and Requests tabs move
    // into a left sidebar beside the page; below that they are a bar above it.
    <div class="vouch-app mx-auto flex max-w-md flex-col gap-4 p-4 lg:grid lg:max-w-4xl lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-x-8 lg:p-8">
      <header class="flex items-center justify-between gap-2 lg:col-span-2">
        <span class="flex items-center gap-2">
          <span class="a-head" data-level="4">
            Vouch
          </span>
          <span class="a-badge" data-size="xs" data-variant="secondary">
            {live() ? 'Live' : 'Practice'}
          </span>
        </span>
        <Show when={!live()}>
          <button
            type="button"
            class="a-button min-w-0"
            data-variant="outline"
            data-size="sm"
            aria-expanded={app.practiceOpen()}
            aria-controls="practice-drawer"
            aria-label={`Practice: ${name()}${sync ? `, room ${app.room}, ${here()} here` : ''}`}
            onClick={() => app.setPracticeOpen(true)}
          >
            <Show
              when={persona() !== 'newcomer'}
              fallback={<Icon name="user" />}
            >
              <span class="a-avatar" data-size="sm" aria-hidden="true">
                {name().slice(0, 1).toUpperCase()}
              </span>
            </Show>
            <span class="truncate">{name()}</span>
            <Show when={sync}>
              <span class="a-badge" data-size="xs" data-variant="secondary">
                <Icon name="users" /> {here()}
              </span>
            </Show>
          </button>
        </Show>
      </header>
      <dialog
        ref={setDrawer}
        id="practice-drawer"
        class="a-sheet"
        aria-labelledby="practice-title"
        onClose={() => app.setPracticeOpen(false)}
      >
        <div class="flex items-center justify-between">
          <h2 id="practice-title" class="a-head" data-level="4">
            Practice
          </h2>
          <button
            type="button"
            class="a-button"
            data-variant="ghost"
            data-size="sm"
            onClick={() => app.setPracticeOpen(false)}
          >
            Close
          </button>
        </div>
        <p class="a-text" data-variant="muted">
          Everything here is practice. Nothing touches the real BrightID
          network.
        </p>
        <Show when={sync}>
          {(room) => (
            <p class="a-text" data-variant="small" role="status">
              Room {app.room} · {here()} here
              {room().status() ? ` · ${room().status()}` : ''}
            </p>
          )}
        </Show>
        <section class="flex flex-col gap-1" aria-labelledby="person-title">
          <h3 id="person-title" class="a-head" data-level="5">
            Person
          </h3>
          <div class="vouch-list">
            {personRow('newcomer', 'Newcomer — not signed in')}
            <For each={PERSONAS}>
              {(id) => personRow(id, personaLabel(api, id))}
            </For>
          </div>
        </section>
        <Show when={created().length}>
          <section class="flex flex-col gap-1" aria-labelledby="created-title">
            <h3 id="created-title" class="a-head" data-level="5">
              New on this call
            </h3>
            <div class="vouch-list">
              <For each={created()}>
                {(id) => personRow(id, personaLabel(api, id))}
              </For>
            </div>
          </section>
        </Show>
        <Show
          when={sync}
          fallback={
            <button
              type="button"
              class="a-button"
              data-variant="secondary"
              onClick={() => {
                app.resetPractice();
                app.setPracticeOpen(false);
                navigate(app.href('/'));
              }}
            >
              Reset practice
            </button>
          }
        >
          <form class="flex flex-col gap-2" onSubmit={resetRoom}>
            <p class="a-text" data-variant="small">
              Practice people go back to the start. Real people who joined, and
              what passed between them, stay.
            </p>
            <label class="a-field">
              Team code
              <input
                class="a-input"
                type="text"
                autocomplete="off"
                required
                value={teamCode()}
                onInput={(e) => setTeamCode(e.currentTarget.value)}
              />
            </label>
            <button type="submit" class="a-button" data-variant="secondary">
              Reset this room to the start
            </button>
            <p class="a-text" data-variant="small" role="status">
              {resetError()}
            </p>
          </form>
        </Show>
      </dialog>
      {/* A newcomer has only the Home tab. On Home itself that one tab
          leads nowhere, so the bar is hidden there. Every other page keeps
          it, so a newcomer can get back to Home from Requests or an answer
          page. A newcomer lands there by opening a link, or when a practice
          room is reset, which makes everyone in it a newcomer where they
          stand. */}
      <Show when={persona() !== 'newcomer' || !atHome()}>
        <nav
          class="a-tabs lg:sticky lg:top-8 lg:flex-col lg:self-start lg:bg-transparent lg:bg-none lg:p-0 lg:shadow-none"
          aria-label="App pages"
        >
          {/* Both tabs are plain <a>, not the router's <A>, and this code
            sets their aria-current. Home's comes from atHome(), which is
            true at both /vouch and /vouch/. <A end> would resolve its link
            to /vouch, never match the address /vouch/, and never mark Home.
            Requests' comes from inRequests(), which also covers the /answer
            and /past pages.
            The router still handles a click on a plain <a> without a page
            load, but only when the href starts with its base, /vouch/. So
            each href is BASE_URL plus the page (app.href only adds ?room=).
            A bare '/requests' would load a page outside Vouch. */}
          <a
            class="a-tab lg:flex-none lg:justify-start"
            href={app.href(import.meta.env.BASE_URL)}
            aria-current={atHome() ? 'page' : undefined}
          >
            <Icon name="house" />
            Home
          </a>
          <Show when={persona() !== 'newcomer'}>
            <a
              class="a-tab lg:flex-none lg:justify-start"
              href={app.href(import.meta.env.BASE_URL + 'requests')}
              aria-current={inRequests() ? 'page' : undefined}
              aria-label={`Requests, ${waiting()} waiting`}
            >
              <Icon name="inbox" />
              Requests
              <Show when={waiting()}>
                <span class="a-badge" data-size="xs" aria-hidden="true">
                  {waiting()}
                </span>
              </Show>
            </a>
          </Show>
        </nav>
      </Show>
      {/* From lg width the shell is a two-column grid: the tab bar, then
          the page. lg:col-start-2 keeps the page in the second column when
          the tab bar is hidden (a newcomer on Home); without it the page
          would move into the narrow first column. */}
      <main class="vouch-main flex min-w-0 flex-col gap-4 lg:col-start-2">
        {props.children}
      </main>
    </div>
  );
}
