import { Directive, ElementRef, Input, inject } from '@angular/core';
import { ChronicaCalendarConfig, ChronicaMonth } from '../models';
import { ChronicaCalendarUtils } from '../utils/calendar.utils';
import { ChronicaFormControlBase } from './form-control.base';

export type ChronicaViewChange = 'monthChange' | 'yearChange';

const NAV_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'];

/**
 * Month/year state, navigation, min/max gating, labelling and keyboard handling
 * shared by every calendar-style component (datepicker, date range, datetime picker
 * and inline calendar). Subclasses provide the calendar config, the selected date
 * (used to pick the initial month and the roving tab stop) and render hooks.
 */
@Directive()
export abstract class ChronicaCalendarBase<T> extends ChronicaFormControlBase<T> {
  @Input() initialMonth?: number;
  @Input() initialYear?: number;

  currentMonth!: ChronicaMonth;
  dayNames: string[] = [];
  monthNames: string[] = [];
  yearRange: number[] = [];
  focusedDay: number | null = null;
  liveAnnouncement = '';

  protected readonly hostRef = inject(ElementRef);

  // ── hooks ───────────────────────────────────────────────────────────────────
  /** The calendar-relevant part of the config (min/max/disabled dates, first day...) */
  protected abstract calendarConfig(): ChronicaCalendarConfig;
  /** Date used to choose the initial month and the focusable day */
  protected abstract getSelectedDate(): Date | null;
  /** Called after `currentMonth` was regenerated (re-apply selection flags...) */
  protected onMonthRendered(): void {}
  /** Called after the user changed the visible month/year */
  protected viewChanged(_type: ChronicaViewChange): void {}
  /** Element that contains the rendered day cells (overlay element for popups) */
  protected popupElement(): HTMLElement | null {
    return null;
  }

  // ── setup ───────────────────────────────────────────────────────────────────
  protected localeConfig(): ChronicaCalendarConfig {
    return { ...this.calendarConfig(), locale: this.getCurrentLocale() };
  }

  protected firstDayOfWeek(): number {
    return ChronicaCalendarUtils.getFirstDayOfWeek(this.localeConfig());
  }

  protected buildYearRange(year: number): number[] {
    const { minDate, maxDate } = this.calendarConfig();
    const minYear = minDate?.getFullYear();
    const maxYear = maxDate?.getFullYear();
    const range = ChronicaCalendarUtils.updateYearRange(year, 50).filter(
      (y) => (minYear === undefined || y >= minYear) && (maxYear === undefined || y <= maxYear)
    );
    return range.includes(year) ? range : [...range, year].sort((a, b) => a - b);
  }

  protected initializeCalendar(): void {
    const selected = this.getSelectedDate();
    const anchor = ChronicaCalendarUtils.isValidDate(selected) ? selected : new Date();
    const locale = this.getCurrentLocale();

    this.monthNames = locale.monthNames;
    const first = this.firstDayOfWeek();
    const short = [...locale.dayNamesShort];
    this.dayNames = [...short.slice(first), ...short.slice(0, first)];

    this.generateMonth(this.initialYear ?? anchor.getFullYear(), this.initialMonth ?? anchor.getMonth());
  }

  protected generateMonth(year: number, month: number): void {
    this.yearRange = this.buildYearRange(year);
    this.currentMonth = ChronicaCalendarUtils.generateCalendarMonth(year, month, this.localeConfig());
    this.onMonthRendered();
    this.cdr.markForCheck();
  }

  // ── navigation ──────────────────────────────────────────────────────────────
  previousMonth(): void {
    if (this.isPreviousMonthDisabled()) return;
    const prev = ChronicaCalendarUtils.getPreviousMonth(this.currentMonth.month, this.currentMonth.year);
    this.generateMonth(prev.year, prev.month);
    this.viewChanged('monthChange');
  }

  nextMonth(): void {
    if (this.isNextMonthDisabled()) return;
    const next = ChronicaCalendarUtils.getNextMonth(this.currentMonth.month, this.currentMonth.year);
    this.generateMonth(next.year, next.month);
    this.viewChanged('monthChange');
  }

  changeMonth(monthIndex: number): void {
    if (typeof monthIndex !== 'number' || monthIndex < 0 || monthIndex > 11) return;
    this.generateMonth(this.currentMonth.year, monthIndex);
    this.viewChanged('monthChange');
  }

  changeYear(year: number | string): void {
    const numericYear = typeof year === 'string' ? parseInt(year, 10) : year;
    if (Number.isNaN(numericYear)) return;
    this.generateMonth(numericYear, this.currentMonth.month);
    this.viewChanged('yearChange');
  }

  onMonthChange(event: Event): void {
    this.changeMonth(+(event.target as HTMLSelectElement).value);
  }

  onYearChange(event: Event): void {
    this.changeYear(+(event.target as HTMLSelectElement).value);
  }

  isPreviousMonthDisabled(): boolean {
    return ChronicaCalendarUtils.isPreviousMonthBeforeMin(
      this.currentMonth.year,
      this.currentMonth.month,
      this.calendarConfig().minDate
    );
  }

  isNextMonthDisabled(): boolean {
    return ChronicaCalendarUtils.isNextMonthAfterMax(
      this.currentMonth.year,
      this.currentMonth.month,
      this.calendarConfig().maxDate
    );
  }

