import { Component, inject, computed, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ChronicaDatepickerComponent } from '../../../../../projects/chronica/src/lib/components/datepicker/datepicker.component';
import {
  ChronicaCalendarConfig,
  DEFAULT_CALENDAR_CONFIG,
} from '../../../../../projects/chronica/src/lib/models/index';
import { ThemeService } from '../../../services/theme.service';
import { RouterModule } from '@angular/router';
import { CodeBlockComponent } from '../../../components/code-block/code-block.component';

type PackageManager = 'npm' | 'yarn' | 'pnpm';

const PM_STORAGE_KEY = 'ngx-chronica-package-manager';
const INSTALL_COMMANDS: Record<PackageManager, string> = {
  npm: 'npm install ngx-chronica',
  yarn: 'yarn add ngx-chronica',
  pnpm: 'pnpm add ngx-chronica',
};

interface QuickStartExample {
  title: string;
  code: string;
}

const QUICK_START_EXAMPLES: QuickStartExample[] = [
  {
    title: 'Datepicker - Single Date Selection',
    code: `import { ChronicaDatepickerComponent } from 'ngx-chronica';

<chronica-datepicker
  [(ngModel)]="selectedDate"
  [config]="{ colorTheme: 'blue' }"
/>`,
  },
  {
    title: 'Time Picker - Time Selection',
    code: `import { ChronicaTimePickerComponent } from 'ngx-chronica';

<chronica-time-picker
  [(ngModel)]="selectedTime"
  [config]="{ format24Hour: false }"
/>`,
  },
  {
    title: 'DateTime Picker - Date + Time',
    code: `import { ChronicaDateTimePickerComponent } from 'ngx-chronica';

<chronica-datetime-picker
  [(ngModel)]="dateTime"
/>`,
  },
  {
    title: 'Date Range - Range Selection',
    code: `import { ChronicaDateRangeComponent } from 'ngx-chronica';

<chronica-date-range
  [(ngModel)]="dateRange"
/>`,
  },
  {
    title: 'Duration Picker - Time Spans',
    code: `import { ChronicaDurationPickerComponent } from 'ngx-chronica';

<chronica-duration-picker
  [(ngModel)]="duration"
  [config]="{ showHours: true, showMinutes: true }"
/>`,
  },
  {
    title: 'Inline Calendar - Always Visible',
    code: `import { ChronicaInlineCalendarComponent } from 'ngx-chronica';

<chronica-inline-calendar
  [(ngModel)]="selectedDate"
/>`,
  },
];

@Component({
  selector: 'app-getting-started',
  standalone: true,
  imports: [CodeBlockComponent, ChronicaDatepickerComponent, DatePipe, RouterModule],
  templateUrl: './getting-started.component.html',
})
export class GettingStartedComponent {
  private readonly _themeService = inject(ThemeService);

  protected readonly examples = QUICK_START_EXAMPLES;
  protected readonly packageManagers: PackageManager[] = ['npm', 'yarn', 'pnpm'];
  protected readonly packageManager = signal<PackageManager>(this.loadPackageManager());
  protected readonly installCommand = computed(() => INSTALL_COMMANDS[this.packageManager()]);

  setPackageManager(manager: PackageManager): void {
    this.packageManager.set(manager);
    try {
      localStorage.setItem(PM_STORAGE_KEY, manager);
    } catch {
      /* storage unavailable: the choice just won't be remembered */
    }
  }

  private loadPackageManager(): PackageManager {
    try {
      const saved = localStorage.getItem(PM_STORAGE_KEY);
      if (saved === 'npm' || saved === 'yarn' || saved === 'pnpm') return saved;
    } catch {
      /* ignore */
    }
    return 'npm';
  }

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
}
