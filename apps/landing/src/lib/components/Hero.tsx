import { createSignal, For } from "solid-js";
import { useInView } from "../interact";

type Node = "evaluators" | "person" | "aura" | "governance" | "apps";
type Kind = "connect" | "assess" | "in" | "out";

// Points of the diagram: four evaluators (E1-E4), the person being verified
// (P), Aura at the centre (C), governance (G) and applications (A). Each edge runs in the
// direction its dashes flow.
const E1 = "82 142";
const E2 = "204 92";
const E3 = "82 355";
const E4 = "210 435";
const P = "140 250";
const C = "260 260";
const G = "423 165";
const A = "417 385";

const edges: [string, string, Kind][] = [
  [E1, E2, "connect"],
  [E1, E3, "connect"],
  [E3, E4, "connect"],
  [E1, P, "connect"],
  [E3, P, "connect"],
  [E1, P, "assess"],
  [E2, P, "assess"],
  [E3, P, "assess"],
  [E4, P, "assess"],
  [E1, C, "in"],
  [E2, C, "in"],
  [E3, C, "in"],
  [E4, C, "in"],
  [C, G, "out"],
  [C, A, "out"],
];

const steps: {
  label: string;
  title: string;
  text: string;
  edges: Kind[];
  nodes: Node[];
}[] = [
  {
    label: "CONNECT",
    title: "People connect.",
    text: "Everyone, including the person being verified, makes connections in BrightID.",
    edges: ["connect"],
    nodes: ["evaluators", "person"],
  },
  {
    label: "EVALUATE",
    title: "People evaluate.",
    text: "Independent evaluators assess a person they know. No single company decides.",
    edges: ["assess"],
    nodes: ["evaluators", "person"],
  },
  {
    label: "COMBINE",
    title: "Aura combines.",
    text: "The evaluations combine into a verification level for that person.",
    edges: ["in"],
    nodes: ["evaluators", "person", "aura"],
  },
  {
    label: "CHECK",
    title: "Projects check.",
    text: "Governance and apps read the person’s level before a vote counts or access opens.",
    edges: ["out"],
    nodes: ["person", "aura", "governance", "apps"],
  },
];

const MONO = "'DM Mono', monospace";

