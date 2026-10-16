import { Component, EventEmitter, Output, OnInit, OnDestroy, inject } from '@angular/core';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs';

import { AppMenuItems } from '../models/menuItems';
import { ColorTheme, ThemeService } from '../../services/theme.service';
import { ColorModePreference, ColorModeService } from '../../services/color-mode.service';
import {
  LucideX,
  LucideChevronDown,
  LucideExternalLink,
  LucideCheck,
  LucideSun,
  LucideMoon,
  LucideMonitor,
} from '@lucide/angular';

interface MenuItem {
  label: string;
  route?: string;
  children?: MenuItem[];
}

@Component({
  selector: 'app-mobile-menu',
  templateUrl: './mobile-menu.component.html',
  imports: [
    RouterModule,
    LucideX,
    LucideChevronDown,
    LucideExternalLink,
    LucideCheck,
    LucideSun,
    LucideMoon,
    LucideMonitor,
  ],
})
export class MobileMenuComponent implements OnInit, OnDestroy {
  // Output event to close the mobile menu
  @Output() closeMenu = new EventEmitter<void>();

  menuItems: MenuItem[] = AppMenuItems.items;

  // Appearance (light / dark / system) and accent color: inline here because the navbar menus are desktop-only
  private readonly themeService = inject(ThemeService);
  private readonly colorMode = inject(ColorModeService);
  readonly accentOptions = this.themeService.themeOptions;
  readonly currentAccent = this.themeService.currentTheme;
  readonly modePreference = this.colorMode.preference;
  readonly modeOptions: readonly { value: ColorModePreference; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'system', label: 'System' },
  ];

  selectMode(preference: ColorModePreference): void {
    this.colorMode.setPreference(preference);
  }

  selectAccent(theme: ColorTheme): void {
    this.themeService.setTheme(theme);
  }

  // track open/closed state for groups by label
  openGroups: Record<string, boolean> = {};

  private routerSub?: Subscription;

  constructor(private router: Router) {}

  ngOnInit(): void {
    // initialize groups as closed
    this.menuItems.forEach((m) => {
      if (m.children) this.openGroups[m.label] = false;
    });

    // open group if current url matches a child
    this.updateOpenStates(this.router.url);

    this.routerSub = this.router.events.subscribe((ev) => {
      if (ev instanceof NavigationEnd) {
        this.updateOpenStates(ev.urlAfterRedirects);
      }
    });
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }

  toggleGroup(label: string) {
    this.openGroups[label] = !this.openGroups[label];
  }

  isGroupOpen(item: MenuItem): boolean {
    if (!item.children) return false;
    return !!this.openGroups[item.label];
  }

  private updateOpenStates(url: string) {
    this.menuItems.forEach((m) => {
      if (m.children) {
        const anyChildActive = m.children.some((c) => {
          if (!c.route) return false;
          return (
            url === c.route ||
            url.startsWith(c.route + '/') ||
            url.startsWith(c.route + '?') ||
            url.startsWith(c.route + '#')
          );
        });
        this.openGroups[m.label] = anyChildActive;
      }
    });
  }

  onMenuItemClick() {
    // Close the mobile menu when a menu item is clicked
    this.closeMenu.emit();
  }

  onCloseClick() {
    this.closeMenu.emit();
  }
}
