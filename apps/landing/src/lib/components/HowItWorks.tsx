import { createSignal } from "solid-js";
import { useInView } from "../interact";

// A thin band at the middle of the screen: a step is active while it crosses
// it. A wider band could hold two steps at once.
const MIDDLE = "-49% 0px -50% 0px";

export default function HowItWorks() {
  const [active, setActive] = createSignal(0);

  for (const index of [0, 1, 2]) {
    useInView(
      () => document.querySelectorAll(".process-list li")[index],
      (inView) => inView && setActive(index),
      MIDDLE,
    );
  }

  const step = (index: number) => ({
    get classList() {
      return { "is-active": active() === index };
    },
    onMouseEnter: () => setActive(index),
    onFocusIn: () => setActive(index),
    "data-reveal": true,
  });
  const stage = (index: number) => ({
    get classList() {
      return { "is-active": active() === index };
    },
  });

  return (
    <section id="how-it-works" class="process-section page-width">
      <div class="process-intro">
        <p class="eyebrow">03 / INTEGRATE THE HUMAN SIGNAL</p>
        <h2>
          Your project.
          <br />
          Your rules.
          <br />
          <em>A shared network.</em>
        </h2>
        <p>
          Add Aura to your app’s participation flow. The network handles human
          evaluation; your project decides what verification it accepts.
        </p>
        <a class="text-link" href="/demo">
          Explore the integration demo <span aria-hidden="true">↗</span>
        </a>
        <div class="integration-flow" aria-label="Integration flow">
          <span {...stage(0)}>YOUR APP</span>
          <span aria-hidden="true">↓</span>
          <span {...stage(1)}>AURA VERIFICATION</span>
          <span aria-hidden="true">↓</span>
          <span {...stage(2)}>YOUR PARTICIPATION RULES</span>
        </div>
      </div>
      <ol class="process-list">
        <li {...step(0)}>
          <span>01</span>
          <div>
            <p class="step-stage">→ YOUR APP</p>
            <h3>Create your project.</h3>
            <p>
              Use the dashboard to set up a project and choose the verification
              level your app requires.
            </p>
            <a class="text-link" href="/dashboard">
              Open the dashboard <span aria-hidden="true">↗</span>
            </a>
          </div>
        </li>
        <li {...step(1)}>
          <span>02</span>
          <div>
            <p class="step-stage">→ AURA VERIFICATION</p>
            <h3>Connect the verification flow.</h3>
            <p>
              Follow the developer documentation to integrate Aura verification
              into your application.
            </p>
            <a class="text-link" href="/docs">
              Read the integration docs <span aria-hidden="true">↗</span>
            </a>
          </div>
        </li>
        <li {...step(2)}>
          <span>03</span>
          <div>
            <p class="step-stage">→ YOUR PARTICIPATION RULES</p>
            <h3>Make participation count.</h3>
            <p>
              Use the verification result in your app’s access or eligibility
              rules. People get verified through BrightID connections and Aura
              evaluations.
            </p>
            <a class="text-link" href="/interface/login">
              See the participant experience <span aria-hidden="true">↗</span>
            </a>
          </div>
        </li>
      </ol>
    </section>
  );
}
