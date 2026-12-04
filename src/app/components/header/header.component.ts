import { Component, EventEmitter, Output, signal, inject, HostListener } from '@angular/core';

import { RouterModule } from '@angular/router';
import { ThemeService, ColorTheme } from '../../services/theme.service';
import { SearchService } from '../../services/search.service';
import { ColorModeService, ColorModePreference } from '../../services/color-mode.service';
import {
  LucideMenu,
  LucidePaintBucket,
  LucideChevronDown,
  LucideCheck,
  LucideExternalLink,
  LucideSun,
  LucideMoon,
  LucideMonitor,
  LucideSearch,
} from '@lucide/angular';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    RouterModule,
    LucideMenu,
    LucidePaintBucket,
    LucideChevronDown,
    LucideCheck,
    LucideExternalLink,
    LucideSun,
    LucideMoon,
    LucideMonitor,
    LucideSearch,
  ],
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  private readonly themeService = inject(ThemeService);
  private readonly colorMode = inject(ColorModeService);
  protected readonly search = inject(SearchService);

  // Output event for mobile menu toggle
  @Output() toggleMobileMenu = new EventEmitter<void>();

  // Theme selector dropdown state
  public readonly isThemeDropdownOpen = signal(false);

  // Expose theme service properties to template
  public readonly currentTheme = this.themeService.currentTheme;
  public readonly currentThemeOption = this.themeService.currentThemeOption;
  public readonly themeOptions = this.themeService.themeOptions;

  // Light / dark / system mode menu
  public readonly isModeDropdownOpen = signal(false);
  public readonly modePreference = this.colorMode.preference;
  public readonly resolvedMode = this.colorMode.resolved;
  public readonly modeOptions: readonly { value: ColorModePreference; label: string; description: string }[] = [
    { value: 'light', label: 'Light', description: 'Always use the light theme' },
    { value: 'dark', label: 'Dark', description: 'Always use the dark theme' },
    { value: 'system', label: 'System', description: 'Match your device setting' },
  ];

  public toggleModeDropdown(): void {
    this.isThemeDropdownOpen.set(false);
    this.isModeDropdownOpen.update((isOpen) => !isOpen);
  }

  public selectMode(preference: ColorModePreference): void {
    this.colorMode.setPreference(preference);
    this.isModeDropdownOpen.set(false);
  }

  public onToggleMobileMenu(): void {
    this.toggleMobileMenu.emit();
  }

  public toggleThemeDropdown(): void {
    this.isModeDropdownOpen.set(false);
    this.isThemeDropdownOpen.update((isOpen) => !isOpen);
  }

  public selectTheme(theme: ColorTheme): void {
    this.themeService.setTheme(theme);
    this.isThemeDropdownOpen.set(false);
  }

  public closeThemeDropdown(): void {
    this.isThemeDropdownOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  public onEscape(): void {
    this.isModeDropdownOpen.set(false);
    if (this.isThemeDropdownOpen()) {
      this.closeThemeDropdown();
    }
  }

  // Close dropdown when clicking outside
  @HostListener('document:click', ['$event'])
  public onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.theme-selector') && this.isThemeDropdownOpen()) {
      this.closeThemeDropdown();
    }
    if (!target.closest('.mode-selector') && this.isModeDropdownOpen()) {
      this.isModeDropdownOpen.set(false);
    }
  }
}
