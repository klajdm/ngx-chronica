import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChronicaDatepickerComponent } from '../../../../../projects/chronica/src/lib/components/datepicker/datepicker.component';
import {
  ChronicaCalendarConfig,
  DEFAULT_CALENDAR_CONFIG,
} from '../../../../../projects/chronica/src/lib/models/index';
import { ThemeService } from '../../../services/theme.service';
import { KeyFeaturesComponent } from '../../../components/key-features/key-features.component';
import { ConfigOptionsComponent, ConfigOption } from '../../../components/config-options/config-options.component';
import { CodeBlockComponent } from '../../../components/code-block/code-block.component';
import { LucideCalendar, LucideCircleCheck, LucideCircleX } from '@lucide/angular';

@Component({
  selector: 'app-datepicker-demo',
  standalone: true,
  imports: [CommonModule, FormsModule, ChronicaDatepickerComponent, KeyFeaturesComponent, ConfigOptionsComponent, CodeBlockComponent, LucideCalendar, LucideCircleCheck, LucideCircleX],
  templateUrl: './datepicker-demo.component.html',
})
export class DatepickerDemoComponent {
  protected readonly options: ConfigOption[] = [
    { property: 'selectedDate', type: 'Date | null', default: 'null', description: 'Currently selected date' },
    { property: 'hideInput', type: 'boolean', default: 'false', description: 'Hide the default input and use custom trigger' },
    { property: 'placeholder', type: 'string', default: "'Select date'", description: 'Placeholder text for the input' },
    { property: 'config.theme', type: "'light' | 'dark'", default: "'light'", description: 'Light or dark theme' },
    { property: 'config.colorTheme', type: 'string', default: "'blue'", description: 'Color theme: blue, green, purple, red, orange, teal, pink, indigo' },
    { property: 'config.minDate', type: 'Date', default: 'undefined', description: 'Minimum selectable date' },
    { property: 'config.maxDate', type: 'Date', default: 'undefined', description: 'Maximum selectable date' },
    { property: 'config.disabledDates', type: 'Date[]', default: '[]', description: 'Array of disabled dates' },
    { property: 'editable', type: 'boolean', default: 'false', description: "Let people type a date in the locale's format" },
    { property: 'config.disabledDaysOfWeek', type: 'number[]', default: '[]', description: 'Weekdays to disable (0 = Sunday)' },
    { property: 'config.dateFilter', type: '(date: Date) => boolean', default: 'undefined', description: 'Return false to disable a date' },
    { property: 'config.showWeekNumbers', type: 'boolean', default: 'false', description: 'Show ISO 8601 week numbers' },
    { property: 'config.showTodayButton', type: 'boolean', default: 'true', description: 'Show "Today" button in calendar' },
    { property: 'config.firstDayOfWeek', type: 'number', default: '0', description: 'First day of week (0 = Sunday, 1 = Monday)' },
  ];

  protected readonly features: string[] = [
    'Built-in styled input or custom trigger elements',
    'Multiple color themes & dark mode support',
    'Date range restrictions & disabled dates',
    'Popup calendar with month/year navigation',
    'Today button for quick date selection',
    'Angular forms integration (ngModel & Reactive)',
    'Focus states without hover effects',
    'Customizable placeholder text',
    'Configurable first day of week',
  ];

  protected readonly codeSnippets = {
    basic: `<chronica-datepicker
  [selectedDate]="defaultSelectedDate"
  [config]="{
    theme: 'light',
    colorTheme: 'blue'
  }"
  [placeholder]="'Choose a date'"
  (dateSelected)="onDefaultDateSelected($event)">
</chronica-datepicker>`,
    customTrigger: `<chronica-datepicker
  [selectedDate]="customSelectedDate"
  [config]="{
    theme: 'light',
    colorTheme: 'blue'
  }"
  [hideInput]="true"
  (dateSelected)="onCustomDateSelected($event)">
  <div class="custom-trigger">
    <svg>...</svg>
    {{ customSelectedDate ?
        (customSelectedDate | date: 'mediumDate') :
        'Select appointment date' }}
  </div>
</chronica-datepicker>`,
    restrictions: `// Date range restriction
restrictedConfig = {
  theme: 'light',
  colorTheme: 'blue',
  minDate: new Date(2024, 0, 1),
  maxDate: new Date(2024, 11, 31)
};

// Disabled specific dates
disabledDatesConfig = {
  theme: 'light',
  colorTheme: 'blue',
  disabledDates: [
    new Date(2024, 11, 25), // Christmas
    new Date(2024, 0, 1),   // New Year
    new Date(2024, 6, 4)    // July 4th
  ]
};`,
    formIntegration: `<chronica-datepicker
  [(ngModel)]="formSelectedDate"
  [config]="{
    theme: 'light',
    colorTheme: 'blue'
  }"
  name="appointmentDate"
  required>
</chronica-datepicker>`,
    typedInput: `<!-- Type or paste a date, in the locale's format -->
<chronica-datepicker
  [(ngModel)]="date"
  [editable]="true"
  placeholder="MM/dd/yyyy">
</chronica-datepicker>

<!-- Typed text follows the same rules as a click -->
<chronica-datepicker
  [(ngModel)]="weekday"
  [editable]="true"
  locale="de-DE"
  [config]="{ disabledDaysOfWeek: [0, 6] }">
</chronica-datepicker>

// Invalid or disabled text sets the form error { invalidDate: true }`,
    popupPosition: `<!-- Always open below the input -->
<chronica-datepicker
  [(ngModel)]="date"
  [popupPosition]="'bottom'">
</chronica-datepicker>

<!-- Always open above the input -->
<chronica-datepicker
  [(ngModel)]="date"
  [popupPosition]="'top'">
</chronica-datepicker>

<!-- Auto-detect (default) -->
<chronica-datepicker
  [(ngModel)]="date"
  [popupPosition]="'auto'">
</chronica-datepicker>`,
    dateFilter: `// Whole weekdays
config = { disabledDaysOfWeek: [0, 6] };            // no weekends

// Any rule: return false to disable a date
config = { dateFilter: (d: Date) => d.getDate() <= 21 };

// ISO 8601 week numbers
config = { showWeekNumbers: true, firstDayOfWeek: 1 };`,
    appDefaults: `// app.config.ts
import { provideChronica } from 'ngx-chronica';

export const appConfig: ApplicationConfig = {
  providers: [
    provideChronica({
      locale: 'de-DE',
      config: { colorTheme: 'green', showWeekNumbers: true },
    }),
  ],
};

// Every picker now starts as German with green theme and week numbers.
// <chronica-datepicker [config]="{ colorTheme: 'red' }" /> overrides colorTheme only.`,
  } as const;