export default function Hero() {
  const [step, setStep] = createSignal(0);
  // The steps play in turn until a visitor picks one. They pause while the
  // pointer is over the figure, while keyboard focus is on a step button, and
  // until the step buttons are on screen.
  const [manual, setManual] = createSignal(false);
  const [hovered, setHovered] = createSignal(false);
  const [focused, setFocused] = createSignal(false);
  const [offscreen, setOffscreen] = createSignal(true);
  useInView(
    () => document.querySelector(".step-list"),
    (inView) => setOffscreen(!inView),
  );

  const pick = (index: number) => {
    setManual(true);
    setStep(index);
  };
  const lit = (name: Node) => ({
    get classList() {
      return { node: true, "is-lit": steps[step()].nodes.includes(name) };
    },
  });

  return (
    <section class="hero page-width">
      <div class="hero-copy">
        <p class="eyebrow">
          <span class="small-dot" /> DECENTRALIZED HUMAN VERIFICATION
        </p>
        <h1>
          Human trust.
          <br />
          <em>
            Open
            <br />
            infrastructure.
          </em>
        </h1>
        <p class="hero-description">
          Build for people, not an endless supply of wallets. Aura brings
          community-driven human verification to decentralized apps, governance,
          and shared resources.
        </p>
        <div class="hero-actions">
          <a class="action" href="/docs">
            Build with Aura <span aria-hidden="true">↗</span>
          </a>
          <a class="text-link" href="/interface/login">
            Get verified <span aria-hidden="true">↗</span>
          </a>
        </div>
        <p class="hero-note">Built on BrightID. Evaluated by people.</p>
      </div>
      <figure
        class="trust-figure"
        classList={{
          "is-manual": manual(),
          "is-paused": hovered() || focused() || offscreen(),
        }}
        data-step={step()}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocusIn={() => setFocused(true)}
        onFocusOut={() => setFocused(false)}
      >
        <div class="figure-heading">
          <span>NETWORK / HUMAN TRUST</span>
          <span>CONCEPTUAL MAP · NOT LIVE DATA</span>
        </div>
        <svg
          viewBox="0 0 520 520"
          role="img"
          aria-labelledby="connection-title connection-description"
        >
          <title id="connection-title">How Aura verification works</title>
          <desc id="connection-description">
            People connect in BrightID. Independent evaluators assess a person
            they know, and Aura combines the evaluations into a verification
            level for that person, which governance and applications check. This
            is a conceptual diagram, not live network activity.
          </desc>
          <g fill="none" stroke="#303431" stroke-width="1">
            <path d="M0 130H520M0 260H520M0 390H520M130 0V520M260 0V520M390 0V520" />
            <path d="M0 0L520 520M520 0L0 520" stroke-dasharray="2 8" />
          </g>
          <g class="edges" fill="none">
            <For each={edges}>
              {([from, to, kind]) => (
                <path
                  d={`M${from}L${to}`}
                  classList={{
                    [`is-${kind}`]: true,
                    "is-lit": steps[step()].edges.includes(kind),
                  }}
                />
              )}
            </For>
          </g>
          <g {...lit("evaluators")}>
            <g fill="#161a17" stroke="#a0aa97" stroke-width="1.5">
              <path d="m82 109 29 17v33l-29 17-29-17v-33Z" />
              <path d="m204 59 29 17v33l-29 17-29-17V76Z" />
              <path d="m82 322 29 17v33l-29 17-29-17v-33Z" />
              <path d="m210 402 29 17v33l-29 17-29-17v-33Z" />
            </g>
            <g fill="#d7dfcd">
              <circle cx="82" cy="135" r="6" />
              <path d="M71 153q0-14 11-14t11 14Z" />
              <circle cx="204" cy="85" r="6" />
              <path d="M193 103q0-14 11-14t11 14Z" />
              <circle cx="82" cy="348" r="6" />
              <path d="M71 366q0-14 11-14t11 14Z" />
              <circle cx="210" cy="428" r="6" />
              <path d="M199 446q0-14 11-14t11 14Z" />
            </g>
            <g fill="#aab3a2" font-family={MONO} font-size="12">
              <text x="15" y="84">
                INDEPENDENT
              </text>
              <text x="15" y="100">
                EVALUATORS
              </text>
            </g>
          </g>
          <g {...lit("person")}>
            <path
              d="m140 217 29 17v33l-29 17-29-17v-33Z"
              fill="#161a17"
              stroke="#d9fa62"
              stroke-width="1.5"
            />
            <circle cx="140" cy="243" r="6" fill="#d9fa62" />
            <path d="M129 261q0-14 11-14t11 14Z" fill="#d9fa62" />
            {/* A rect in the diagram's background colour hides the lines behind the label. */}
            <rect x="110" y="288" width="60" height="16" fill="#141714" />
            <text
              x="140"
              y="300"
              fill="#d9fa62"
              font-family={MONO}
              font-size="12"
              text-anchor="middle"
            >
              PERSON
            </text>
            <g class="level-tag">
              <rect x="102" y="308" width="76" height="22" fill="#d9fa62" />
              <text
                x="140"
                y="323"
                fill="#141714"
                font-family={MONO}
                font-size="11"
                text-anchor="middle"
              >
                LEVEL 2
              </text>
            </g>
          </g>
          <g class="node aura">
            <path
              class="aura-ring"
              d="m260 194 57 33v66l-57 33-57-33v-66Z"
              fill="none"
              stroke="#d9fa62"
            />
            <g fill="#d9fa62" stroke="#d9fa62">
              <path d="m260 194 57 33v66l-57 33-57-33v-66Z" />
              <path
                d="m260 207 45 26v53l-45 26-45-26v-53Z"
                fill="none"
                stroke="#253024"
              />
            </g>
            <text
              x="260"
              y="270"
              text-anchor="middle"
              fill="#121512"
              font-family="'DM Sans', sans-serif"
              font-size="30"
              font-weight="600"
              letter-spacing="-1.5"
            >
              aura
            </text>
          </g>
          <g {...lit("governance")}>
            <rect
              x="375"
              y="137"
              width="96"
              height="55"
              fill="#222820"
              stroke="#d9fa62"
            />
            <text
              x="423"
              y="169"
              fill="#d9fa62"
              font-family={MONO}
              font-size="12"
              text-anchor="middle"
            >
              GOVERNANCE
            </text>
          </g>
          <g {...lit("apps")}>
            <rect
              x="365"
              y="357"
              width="105"
              height="55"
              fill="#222820"
              stroke="#d9fa62"
            />
            <text
              x="417"
              y="389"
              fill="#d9fa62"
              font-family={MONO}
              font-size="12"
              text-anchor="middle"
            >
              APPLICATIONS
            </text>
          </g>
        </svg>
        <figcaption>
          <p class="step-caption" aria-live={manual() ? "polite" : "off"}>
            <strong>{steps[step()].title}</strong> {steps[step()].text}
          </p>
          <div class="step-list" role="group" aria-label="How it works">
            <For each={steps}>
              {(item, index) => (
                <button
                  type="button"
                  aria-current={step() === index() ? "step" : undefined}
                  onClick={() => pick(index())}
                  onAnimationEnd={() => {
                    if (!manual()) setStep((index() + 1) % steps.length);
                  }}
                >
                  <span>0{index() + 1}</span> {item.label}
                </button>
              )}
            </For>
          </div>
        </figcaption>
      </figure>
    </section>
  );
}
