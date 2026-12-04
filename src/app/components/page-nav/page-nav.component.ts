import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { LucideChevronLeft, LucideChevronRight } from '@lucide/angular';
import { filter } from 'rxjs';
import type { MenuItem } from '../models/menu-item.model';
import { AppMenuItems } from '../models/menuItems';

interface PageLink {
  label: string;
  route: string;
}

function flatten(items: MenuItem[]): PageLink[] {
  return items.flatMap((item) =>
    item.children ? flatten(item.children) : item.route ? [{ label: item.label, route: item.route }] : []
  );
}

/** "Previous / Next" links at the bottom of a page, following the sidebar order. */
@Component({
  selector: 'app-page-nav',
  standalone: true,
  imports: [RouterLink, LucideChevronLeft, LucideChevronRight],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (previous() || next()) {
      <nav aria-label="Pagination" class="mt-12 grid gap-4 border-t border-gray-200 pt-6 sm:grid-cols-2">
        @if (previous(); as page) {
          <a
            [routerLink]="page.route"
            class="group flex flex-col rounded-lg border border-gray-200 p-4 transition-colors hover:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <span class="flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-gray-500">
              <svg lucideChevronLeft class="h-4 w-4"></svg> Previous
            </span>
            <span class="mt-1 font-semibold text-gray-900 group-hover:text-blue-600">{{ page.label }}</span>
          </a>
        } @else {
          <span></span>
        }
        @if (next(); as page) {
          <a
            [routerLink]="page.route"
            class="group flex flex-col items-end rounded-lg border border-gray-200 p-4 text-right transition-colors hover:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:col-start-2"
          >
            <span class="flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-gray-500">
              Next <svg lucideChevronRight class="h-4 w-4"></svg>
            </span>
            <span class="mt-1 font-semibold text-gray-900 group-hover:text-blue-600">{{ page.label }}</span>
          </a>
        }
      </nav>
    }
  `,
})
export class PageNavComponent {
  private readonly router = inject(Router);
  private readonly pages = flatten(AppMenuItems.items);

  protected readonly previous = signal<PageLink | null>(null);
  protected readonly next = signal<PageLink | null>(null);

  constructor() {
    this.update(this.router.url);
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => this.update(e.urlAfterRedirects));
  }

  private update(url: string): void {
    const path = url.split(/[?#]/)[0].replace(/(.)\/$/, '$1') || '/';
    const index = this.pages.findIndex((page) => page.route === path);
    this.previous.set(index > 0 ? this.pages[index - 1] : null);
    this.next.set(index >= 0 && index < this.pages.length - 1 ? this.pages[index + 1] : null);
  }
}