  // ── grid helpers ────────────────────────────────────────────────────────────
  getDaysInMonth(): number[] {
    const { year, month } = this.currentMonth;
    const count = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: count }, (_, i) => i + 1);
  }

  getFirstDayOffset(): number[] {
    const { year, month } = this.currentMonth;
    const offset = (new Date(year, month, 1).getDay() - this.firstDayOfWeek() + 7) % 7;
    return Array.from({ length: offset }, (_, i) => i);
  }

  private weekRowsCache: { key: string; rows: (number | null)[][] } | null = null;

  /** The visible month as rows of 7 cells (`null` = padding), for `role="row"` markup */
  get showWeekNumbers(): boolean {
    return !!this.calendarConfig().showWeekNumbers;
  }

  get weekNumberHeader(): string {
    return this.getCurrentLocale().labels.weekNumber ?? 'Wk';
  }

  /** ISO week of a row of the month grid. A row can span two ISO weeks, so the middle column decides. */
  weekNumberOf(row: (number | null)[]): number | null {
    const index = row.findIndex((day) => day !== null);
    if (index < 0) return null;
    const { year, month } = this.currentMonth;
    return ChronicaCalendarUtils.getISOWeek(new Date(year, month, (row[index] as number) + (3 - index)));
  }

  get weekWord(): string {
    return this.getCurrentLocale().labels.week ?? 'Week';
  }

  weekNumberLabel(week: number | null): string {
    return `${this.weekWord} ${week}`;
  }

  get weekRows(): (number | null)[][] {
    const { year, month } = this.currentMonth;
    const offset = this.getFirstDayOffset().length;
    const key = `${year}-${month}-${offset}`;
    if (this.weekRowsCache?.key === key) return this.weekRowsCache.rows;

    const cells: (number | null)[] = [
      ...Array.from({ length: offset }, () => null),
      ...this.getDaysInMonth(),
    ];
    while (cells.length % 7 !== 0) cells.push(null);
    const rows: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

    this.weekRowsCache = { key, rows };
    return rows;
  }

  /** Accessible name of the day grid, e.g. "March 2025" */
  get gridLabel(): string {
    return `${this.monthNames[this.currentMonth.month] ?? ''} ${this.currentMonth.year}`.trim();
  }

  /** Screen-reader announcement after a date was chosen, e.g. "March 5, 2025 selected" */
  protected announceSelected(dateLabel: string): void {
    this.liveAnnouncement = `${dateLabel} ${this.getCurrentLocale().labels.selected ?? 'selected'}`;
  }

  protected dateOf(day: number): Date {
    return new Date(this.currentMonth.year, this.currentMonth.month, day);
  }

  isDateDisabled(day: number): boolean {
    return this.disabled || ChronicaCalendarUtils.isDateDisabled(this.dateOf(day), this.calendarConfig());
  }

  isToday(day: number): boolean {
    return ChronicaCalendarUtils.isSameDate(this.dateOf(day), new Date());
  }

  isWeekend(day: number): boolean {
    return ChronicaCalendarUtils.isWeekend(this.dateOf(day));
  }

  getDateLabel(day: number): string {
    return ChronicaCalendarUtils.getDateLabel(this.dateOf(day), this.getCurrentLocale());
  }

  /** Roving tabindex: exactly one day of the grid is in the tab order */
  getDayTabIndex(day: number): number {
    const { year, month } = this.currentMonth;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const selected = this.getSelectedDate();
    let target: number;
    if (this.focusedDay !== null && this.focusedDay <= daysInMonth) {
      target = this.focusedDay;
    } else if (selected && selected.getMonth() === month && selected.getFullYear() === year) {
      target = selected.getDate();
    } else {
      const today = new Date();
      target = today.getMonth() === month && today.getFullYear() === year ? today.getDate() : 1;
    }
    return day === target ? 0 : -1;
  }

  // ── keyboard ────────────────────────────────────────────────────────────────
  /** Arrow/Page/Home/End navigation. Returns true when the event was handled. */
  protected handleDayKeydown(event: KeyboardEvent, from: Date): boolean {
    if (!NAV_KEYS.includes(event.key)) return false;
    event.preventDefault();

    const date = new Date(from);
    const first = this.firstDayOfWeek();
    const dow = (date.getDay() - first + 7) % 7;

    switch (event.key) {
      case 'ArrowLeft':
        date.setDate(date.getDate() + (this.textDirection === 'rtl' ? 1 : -1));
        break;
      case 'ArrowRight':
        date.setDate(date.getDate() + (this.textDirection === 'rtl' ? -1 : 1));
        break;
      case 'ArrowUp':
        date.setDate(date.getDate() - 7);
        break;
      case 'ArrowDown':
        date.setDate(date.getDate() + 7);
        break;
      case 'PageUp':
        date.setMonth(date.getMonth() - 1);
        break;
      case 'PageDown':
        date.setMonth(date.getMonth() + 1);
        break;
      case 'Home':
        date.setDate(date.getDate() - dow);
        break;
      case 'End':
        date.setDate(date.getDate() + (6 - dow));
        break;
    }
    this.navigateToDay(date);
    return true;
  }

  onDayKeydown(event: KeyboardEvent, day: number): void {
    this.handleDayKeydown(event, this.dateOf(day));
  }

  protected navigateToDay(date: Date): void {
    if (date.getFullYear() !== this.currentMonth.year || date.getMonth() !== this.currentMonth.month) {
      this.generateMonth(date.getFullYear(), date.getMonth());
    }
    this.focusedDay = date.getDate();
    this.liveAnnouncement = ChronicaCalendarUtils.getDateLabel(date, this.getCurrentLocale());
    this.focusDate(date);
  }

  protected focusDate(date: Date): void {
    const root: HTMLElement = this.popupElement() ?? this.hostRef.nativeElement;
    setTimeout(() => {
      (root.querySelector(`[data-day="${date.getDate()}"]`) as HTMLElement | null)?.focus();
    });
  }
}
