import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
  forwardRef,
  output,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  ChronicaCalendarConfig,
  ChronicaCalendarView,
  ChronicaDate,
  ChronicaEvent,
  DEFAULT_CALENDAR_CONFIG,
} from '../../models';
import { ChronicaCalendarUtils } from '../../utils/calendar.utils';
import { ChronicaCalendarBase, ChronicaViewChange } from '../../shared/calendar.base';

@Component({
  selector: 'chronica-inline-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ChronicaInlineCalendarComponent),
      multi: true,
    },
  ],
  templateUrl: './inline-calendar.component.html',
  styleUrl: './inline-calendar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChronicaInlineCalendarComponent
  extends ChronicaCalendarBase<Date>
  implements OnInit, OnChanges
{
  @Input() selectedDate: Date | null = null;
  @Input() set config(value: ChronicaCalendarConfig) {
    this._config = this.layerUnderConfig(value);
  }
  get config(): ChronicaCalendarConfig {
    return this._config;
  }
  private _config: ChronicaCalendarConfig = this.layerOverDefaults(DEFAULT_CALENDAR_CONFIG);

  readonly dateSelected = output<Date>();
  readonly monthChanged = output<{ month: number; year: number }>();
  readonly calendarEvent = output<ChronicaEvent>();

  currentView: ChronicaCalendarView = 'month';
  yearGridYears: number[] = [];

  ngOnInit(): void {
    this.initializeCalendar();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['config'] || changes['locale']) {
      this.initializeCalendar();
    }
    if (changes['selectedDate'] && !changes['selectedDate'].firstChange) {
      this.updateSelectedDate();
    }
  }

  // ── calendar base hooks ─────────────────────────────────────────────────────
  protected calendarConfig(): ChronicaCalendarConfig {
    return this.config;
  }

  protected getSelectedDate(): Date | null {
    return this.selectedDate;
  }

  protected override onMonthRendered(): void {
    this.updateSelectedDate();
  }

  protected override viewChanged(type: ChronicaViewChange): void {
    const payload = { month: this.currentMonth.month, year: this.currentMonth.year };
    this.monthChanged.emit(payload);
    this.calendarEvent.emit({ type, payload, timestamp: Date.now() });
  }

  /** Cells are addressed by full date (the grid also shows days of adjacent months) */
  protected override focusDate(date: Date): void {
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    setTimeout(() => {
      (this.hostRef.nativeElement.querySelector(`[data-date="${key}"]`) as HTMLElement | null)?.focus();
    });
  }

  /** ISO week of a row of dates; the middle column decides when a row spans two weeks */
  inlineWeekNumber(week: ChronicaDate[]): number | null {
    const date = week[3]?.date ?? week[0]?.date;
    return date ? ChronicaCalendarUtils.getISOWeek(date) : null;
  }

  private updateSelectedDate(): void {
    const selected = this.selectedDate;
    if (!selected || !this.currentMonth) return;
    this.currentMonth.weeks.forEach((week) =>
      week.forEach((date) => {
        date.selected = ChronicaCalendarUtils.isSameDate(date.date, selected);
      })
    );
  }

  // ── selection ───────────────────────────────────────────────────────────────
  selectDate(date: ChronicaDate): void {
    if (date.disabled || this.disabled) return;

    this.selectedDate = new Date(date.date);
    this.onChange(this.selectedDate);
    this.onTouched();

    this.dateSelected.emit(new Date(this.selectedDate));
    this.calendarEvent.emit({
      type: 'dateSelect',
      payload: new Date(this.selectedDate),
      timestamp: Date.now(),
    });

    this.announceSelected(ChronicaCalendarUtils.getDateLabel(date.date, this.getCurrentLocale()));
    this.updateSelectedDate();
  }

  goToToday(): void {
    const today = new Date();
    this.generateMonth(today.getFullYear(), today.getMonth());
    this.viewChanged('monthChange');
    if (ChronicaCalendarUtils.isDateDisabled(today, this.localeConfig())) {
      return;
    }
    this.selectedDate = ChronicaCalendarUtils.stripTime(today);
    this.onChange(this.selectedDate);
    this.onTouched();
    this.dateSelected.emit(new Date(this.selectedDate));
    this.updateSelectedDate();
  }

  // ── view switching (day / month / year grids) ───────────────────────────────
  cycleView(): void {
    if (this.currentView === 'month') {
      this.currentView = 'months';
    } else if (this.currentView === 'months') {
      this.yearGridYears = ChronicaCalendarUtils.generateDecadeGrid(this.currentMonth.year);
      this.currentView = 'year';
    } else {
      this.currentView = 'month';
    }
  }

  /** The header arrows page by month, by year (month grid) or by decade (year grid) */
  navigate(direction: -1 | 1): void {
    if (this.isNavDisabled(direction)) return;
    if (this.currentView === 'year') {
      const first = this.yearGridYears[0] + direction * 10;
      this.yearGridYears = Array.from({ length: 10 }, (_, i) => first + i);
    } else if (this.currentView === 'months') {
      this.generateMonth(this.currentMonth.year + direction, this.currentMonth.month);
      this.viewChanged('yearChange');
    } else if (direction < 0) {
      this.previousMonth();
    } else {
      this.nextMonth();
    }
  }

  isNavDisabled(direction: -1 | 1): boolean {
    if (this.disabled) return true;
    const { minDate, maxDate } = this.config;
    if (this.currentView === 'month') {
      return direction < 0 ? this.isPreviousMonthDisabled() : this.isNextMonthDisabled();
    }
    // the first and last year the new page would show
    const [first, last] =
      this.currentView === 'year'
        ? [this.yearGridYears[0] + direction * 10, this.yearGridYears[0] + direction * 10 + 9]
        : [this.currentMonth.year + direction, this.currentMonth.year + direction];
    return direction < 0
      ? !!minDate && last < minDate.getFullYear()
      : !!maxDate && first > maxDate.getFullYear();
  }

  /** "2020 – 2029" in the year grid */
  get decadeLabel(): string {
    return `${this.yearGridYears[0]} – ${this.yearGridYears[this.yearGridYears.length - 1]}`;
  }

  selectMonth(monthIndex: number): void {
    this.generateMonth(this.currentMonth.year, monthIndex);
    this.currentView = 'month';
    this.viewChanged('monthChange');
  }

  selectYear(year: number): void {
    this.generateMonth(year, this.currentMonth.month);
    this.currentView = 'months';
    this.viewChanged('yearChange');
  }

  // ── cell helpers (template works with ChronicaDate objects) ─────────────────
  onCellKeydown(event: KeyboardEvent, date: Date): void {
    this.handleDayKeydown(event, date);
  }

  getCellTabIndex(date: ChronicaDate): number {
    if (date.disabled || this.disabled || !date.inCurrentMonth) return -1;
    return this.getDayTabIndex(date.date.getDate());
  }

  getCellLabel(date: ChronicaDate): string {
    return ChronicaCalendarUtils.getDateLabel(date.date, this.getCurrentLocale());
  }

  writeValue(value: Date | null): void {
    this.selectedDate = ChronicaCalendarUtils.isValidDate(value) ? value : null;
    if (this.currentMonth) {
      this.updateSelectedDate();
    }
    this.cdr.markForCheck();
  }
}
