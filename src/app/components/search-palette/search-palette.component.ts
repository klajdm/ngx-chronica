import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { LucideSearch } from '@lucide/angular';
import { SearchEntry, SearchService } from '../../services/search.service';

@Component({
  selector: 'app-search-palette',
  standalone: true,
  imports: [LucideSearch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (search.isOpen()) {
      <div class="fixed inset-0 z-[70] flex items-start justify-center px-3 pt-[12vh]" (keydown.escape)="close()">
        <div class="absolute inset-0 bg-black/50" (click)="close()" aria-hidden="true"></div>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search the documentation"
          class="relative w-full max-w-xl overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl"
        >
          <div class="flex items-center gap-3 border-b border-gray-200 px-4 transition-colors focus-within:border-blue-500">
            <svg lucideSearch class="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true"></svg>
            <input
              #input
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls="search-results"
              aria-autocomplete="list"
              [attr.aria-activedescendant]="search.results().length ? 'search-result-' + active : null"
              placeholder="Search pages, sections and options…"
              autocomplete="off"
              spellcheck="false"
              class="h-12 w-full bg-transparent text-gray-900 placeholder-gray-500"
              style="outline: none; box-shadow: none"
              [value]="search.query()"
              (input)="onInput($event)"
              (keydown)="onKeydown($event)"
            />
            <kbd class="hidden rounded border border-gray-300 px-1.5 py-0.5 text-xs text-gray-500 sm:block">Esc</kbd>
          </div>

          <ul id="search-results" role="listbox" aria-label="Results" class="max-h-[50vh] overflow-y-auto p-2" style="scrollbar-width: thin">
            @for (entry of search.results(); track $index; let i = $index) {
              <li
                [id]="'search-result-' + i"
                role="option"
                [attr.aria-selected]="i === active"
                class="flex cursor-pointer items-baseline justify-between gap-3 rounded-lg px-3 py-2"
                [class.bg-blue-50]="i === active"
                (mouseenter)="active = i"
                (click)="go(entry)"
              >
                <span class="min-w-0">
                  <span class="block truncate font-medium text-gray-900">{{ entry.title }}</span>
                  @if (entry.text) {
                    <span class="block truncate text-xs text-gray-600">{{ entry.text }}</span>
                  }
                </span>
                <span class="shrink-0 text-xs text-gray-500">{{ entry.subtitle }}</span>
              </li>
            } @empty {
              <li class="px-3 py-6 text-center text-sm text-gray-600" role="status">
                {{ search.loadFailed() ? 'The search index could not be loaded.' : 'No results for "' + search.query() + '"' }}
              </li>
            }
          </ul>
        </div>
      </div>
    }
  `,
})
export class SearchPaletteComponent {
  protected readonly search = inject(SearchService);
  private readonly router = inject(Router);
  private readonly input = viewChild<ElementRef<HTMLInputElement>>('input');

  protected active = 0;
  private opener: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const el = this.input()?.nativeElement;
      if (el && this.search.isOpen()) {
        this.opener ??= document.activeElement as HTMLElement | null;
        el.focus();
      }
    });
  }

  protected onInput(event: Event): void {
    this.search.query.set((event.target as HTMLInputElement).value);
    this.active = 0;
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.search.results().length;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.active = count ? (this.active + 1) % count : 0;
        this.scrollActiveIntoView();
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.active = count ? (this.active - 1 + count) % count : 0;
        this.scrollActiveIntoView();
        break;
      case 'Enter': {
        const entry = this.search.results()[this.active];
        if (entry) {
          event.preventDefault();
          this.go(entry);
        }
        break;
      }
      case 'Tab':
        // keep focus inside the dialog: the input is its only focusable control
        event.preventDefault();
        break;
    }
  }

  protected go(entry: SearchEntry): void {
    this.close(false);
    void this.router.navigate([entry.route], { fragment: entry.hash });
  }

  protected close(restoreFocus = true): void {
    this.search.close();
    this.active = 0;
    if (restoreFocus) this.opener?.focus();
    this.opener = null;
  }

  private scrollActiveIntoView(): void {
    queueMicrotask(() => document.getElementById('search-result-' + this.active)?.scrollIntoView({ block: 'nearest' }));
  }
}
