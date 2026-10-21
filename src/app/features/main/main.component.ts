import { Component, ViewChild, ElementRef, OnInit, OnDestroy, AfterViewInit, HostListener, inject } from '@angular/core';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { SidebarComponent } from 'src/app/components/sidebar/sidebar.component';
import { HeaderComponent } from 'src/app/components/header/header.component';
import { FooterComponent } from 'src/app/components/footer/footer.component';
import { MobileMenuComponent } from 'src/app/components/mobile-menu/mobile-menu.component';
import { LucideChevronUp } from '@lucide/angular';
import { PageNavComponent } from 'src/app/components/page-nav/page-nav.component';
import { PageOutlineComponent } from 'src/app/components/page-outline/page-outline.component';
import { SearchPaletteComponent } from 'src/app/components/search-palette/search-palette.component';
import { SearchService } from 'src/app/services/search.service';
import { OutlineService } from 'src/app/services/outline.service';

@Component({
  selector: 'app-main',
  standalone: true,
  imports: [
    SidebarComponent,
    HeaderComponent,
    RouterModule,
    FooterComponent,
    MobileMenuComponent,
    LucideChevronUp,
    PageNavComponent,
    PageOutlineComponent,
    SearchPaletteComponent,
  ],
  templateUrl: './main.component.html',
  styles: [],
})
export class MainComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef<HTMLElement>;
  @ViewChild('mainContent') private mainContent!: ElementRef<HTMLElement>;

  private readonly outline = inject(OutlineService);
  private readonly search = inject(SearchService);

  mobileDrawerOpen = false;
  mobileDrawerVisible = false;
  showBackToTop = false;

  private readonly backToTopThreshold = 200;
  private routerSub?: Subscription;

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.routerSub = this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe((event) => {
        const fragment = (event as NavigationEnd).urlAfterRedirects.split('#')[1] ?? null;
        if (!fragment) this.scrollContainer?.nativeElement.scrollTo({ top: 0 });
        this.showBackToTop = false;
        this.outline.navigated(fragment ? decodeURIComponent(fragment) : null);
      });
  }

  ngAfterViewInit(): void {
    this.outline.attach(this.mainContent.nativeElement, this.scrollContainer.nativeElement);
    // the first navigation finished before this component existed: pick up a fragment in the entry URL
    const fragment = this.router.url.split('#')[1];
    this.outline.navigated(fragment ? decodeURIComponent(fragment) : null);
  }

  /** Ctrl/Cmd + K opens the search palette from anywhere. */
  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.search.toggle();
    }
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
    this.outline.detach();
  }

  focusMain(event: Event): void {
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }

  toggleMobileDrawer(): void {
    if (this.mobileDrawerOpen) {
      this.closeMobileDrawer();
    } else {
      this.openMobileDrawer();
    }
  }

  openMobileDrawer(): void {
    this.mobileDrawerVisible = true;
    setTimeout(() => {
      this.mobileDrawerOpen = true;
    }, 10);
  }

  closeMobileDrawer(): void {
    this.mobileDrawerOpen = false;
    setTimeout(() => {
      this.mobileDrawerVisible = false;
    }, 300);
  }

  onContentScroll(event: Event): void {
    const target = event.target as HTMLElement;
    this.showBackToTop = (target.scrollTop ?? 0) > this.backToTopThreshold;
    this.outline.updateActive();
  }

  scrollToTop(): void {
    this.scrollContainer?.nativeElement.scrollTo({ top: 0, behavior: 'smooth' });
    this.showBackToTop = false;
  }
}
