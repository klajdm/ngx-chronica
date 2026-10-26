import { Injectable, signal } from '@angular/core';

export interface OutlineHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

/** "Key Features" -> "key-features". Shared with scripts/build-search-index.mjs, keep both in step. */
export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  );
}

/**
 * Builds the "On this page" outline from the headings that are actually rendered:
 *
 * - gives every `h2` / `h3` in the page an id and a hover "#" link so sections can be shared,
 * - keeps the list in sync while lazy content renders (MutationObserver),
 * - tracks the heading in view for the scroll-spy,
 * - scrolls to a fragment once its heading exists (the page scrolls inside its own container, so the
 *   router's built-in anchor scrolling can't be used).
 */
@Injectable({ providedIn: 'root' })
export class OutlineService {
  readonly headings = signal<OutlineHeading[]>([]);
  readonly activeId = signal<string | null>(null);

  private main: HTMLElement | null = null;
  private scroller: HTMLElement | null = null;
  private observer: MutationObserver | null = null;
  private frame = 0;
  private pendingFragment: string | null = null;
  /** Heading chosen by a click: stays active while the smooth scroll runs, until the reader scrolls on their own */
  private lockedId: string | null = null;

  attach(main: HTMLElement, scroller: HTMLElement): void {
    this.detach();
    this.main = main;
    this.scroller = scroller;
    this.observer = new MutationObserver(() => this.scheduleScan());
    this.observer.observe(main, { childList: true, subtree: true, characterData: true });
    main.addEventListener('click', this.onAnchorClick);
    for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown']) {
      scroller.addEventListener(type, this.releaseLock, { passive: true });
    }
    this.scheduleScan();
  }

  detach(): void {
    this.observer?.disconnect();
    this.main?.removeEventListener('click', this.onAnchorClick);
    for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown']) {
      this.scroller?.removeEventListener(type, this.releaseLock);
    }
    this.lockedId = null;
    cancelAnimationFrame(this.frame);
    this.observer = null;
    this.main = null;
    this.scroller = null;
  }

  /** Called on every navigation: the new page starts with an empty outline and an optional fragment to reach. */
  navigated(fragment: string | null): void {
    this.headings.set([]);
    this.activeId.set(null);
    this.lockedId = null;
    this.pendingFragment = fragment;
    this.scheduleScan();
  }

  scrollTo(id: string, updateUrl = true): void {
    const target = this.main?.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`);
    const scroller = this.scroller;
    if (!target || !scroller) return;
    // scroll only the content container: scrollIntoView() would also move the page behind the header
    const offset = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 16;
    scroller.scrollTo({ top: scroller.scrollTop + offset, behavior: 'smooth' });
    this.activeId.set(id);
    this.lockedId = id;
    if (updateUrl) {
      history.replaceState(history.state, '', `${location.pathname}${location.search}#${id}`);
    }
  }

  /** Scroll-spy: the last heading that has reached the top part of the scroll container. */
  updateActive(): void {
    const scroller = this.scroller;
    const headings = this.headings();
    if (!scroller || headings.length === 0) return;
    if (this.lockedId) {
      this.activeId.set(this.lockedId);
      return;
    }
    const top = scroller.getBoundingClientRect().top + 96;
    let active: string | null = null;
    for (const heading of headings) {
      const el = this.main?.querySelector<HTMLElement>(`[id="${CSS.escape(heading.id)}"]`);
      if (el && el.getBoundingClientRect().top <= top) active = heading.id;
    }
    // at the very bottom the last section should win even if it is too short to reach the top
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) {
      active = headings[headings.length - 1].id;
    }
    this.activeId.set(active);
  }

  private scheduleScan(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.scan());
  }

  private scan(): void {
    const main = this.main;
    if (!main) return;

    const used = new Set<string>();
    main.querySelectorAll('[id]').forEach((el) => used.add(el.id));

    const found: OutlineHeading[] = [];
    let seenH2 = false;
    main.querySelectorAll<HTMLElement>('h2, h3').forEach((heading) => {
      const text = this.headingText(heading);
      if (!text) return;

      if (!heading.id) {
        const base = slugify(text);
        let id = base;
        for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
        used.add(id);
        heading.id = id;
      }
      this.ensureAnchor(heading, text);
      // Every heading gets an id and a "#" link, but the outline only lists the main sections: the h2s,
      // plus the h3s of pages that open with h3 demos before their first h2. Sub-headings under an h2
      // (cards, colours, examples) would just bury the structure.
      const isH2 = heading.tagName === 'H2';
      if (isH2) seenH2 = true;
      if (isH2 || !seenH2) found.push({ id: heading.id, text, level: 2 });
    });

    const previous = this.headings();
    const changed =
      previous.length !== found.length ||
      previous.some((h, i) => h.id !== found[i].id || h.text !== found[i].text);
    if (changed) this.headings.set(found);

    if (this.pendingFragment && main.querySelector(`[id="${CSS.escape(this.pendingFragment)}"]`)) {
      const fragment = this.pendingFragment;
      this.pendingFragment = null;
      this.scrollTo(fragment, false);
    }
    this.updateActive();
  }

  private headingText(heading: HTMLElement): string {
    const clone = heading.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('.heading-anchor').forEach((a) => a.remove());
    return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  private ensureAnchor(heading: HTMLElement, text: string): void {
    let anchor = heading.querySelector<HTMLAnchorElement>(':scope > .heading-anchor');
    if (!anchor) {
      anchor = document.createElement('a');
      anchor.className = 'heading-anchor';
      anchor.textContent = '#';
      heading.appendChild(anchor);
    }
    anchor.href = `#${heading.id}`;
    anchor.setAttribute('aria-label', `Link to section: ${text}`);
  }

  private readonly releaseLock = (): void => {
    this.lockedId = null;
  };

  private readonly onAnchorClick = (event: Event): void => {
    const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a.heading-anchor');
    if (!anchor) return;
    event.preventDefault();
    this.scrollTo(anchor.getAttribute('href')!.slice(1));
  };
}
