import { createSignal, onCleanup, onMount } from "solid-js";

export type Section = "why" | "use-cases" | "how-it-works" | "faq";

/** The page section in the middle of the screen, for the header nav. */
export const [section, setSection] = createSignal<Section | null>(null);

/** Marks section `id` as current while it crosses the upper middle of the screen. */
export function useSection(id: Section) {
  useInView(
    () => document.getElementById(id),
    (inView) => {
      if (inView) setSection(id);
      else if (section() === id) setSection(null);
    },
    "-40% 0px -55% 0px",
  );
  // The signal outlives the page: clear it when the section goes away, or
  // the header would keep marking it on the next page.
  onCleanup(() => {
    if (section() === id) setSection(null);
  });
}

/** Calls `cb` each time `el()` enters or leaves the band set by `rootMargin`. */
export function useInView(
  el: () => Element | null | undefined,
  cb: (inView: boolean) => void,
  rootMargin = "0px",
) {
  onMount(() => {
    const target = el();
    if (!target) return;
    const observer = new IntersectionObserver(
      ([entry]) => cb(entry.isIntersecting),
      { rootMargin },
    );
    observer.observe(target);
    onCleanup(() => observer.disconnect());
  });
}

/** Adds `.is-visible` to every `[data-reveal]` the first time it scrolls into view. */
export function useReveal(root: () => Element | null) {
  onMount(() => {
    const items = root()?.querySelectorAll("[data-reveal]");
    if (!items?.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    items.forEach((item) => observer.observe(item));
    onCleanup(() => observer.disconnect());
  });
}
