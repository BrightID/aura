import { createSignal, For, Index, Show } from "solid-js";

// A made-up vote: owners[i] is the person who owns wallet i. Person 0 owns 7
// wallets and votes yes; persons 1, 2 and 3 own 2, 2 and 1 wallets and vote
// no. The wallets are mixed, as a vote would list them, not sorted by owner.
const owners = [0, 1, 0, 2, 0, 0, 3, 1, 0, 2, 0, 0];
const people = [0, 1, 2, 3];
const votesYes = (owner: number) => owner === 0;
// A wallet after its person's first one: not counted when counting people.
const isExtra = (index: number) =>
  owners.slice(0, index).includes(owners[index]);
const EXTRA = owners.filter((_, index) => isExtra(index)).length;

function tilePlace(index: number, grouped: boolean) {
  if (!grouped) {
    // Two rows of six.
    return {
      "grid-row": `${Math.floor(index / 6) + 1}`,
      "grid-column": `${(index % 6) + 1}`,
    };
  }
  // One row per person, after the person's label.
  const owner = owners[index];
  const rank = owners.slice(0, index).filter((o) => o === owner).length;
  return { "grid-row": `${owner + 1}`, "grid-column": `${rank + 2}` };
}

function VoteDemo() {
  const [grouped, setGrouped] = createSignal(false);
  // The person whose wallets are lit: by hovering with a mouse, or by tapping.
  const [lit, setLit] = createSignal<number | null>(null);
  // Whether the last press on a wallet was a touch or pen, not a mouse.
  const press = { touched: false };

  const unit = (count: number) =>
    grouped()
      ? count === 1
        ? "person"
        : "people"
      : count === 1
        ? "wallet"
        : "wallets";
  const tally = () => {
    const voters = grouped() ? people : owners;
    const yes = voters.filter(votesYes).length;
    return { yes, no: voters.length - yes, total: voters.length };
  };

  // Moves each wallet from its old place and size to its new ones: measure,
  // switch the layout, measure again, then animate from the old place back.
  const regroup = (next: boolean) => {
    if (next === grouped()) return;
    const tiles = [...document.querySelectorAll<HTMLElement>(".vote-tile")];
    const before = tiles.map((tile) => tile.getBoundingClientRect());
    // If the last move is still running, its offset would be measured into
    // the new layout too, and the wallets would jump. Cancel it after
    // measuring, so the new move starts from where each wallet is drawn.
    // Colour transitions are left to finish.
    for (const tile of tiles)
      for (const move of tile.getAnimations())
        if (!(move instanceof CSSTransition)) move.cancel();
    setGrouped(next);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    tiles.forEach((tile, i) => {
      const after = tile.getBoundingClientRect();
      // Rects are in screen pixels. On large screens app.css sets CSS zoom on
      // the page, so convert back to the tile's own pixels.
      const zoom = tile.offsetWidth / after.width;
      const dx = (before[i].left - after.left) * zoom;
      const dy = (before[i].top - after.top) * zoom;
      const size = before[i].width / after.width;
      tile.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${size})` },
          { transform: "none" },
        ],
        {
          duration: 550,
          delay: i * 15,
          easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
          fill: "backwards",
        },
      );
    });
  };

  return (
    <div class="vote-demo" data-reveal>
      <p class="eyebrow">ILLUSTRATION / A GOVERNANCE VOTE</p>
      <h3>One person, seven wallets.</h3>
      <div class="vote-body">
        <div class="vote-ballot">
          <div class="toggle" role="group" aria-label="Count the vote by">
            <button
              type="button"
              aria-pressed={!grouped()}
              onClick={() => regroup(false)}
            >
              Count wallets
            </button>
            <button
              type="button"
              aria-pressed={grouped()}
              onClick={() => regroup(true)}
            >
              Count people
            </button>
          </div>
          <div
            class="vote-grid"
            classList={{ "is-grouped": grouped(), "is-lit": lit() !== null }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setLit(null);
            }}
            aria-hidden="true"
          >
            <Show when={grouped()}>
              <For each={people}>
                {(person) => (
                  <span
                    class="vote-person"
                    style={{ "grid-row": `${person + 1}` }}
                  >
                    PERSON {person + 1}
                  </span>
                )}
              </For>
            </Show>
            <Index each={owners}>
              {(owner, index) => (
                <span
                  class="vote-tile"
                  classList={{
                    "is-yes": votesYes(owner()),
                    "is-same": lit() === owner(),
                    "is-extra": isExtra(index),
                  }}
                  style={tilePlace(index, grouped())}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setLit(owner());
                  }}
                  onPointerDown={(event) => {
                    press.touched = event.pointerType !== "mouse";
                  }}
                  // A tap toggles on click, not pointerdown: pointerdown also
                  // starts every scroll, and click never follows a scroll.
                  onClick={() => {
                    if (press.touched)
                      setLit(lit() === owner() ? null : owner());
                  }}
                >
                  {votesYes(owner()) ? "✓" : "✕"}
                </span>
              )}
            </Index>
          </div>
          <p class="vote-hint">
            {grouped() ? (
              `${EXTRA} extra wallets are not counted.`
            ) : (
              <>
                <span class="on-mouse">Hover</span>
                <span class="on-touch">Tap</span> a wallet to light up the other
                wallets of the same person.
              </>
            )}
          </p>
        </div>
        <div class="vote-tally" aria-live="polite">
          <p class="eyebrow">COUNTED BY {grouped() ? "PERSON" : "WALLET"}</p>
          <p class="vote-verdict">
            {grouped() ? (
              <>
                The proposal <em>fails.</em>
              </>
            ) : (
              <>
                The proposal <em>passes.</em>
              </>
            )}
          </p>
          <p class="vote-note">
            {grouped()
              ? "With Aura, each verified person counts once: one for, three against."
              : "One person with seven wallets outvotes three people."}
          </p>
          <div class="vote-bar">
            <span>
              Yes · {tally().yes} {unit(tally().yes)}
            </span>
            <i style={{ width: `${(tally().yes / tally().total) * 100}%` }} />
          </div>
          <div class="vote-bar is-no">
            <span>
              No · {tally().no} {unit(tally().no)}
            </span>
            <i style={{ width: `${(tally().no / tally().total) * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WhyAura() {
  return (
    <section id="why" class="why-section">
      <div class="page-width">
        <p class="eyebrow">01 / THE MISSING PIECE</p>
        <div class="editorial-grid" data-reveal>
          <h2>
            Permissionless
            <br />
            doesn’t have to mean
            <br />
            <em>personless.</em>
          </h2>
          <div class="editorial-copy">
            <p>
              A wallet can sign a transaction. It can’t tell you whether another
              hundred wallets belong to the same person.
            </p>
            <p>
              Aura adds a human signal. Independent participants evaluate people
              through the BrightID social graph, giving projects a shared basis
              for human verification.
            </p>
            <a class="text-link" href="/core">
              Explore Aura Core <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
        <VoteDemo />
        <div class="protocol-principles">
          <div data-reveal>
            <span class="eyebrow">DISTRIBUTED</span>
            <h3>People do the evaluating.</h3>
            <p>
              Verification comes from a network of participants, rather than one
              company making every decision.
            </p>
          </div>
          <div data-reveal>
            <span class="eyebrow">CONFIGURABLE</span>
            <h3>Your project sets the bar.</h3>
            <p>
              Choose the verification requirements that fit your community and
              the action you’re protecting.
            </p>
          </div>
          <div data-reveal>
            <span class="eyebrow">CONNECTED</span>
            <h3>Built on real relationships.</h3>
            <p>
              BrightID connections anchor the evaluation process. No government
              ID or biometric scan required.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
