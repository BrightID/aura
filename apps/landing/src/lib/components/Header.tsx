import { createSignal, For, Show } from "solid-js";
import { section, type Section } from "../interact";

const links: { id: Section; label: string }[] = [
  { id: "why", label: "Protocol" },
  { id: "use-cases", label: "Use cases" },
  { id: "how-it-works", label: "Integrate" },
  { id: "faq", label: "FAQ" },
];

export default function Header() {
  const [open, setOpen] = createSignal(false);
  const close = () => setOpen(false);

  const sectionLinks = (onClick?: () => void) => (
    <For each={links}>
      {(link) => (
        <a
          href={`/#${link.id}`}
          rel="external"
          aria-current={section() === link.id ? "true" : undefined}
          onClick={onClick}
        >
          {link.label}
        </a>
      )}
    </For>
  );

  return (
    <header
      class="site-header"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          close();
          document.querySelector<HTMLButtonElement>(".menu-toggle")?.focus();
        }
      }}
    >
      <div class="header-inner page-width">
        <a class="wordmark" href="/" aria-label="Aura home">
          <svg class="brand-mark" viewBox="0 0 36 36" aria-hidden="true">
            <path d="m18 2 14 8v16l-14 8-14-8V10Z" fill="#d9fa62" />
          </svg>
          aura<span class="wordmark-dot">.</span>
        </a>
        <nav class="desktop-nav" aria-label="Main navigation">
          {sectionLinks()}
          <a href="/docs">Docs ↗</a>
        </nav>
        <a class="header-cta" href="/dashboard">
          Launch app <span aria-hidden="true">↗</span>
        </a>
        <button
          class="menu-toggle"
          type="button"
          aria-label={open() ? "Close menu" : "Open menu"}
          aria-expanded={open()}
          aria-controls="mobile-navigation"
          onClick={() => setOpen(!open())}
        >
          {open() ? "Close −" : "Menu +"}
        </button>
        <Show when={open()}>
          <nav
            id="mobile-navigation"
            class="mobile-nav"
            aria-label="Mobile navigation"
          >
            {sectionLinks(close)}
            <a href="/docs" onClick={close}>
              Docs ↗
            </a>
            <a href="/interface/login" onClick={close}>
              Get verified ↗
            </a>
          </nav>
        </Show>
      </div>
    </header>
  );
}
