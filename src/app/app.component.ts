import { Component, DestroyRef, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs/operators';

const SITE_ORIGIN = 'https://ngx-chronica.vercel.app';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef))
      )
      .subscribe((event) => this.updateSeo((event as NavigationEnd).urlAfterRedirects));
  }

  /** Keep canonical/og:url per route and noindex the 404 page (SPA has no real 404 status) */
  private updateSeo(url: string): void {
    const path = url.split(/[?#]/)[0] || '/';
    const isNotFound = this.deepest(this.router.routerState.snapshot.root).routeConfig?.path === '**';
    const canonicalUrl = SITE_ORIGIN + (path === '/' ? '/' : path.replace(/\/$/, ''));

    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }
    link.href = isNotFound ? SITE_ORIGIN + '/' : canonicalUrl;

    this.meta.updateTag({ property: 'og:url', content: canonicalUrl });
    this.meta.updateTag({ property: 'twitter:url', content: canonicalUrl });
    // page specific description and social preview text
    const leaf = this.deepest(this.router.routerState.snapshot.root);
    const description = leaf.data['description'] as string | undefined;
    const title = typeof leaf.routeConfig?.title === 'string' ? leaf.routeConfig.title : undefined;
    if (description && !isNotFound) {
      this.meta.updateTag({ name: 'description', content: description });
      this.meta.updateTag({ property: 'og:description', content: description });
      this.meta.updateTag({ property: 'twitter:description', content: description });
    }
    if (title) {
      this.meta.updateTag({ property: 'og:title', content: title });
      this.meta.updateTag({ property: 'twitter:title', content: title });
    }
    this.meta.updateTag({ name: 'robots', content: isNotFound ? 'noindex, follow' : 'index, follow' });
  }

  private deepest(route: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
    let current = route;
    while (current.firstChild) {
      current = current.firstChild;
    }
    return current;
  }
}
