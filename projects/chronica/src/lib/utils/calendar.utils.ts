import {
  CHRONICA_LOCALES,
  ChronicaCalendarConfig,
  ChronicaDate,
  ChronicaLocale,
  ChronicaMonth,
  DEFAULT_CALENDAR_CONFIG,
} from '../models';

/**
 * Calendar utility functions
 */
export class ChronicaCalendarUtils {
  /**
   * Check if a date is today
   */
  static isToday(date: Date): boolean {
    return this.isSameDate(date, new Date());
  }

  /**
   * Check if a date is a weekend
   */
  static isWeekend(date: Date): boolean {
    const day = date.getDay();
    return day === 0 || day === 6; // Sunday or Saturday
  }

  /**
   * Get the first day of the month
   */
  static getFirstDayOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  /**
   * Get the last day of the month
   */
  static getLastDayOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0);
  }

  /**
   * Add months to a date
   */
  static addMonths(date: Date, months: number): Date {
    const newDate = new Date(date);
    const day = newDate.getDate();
    newDate.setDate(1);
    newDate.setMonth(newDate.getMonth() + months);
    const daysInTarget = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0).getDate();
    newDate.setDate(Math.min(day, daysInTarget));
    return newDate;
  }

  /**
   * Add days to a date
   */
  static addDays(date: Date, days: number): Date {
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() + days);
    return newDate;
  }

  /**
   * Format date according to locale
   */
  static formatDate(date: Date, locale: ChronicaLocale): string {
    // Simple implementation - in real world, you'd use Intl.DateTimeFormat
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear().toString();

    return locale.dateFormat.replace('dd', day).replace('MM', month).replace('yyyy', year);
  }

  /** ISO 8601 week number (1-53): weeks start on Monday and week 1 is the one holding the year's first Thursday */
  static getISOWeek(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const day = d.getUTCDay() || 7; // Sunday -> 7
    d.setUTCDate(d.getUTCDate() + 4 - day); // the Thursday of this week decides the year
    const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
    return Math.ceil(((d.getTime() - yearStart) / 86400000 + 1) / 7);
  }

  /**
   * Parses text typed in the locale's date format (`dd`, `MM`, `yyyy` tokens in any order and with any
   * separators): "03.12.2025", "3/12/2025" or the compact "03122025". Returns `null` for anything that is
   * not a real calendar date (31 February is rejected, not rolled over).
   */
  static parseDate(text: string, locale: ChronicaLocale): Date | null {
    const order = Array.from(locale.dateFormat.matchAll(/yyyy|MM|dd/g)).map((m) => m[0]);
    if (order.length !== 3 || new Set(order).size !== 3) return null;

    const trimmed = text.trim();
    let parts: string[];
    if (/^\d+$/.test(trimmed)) {
      // compact form without separators: split by the width of each token
      if (trimmed.length !== 8) return null;
      let at = 0;
      parts = order.map((token) => {
        const width = token === 'yyyy' ? 4 : 2;
        const part = trimmed.slice(at, at + width);
        at += width;
        return part;
      });
    } else {
      parts = trimmed.match(/\d+/g) ?? [];
      // only digits and separators are allowed, nothing else may sit between the numbers
      if (parts.length !== 3 || /[^\d\s./\-,]/.test(trimmed)) return null;
    }

    const value: Record<string, number> = {};
    for (let i = 0; i < 3; i++) {
      const part = parts[i];
      if (order[i] === 'yyyy' ? part.length !== 4 : part.length > 2) return null;
      value[order[i]] = Number(part);
    }
    const date = new Date(value['yyyy'], value['MM'] - 1, value['dd']);
    // reject rolled-over dates (31/02 -> 03/03) and years the Date constructor maps into 19xx
    const real =
      date.getFullYear() === value['yyyy'] &&
      date.getMonth() === value['MM'] - 1 &&
      date.getDate() === value['dd'];
    return real ? date : null;
  }

  /**
   * Resolve the effective first day of week: explicit config wins, then the
   * locale's weekStartsOn, then Sunday. Always returns an integer 0-6.
   */
  static getFirstDayOfWeek(config?: ChronicaCalendarConfig | null, locale?: ChronicaLocale): number {
    const raw = config?.firstDayOfWeek ?? config?.locale?.weekStartsOn ?? locale?.weekStartsOn ?? 0;
    const n = Math.trunc(Number(raw));
    return Number.isFinite(n) ? ((n % 7) + 7) % 7 : 0;
  }

  /** True when the value is a real, valid Date instance */
  static isValidDate(value: unknown): value is Date {
    return value instanceof Date && !Number.isNaN(value.getTime());
  }

  /** True when date (day precision) is before minDate or after maxDate */
  static isOutOfRange(date: Date, minDate?: Date | null, maxDate?: Date | null): boolean {
    const t = this.stripTime(date).getTime();
    if (minDate && t < this.stripTime(minDate).getTime()) return true;
    if (maxDate && t > this.stripTime(maxDate).getTime()) return true;
    return false;
  }

  /** Whether the month before (year, month) lies entirely before minDate */
  static isPreviousMonthBeforeMin(year: number, month: number, minDate?: Date | null): boolean {
    if (!minDate) return false;
    const lastOfPrev = new Date(year, month, 0);
    return lastOfPrev.getTime() < this.stripTime(minDate).getTime();
  }

  /** Whether the month after (year, month) lies entirely after maxDate */
  static isNextMonthAfterMax(year: number, month: number, maxDate?: Date | null): boolean {
    if (!maxDate) return false;
    const firstOfNext = new Date(year, month + 1, 1);
    return firstOfNext.getTime() > this.stripTime(maxDate).getTime();
  }

  /** Inclusive number of calendar days between two dates (DST safe) */
  static daysBetweenInclusive(start: Date, end: Date): number {
    const a = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
    const b = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
    return Math.round((b - a) / 86400000) + 1;
  }

  /** Locale-aware long label, e.g. "Monday, March 5, 2025" */
  static getDateLabel(date: Date, locale: ChronicaLocale): string {
    const dayName = locale.dayNames?.[date.getDay()] ?? '';
    const monthName = locale.monthNames[date.getMonth()];
    return `${dayName}, ${monthName} ${date.getDate()}, ${date.getFullYear()}`;
  }

  /** Scroll each selected list option to the middle of its scroll container */
  static scrollSelectedIntoView(root: HTMLElement | null | undefined, optionSelector: string): void {
    root?.querySelectorAll<HTMLElement>(optionSelector).forEach((option) => {
      const container = option.parentElement;
      if (container) {
        container.scrollTop = option.offsetTop - container.clientHeight / 2 + option.offsetHeight / 2;
      }
    });
  }

  /** Sanitise a numeric step so loops always terminate (positive integer) */
  static safeStep(step: number | undefined | null, fallback = 1): number {
    const n = Math.floor(Number(step));
    return Number.isFinite(n) && n >= 1 ? n : fallback;
  }

  /**
   * Strip time from a Date (normalize to local midnight)
   */
  static stripTime(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  /**
   * Generates a calendar month with all dates
   */
  static generateCalendarMonth(
    year: number,
    month: number,
    config: ChronicaCalendarConfig = DEFAULT_CALENDAR_CONFIG
  ): ChronicaMonth {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const firstDayOfWeek = this.getFirstDayOfWeek(config);

    // Calculate the first date to show (might be from previous month)
    const startDate = new Date(firstDayOfMonth);
    const dayOfWeek = (firstDayOfMonth.getDay() - firstDayOfWeek + 7) % 7;
    startDate.setDate(startDate.getDate() - dayOfWeek);

    // Calculate the last date to show (might be from next month)
    const endDate = new Date(lastDayOfMonth);
    const daysToAdd = 6 - ((lastDayOfMonth.getDay() - firstDayOfWeek + 7) % 7);
    endDate.setDate(endDate.getDate() + daysToAdd);

    const weeks: ChronicaDate[][] = [];
    const dates: ChronicaDate[] = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const week: ChronicaDate[] = [];

      for (let i = 0; i < 7; i++) {
        const calendarDate = this.createCalendarDate(currentDate, month, year, config);
        week.push(calendarDate);
        dates.push(calendarDate);
        currentDate.setDate(currentDate.getDate() + 1);
      }

      weeks.push(week);
    }

    // Get locale for month name
    const locale = config.locale || CHRONICA_LOCALES['en-US'];
    const displayName = locale.monthNames[month];

    return {
      month,
      year,
      displayName,
      dates,
      weeks,
    };
  }

  /**
   * Creates a ChronicaDate object
   */
  static createCalendarDate(
    date: Date,
    currentMonth: number,
    currentYear: number,
    config: ChronicaCalendarConfig
  ): ChronicaDate {
    const stripped = this.stripTime(date);
    const today = this.stripTime(new Date());
    const isToday = this.isSameDate(stripped, today);
    const isInCurrentMonth = date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const isDisabled = this.isDateDisabled(date, config);

    return {
      date: stripped,
      selected: false,
      isToday,
      inCurrentMonth: isInCurrentMonth,
      disabled: isDisabled,
      isWeekend,
    };
  }

  /**
   * Checks if a date is disabled based on config
   */
  static isDateDisabled(date: Date, config: ChronicaCalendarConfig): boolean {
    const d = this.stripTime(date);

    if (config.minDate && d.getTime() < this.stripTime(config.minDate).getTime()) {
      return true;
    }

    if (config.maxDate && d.getTime() > this.stripTime(config.maxDate).getTime()) {
      return true;
    }

    if (config.disabledDaysOfWeek?.includes(d.getDay())) {
      return true;
    }

    if (config.dateFilter && !config.dateFilter(new Date(d))) {
      return true;
    }

    if (config.disabledDates) {
      return config.disabledDates.some((disabledDate) =>
        this.isSameDate(d, this.stripTime(disabledDate))
      );
    }

    return false;
  }

  /**
   * Checks if two dates are the same day
   */
  static isSameDate(date1: Date, date2: Date): boolean {
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    );
  }

  /**
   * Gets the day names based on first day of week setting
   */
  getDayNames(config: ChronicaCalendarConfig = DEFAULT_CALENDAR_CONFIG): string[] {
    const locale = config.locale || CHRONICA_LOCALES['en-US'];
    const firstDayOfWeek = ChronicaCalendarUtils.getFirstDayOfWeek(config, locale);
    const dayNames = [...locale.dayNamesShort];

    if (firstDayOfWeek > 0) {
      return [...dayNames.slice(firstDayOfWeek), ...dayNames.slice(0, firstDayOfWeek)];
    }

    return dayNames;
  }

  /**
   * Gets the previous month/year
   */
  static getPreviousMonth(month: number, year: number): { month: number; year: number } {
    if (month === 0) {
      return { month: 11, year: year - 1 };
    }
    return { month: month - 1, year };
  }

  /**
   * Gets the next month/year
   */
  static getNextMonth(month: number, year: number): { month: number; year: number } {
    if (month === 11) {
      return { month: 0, year: year + 1 };
    }
    return { month: month + 1, year };
  }

  /**
   * Generates the 10 years that form the decade containing a given year
   */
  static generateDecadeGrid(centerYear: number): number[] {
    const startDecade = Math.floor(centerYear / 10) * 10;
    return Array.from({ length: 10 }, (_, i) => startDecade + i);
  }

  /**
   * Generates a year range centered around a given year (`span` years either side)
   */
  static updateYearRange(centerYear: number, span = 10): number[] {
    const start = centerYear - span;
    const end = centerYear + span;
    const newYearRange: number[] = [];
    for (let year = start; year <= end; year++) {
      newYearRange.push(year);
    }

    return newYearRange;
  }
}