  private readonly _themeService = inject(ThemeService);

  // Default input datepicker
  defaultSelectedDate: Date | null = null;
  defaultConfig = computed(
    (): ChronicaCalendarConfig => ({
      ...DEFAULT_CALENDAR_CONFIG,
      theme: this._themeService.resolvedMode(),
      colorTheme: this._themeService.currentTheme(),
    })
  );

  // Custom trigger datepicker
  customSelectedDate: Date | null = null;
  customConfig = computed(
    (): ChronicaCalendarConfig => ({
      ...DEFAULT_CALENDAR_CONFIG,
      theme: this._themeService.resolvedMode(),
      colorTheme: this._themeService.currentTheme(),
    })
  );

  // Date range restricted datepicker
  restrictedSelectedDate: Date | null = null;
  restrictedConfig = computed(
    (): ChronicaCalendarConfig => ({
      ...DEFAULT_CALENDAR_CONFIG,
      theme: this._themeService.resolvedMode(),
      colorTheme: this._themeService.currentTheme(),
      minDate: new Date(2024, 0, 1), // January 1, 2024
      maxDate: new Date(2024, 11, 31), // December 31, 2024
    })
  );

  // Form integration datepicker
  formSelectedDate: Date | null = new Date();
  formConfig = computed(
    (): ChronicaCalendarConfig => ({
      ...DEFAULT_CALENDAR_CONFIG,
      theme: this._themeService.resolvedMode(),
      colorTheme: this._themeService.currentTheme(),
    })
  );

  // Disabled dates datepicker
  disabledDatesSelected: Date | null = null;
  disabledDatesConfig = computed(
    (): ChronicaCalendarConfig => ({
      ...DEFAULT_CALENDAR_CONFIG,
      theme: this._themeService.resolvedMode(),
      colorTheme: this._themeService.currentTheme(),
      disabledDates: [
        new Date(2024, 11, 25), // Christmas
        new Date(2024, 0, 1), // New Year
        new Date(2024, 6, 4), // July 4th
      ],
    })
  );

  // Popup position datepicker
  popupPositionDate: Date | null = null;
  popupTopConfig = computed(
    (): ChronicaCalendarConfig => ({
      ...DEFAULT_CALENDAR_CONFIG,
      theme: this._themeService.resolvedMode(),
      colorTheme: this._themeService.currentTheme(),
    })
  );

  // Typed input
  typedDate: Date | null = null;
  typedWeekdayDate: Date | null = null;
  typedConfig = computed(
    (): ChronicaCalendarConfig => ({
      ...DEFAULT_CALENDAR_CONFIG,
      theme: this._themeService.resolvedMode(),
      colorTheme: this._themeService.currentTheme(),
    })
  );
  typedWeekdayConfig = computed(
    (): ChronicaCalendarConfig => ({
      ...this.typedConfig(),
      disabledDaysOfWeek: [0, 6],
    })
  );

  // Date filter and week numbers
  weekdayDate: Date | null = null;
  filterDate: Date | null = null;
  weekNumbersDate: Date | null = null;
  weekdayConfig = computed(
    (): ChronicaCalendarConfig => ({ ...this.defaultConfig(), disabledDaysOfWeek: [0, 6] })
  );
  filterConfig = computed(
    (): ChronicaCalendarConfig => ({ ...this.defaultConfig(), dateFilter: (d: Date) => d.getDate() <= 21 })
  );
  weekNumbersConfig = computed(
    (): ChronicaCalendarConfig => ({ ...this.defaultConfig(), showWeekNumbers: true, firstDayOfWeek: 1 })
  );

  onPopupPositionDateSelected(date: Date): void {
    this.popupPositionDate = date;
  }

  onDefaultDateSelected(date: Date): void {
    this.defaultSelectedDate = date;
  }

  onCustomDateSelected(date: Date): void {
    this.customSelectedDate = date;
  }

  onRestrictedDateSelected(date: Date): void {
    this.restrictedSelectedDate = date;
  }

  onFormDateSelected(date: Date): void {
    this.formSelectedDate = date;
  }

  onDisabledDatesSelected(date: Date): void {
    this.disabledDatesSelected = date;
  }

}
