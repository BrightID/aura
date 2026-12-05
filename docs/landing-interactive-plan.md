# Landing page — make it interactive

## Goal

Before this plan, the landing page (`apps/landing/src/lib/components/*`) had two interactive parts: the mobile menu and the FAQ `<details>`, and `app.css` had no motion. The interactions below are built; they show how Aura works. Each one follows these rules from `docs/landing-redesign-plan.md`: no glow, no gradients, no invented metrics and no fake live network data, and every illustration stays labelled as conceptual.

## Work, in order of value

### 1. Hero diagram as a four-step story (`Hero.tsx`)

- The diagram shows evaluators, the person being verified, Aura, governance and applications. Four step buttons sit under it: Connect, Evaluate, Combine and Check. Each step lights its part of the network, with dashes flowing along the active connections, and puts one sentence above the buttons. From Combine on, the person carries a "LEVEL 2" tag, inside a diagram labelled conceptual.
- The steps play in turn, about five seconds each, and a bar fills over the current step. They pause while the diagram is hovered or focused, and until the step buttons are on screen. Clicking a step stops the autoplay.
- With reduced motion turned on, the steps don't play and there is no progress bar; a visitor moves through them by clicking.

### 2. A governance vote, counted two ways (`WhyAura.tsx`)

- A made-up vote: one person with 7 wallets votes yes, and three people with 5 wallets between them vote no. It is labelled "Illustration".
- Counted by wallet, the proposal passes 7–5. **Count people** moves the wallets into one row per person, fades each person's extra wallets ("8 extra wallets are not counted") and the tally becomes 1–3, so the proposal fails.
- Hovering or tapping a wallet lights up the other wallets of the same person.

### 3. Use cases (`UseCases.tsx`)

- The three cards keep their text visible and invert colours on hover. Tabs were tried and dropped: they hid two of the three descriptions behind clicks, and on mobile the text appeared far from the card that was tapped.

### 4. Integration stepper (`HowItWorks.tsx`)

- One of the three steps is active at a time. The active step is the one crossing the middle of the screen, found with the observer helper from item 6. Hovering a step, or tabbing to its link, also makes it active.
- The `.integration-flow` stage that matches the active step lights up. The three stages are YOUR APP, AURA VERIFICATION and YOUR PARTICIPATION RULES.
- On wide screens the left column stays in view while the steps scroll past, so the lit stage sits beside the active step. On mobile the flow and the steps are never on screen together, so each step shows its own stage name instead.
- Not planned: a tab showing integration code. Its code would have to match the real `packages/sdk` API and stay in step with the docs. A link to the docs covers this for now.

### 5. Animated FAQ (`FAQ.tsx`, `app.css`)

- Copy the `interpolate-size` / `::details-content` block from `apps/vouch/src/index.css:291-312`, so answers slide open. The `+` turns into `×` while an answer is open. This needs CSS only.

### 6. Scroll reveal and active navigation (new `src/lib/interact.ts`)

- A small helper, `useInView(el, cb)`, wraps `IntersectionObserver`.
- Sections marked `data-reveal` fade up as they enter the screen. Their children follow one after another, with a short delay between each.
- The header stays at the top of the screen and links to all four sections. `Home.tsx` uses the same helper to report which section is in view, and `Header.tsx` gives that section's link `aria-current="true"`.

### 7. Small touches (`app.css`)

- An `.action` button shrinks to 98% while pressed.
- The `↗` arrow of a `.text-link` moves slightly on hover.
- Each of these has a matching `:focus-visible` style.

## Rules for every item

- Use only Solid signals, CSS and `IntersectionObserver`, with no new dependencies.
- Every control works from the keyboard, through `button`, `aria-pressed` or `aria-selected`. Focus shows the same state as hover.
- A single `@media (prefers-reduced-motion: reduce)` block turns off all motion, as `packages/ui/CLAUDE.md` asks.
- No OpenSpec change is needed. `openspec/config.yaml` exempts screens, and nothing changes in how the host app routes to remote apps, or in the API.

## Files

| File                                | Change                                            |
| ----------------------------------- | ------------------------------------------------- |
| `src/lib/components/Hero.tsx`       | the four steps                                    |
| `src/lib/components/WhyAura.tsx`    | the vote                                          |
| `src/lib/components/UseCases.tsx`   | data-reveal only                                  |
| `src/lib/components/HowItWorks.tsx` | the stepper                                       |
| `src/lib/components/Header.tsx`     | the active link                                   |
| `src/lib/interact.ts`               | new: the section signal, `useInView`, `useReveal` |
| `src/app.css`                       | states, keyframes and the reduced-motion block    |

## Validation

- In `apps/landing`, `bun run build` and `bun run check-types` pass.
- Checked by hand at 320, 390, 768, 1024 and 1440 px: no horizontal overflow, and every new control can be reached and used with Tab. With reduced motion turned on, nothing moves.

## Open questions

1. Does "interactive" mean explorable explanations, as planned above, or live features? An example of a live feature is a lookup of a BrightID user's verification level against the Aura node. That would need a new API endpoint, so it would get its own plan.
