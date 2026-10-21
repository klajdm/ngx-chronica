import { Injectable, computed, signal } from '@angular/core';

export interface SearchEntry {
  title: string;
  subtitle: string;
  kind: 'Page' | 'Section' | 'API' | 'Option';
  route: string;
  hash?: string;
  text?: string;
}

const KIND_WEIGHT: Record<SearchEntry['kind'], number> = { Page: 4, Section: 2, API: 1, Option: 1 };

/** Ctrl/Cmd+K site search over assets/search-index.json (built by scripts/build-search-index.mjs). */
@Injectable({ providedIn: 'root' })
export class SearchService {
  readonly isOpen = signal(false);
  readonly query = signal('');
  readonly loadFailed = signal(false);
  private readonly index = signal<SearchEntry[]>([]);
  private loading: Promise<void> | null = null;

  readonly results = computed(() => this.search(this.query()));

  open(): void {
    this.isOpen.set(true);
    void this.load();
  }

  close(): void {
    this.isOpen.set(false);
    this.query.set('');
  }

  toggle(): void {
    if (this.isOpen()) this.close();
    else this.open();
  }

  private load(): Promise<void> {
    this.loading ??= fetch('assets/search-index.json')
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<SearchEntry[]>;
      })
      .then((entries) => this.index.set(entries))
      .catch(() => {
        this.loadFailed.set(true);
        this.loading = null;
      });
    return this.loading;
  }

  private search(query: string): SearchEntry[] {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const entries = this.index();
    if (terms.length === 0) return entries.filter((e) => e.kind === 'Page');

    const scored: { entry: SearchEntry; score: number }[] = [];
    for (const entry of entries) {
      const title = entry.title.toLowerCase();
      const haystack = `${title} ${entry.subtitle.toLowerCase()} ${(entry.text ?? '').toLowerCase()}`;
      if (!terms.every((t) => haystack.includes(t))) continue;
      let score = KIND_WEIGHT[entry.kind];
      for (const t of terms) {
        if (title === t) score += 10;
        else if (title.startsWith(t)) score += 6;
        else if (title.includes(t)) score += 3;
      }
      scored.push({ entry, score });
    }
    return scored
      .sort((a, b) => b.score - a.score || a.entry.title.length - b.entry.title.length)
      .slice(0, 20)
      .map((s) => s.entry);
  }
}
