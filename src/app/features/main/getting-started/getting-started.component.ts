import { Component, inject, computed, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ChronicaDatepickerComponent } from '../../../../../projects/chronica/src/lib/components/datepicker/datepicker.component';
import {
  ChronicaCalendarConfig,
  DEFAULT_CALENDAR_CONFIG,
} from '../../../../../projects/chronica/src/lib/models/index';
import { ThemeService } from '../../../services/theme.service';
import { RouterModule } from '@angular/router';
import { LucideBookOpen, LucidePalette } from '@lucide/angular';

@Component({
  selector: 'app-getting-started',
  standalone: true,
  imports: [ChronicaDatepickerComponent, DatePipe, RouterModule, LucideBookOpen, LucidePalette],
  templateUrl: './getting-started.component.html',
})
export class GettingStartedComponent {
  private readonly _themeService = inject(ThemeService);

  // Example datepicker
  exampleSelectedDate: Date | null = new Date(2025, 8, 15); // September 15, 2025
  exampleConfig = computed(
    (): ChronicaCalendarConfig => ({
      ...DEFAULT_CALENDAR_CONFIG,
      theme: this._themeService.resolvedMode(),
      colorTheme: this._themeService.currentTheme(),
    })
  );

  onExampleDateSelected(date: Date): void {
    this.exampleSelectedDate = date;
  }

  readonly copiedKey = signal<string | null>(null);

  private copiedTimer: ReturnType<typeof setTimeout> | undefined;

  copyCode(text: string, key: string): void {
    const done = () => {
      this.copiedKey.set(key);
      clearTimeout(this.copiedTimer);
      this.copiedTimer = setTimeout(() => this.copiedKey.set(null), 2000);
    };

    const fallback = () => {
      // Insecure context / permission denied: fall back to a hidden textarea
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        if (document.execCommand('copy')) done();
      } finally {
        document.body.removeChild(area);
      }
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }
}
