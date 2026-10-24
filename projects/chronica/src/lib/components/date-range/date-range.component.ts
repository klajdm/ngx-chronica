import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
  TemplateRef,
  ViewChild,
  forwardRef,
  output,
} from '@angular/core';
import {
  AbstractControl,
  FormsModule,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import {
  ChronicaCalendarConfig,
  ChronicaDateRange,
  ChronicaEvent,
  DEFAULT_CALENDAR_CONFIG,
} from '../../models';
import { ChronicaCalendarUtils } from '../../utils/calendar.utils';
import { ChronicaCalendarBase } from '../../shared/calendar.base';
import { ChronicaPopupController } from '../../shared/popup.controller';
import { ChronicaTriggerComponent } from '../../shared/trigger.component';
import { ChronicaCalendarHeaderComponent } from '../../shared/calendar-header.component';

@Component({
  selector: 'chronica-date-range',
  standalone: true,
  imports: [FormsModule, ChronicaTriggerComponent, ChronicaCalendarHeaderComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ChronicaDateRangeComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => ChronicaDateRangeComponent),
      multi: true,
    },
  ],
  templateUrl: './date-range.component.html',
  styleUrls: ['./date-range.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChronicaDateRangeComponent
  extends ChronicaCalendarBase<ChronicaDateRange>
  implements OnInit, OnChanges, Validator
{
  @Input() set config(value: ChronicaCalendarConfig) {
    this._config = this.layerUnderConfig(value);
  }
  get config(): ChronicaCalendarConfig {
    return this._config;
  }
  private _config: ChronicaCalendarConfig = this.layerOverDefaults(DEFAULT_CALENDAR_CONFIG);
  @Input() placeholder = 'Select date range';
  @Input() required = false;
  @Input() minDate: Date | null = null;
  @Input() maxDate: Date | null = null;

  readonly dateRangeChange = output<ChronicaDateRange>();
  readonly calendarEvent = output<ChronicaEvent>();

  private _dateRange: ChronicaDateRange = { startDate: null, endDate: null };
  private _selectingStartDate = true;
  hoveredDate: Date | null = null;

  @ViewChild('dateRangeTemplate', { static: true }) dateRangeTemplate!: TemplateRef<unknown>;

  private readonly popup = new ChronicaPopupController({
    template: () => this.dateRangeTemplate,
    isDisabled: () => this.disabled,
    initialFocus: '[data-day][tabindex="0"]',
    touched: () => this.onTouched(),
    beforeOpen: () => {
      const dateToShow = this._dateRange.startDate || new Date();
      this.generateMonth(dateToShow.getFullYear(), dateToShow.getMonth());
      this._selectingStartDate = !this._dateRange.startDate || !this._dateRange.endDate;
    },
  });

  private mergedConfig?: {
    config: ChronicaCalendarConfig;
    min: Date | null;
    max: Date | null;
    value: ChronicaCalendarConfig;
  };

  get isPopupOpen(): boolean {
    return this.popup.isOpen;
  }

  openPopup(): void {
    this.popup.open();
  }

  closePopup(): void {
    this.popup.close();
  }

  // ── lifecycle ───────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.initializeCalendar();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['config'] || changes['locale']) {
      this.initializeCalendar();
    }
    if (changes['minDate'] || changes['maxDate']) {
      this.yearRange = this.buildYearRange(this.currentMonth?.year ?? new Date().getFullYear());
      this.cdr.markForCheck();
    }
  }

  // ── calendar base hooks ─────────────────────────────────────────────────────
  /** Explicit minDate/maxDate inputs win over the ones in `config` */
  protected calendarConfig(): ChronicaCalendarConfig {
    const m = this.mergedConfig;
    if (m && m.config === this.config && m.min === this.minDate && m.max === this.maxDate) {
      return m.value;
    }
    const value: ChronicaCalendarConfig = {
      ...this.config,
      minDate: this.minDate ?? this.config.minDate,
      maxDate: this.maxDate ?? this.config.maxDate,
    };
    this.mergedConfig = { config: this.config, min: this.minDate, max: this.maxDate, value };
    return value;
  }

  protected getSelectedDate(): Date | null {
    return this._dateRange.startDate;
  }

  protected override popupElement(): HTMLElement | null {
    return this.popup.overlayElement;
  }

  // ── forms ───────────────────────────────────────────────────────────────────
  writeValue(value: ChronicaDateRange | null): void {
    if (value) {
      const toDate = (v: Date | null | undefined): Date | null => {
        if (!v) return null;
        const d = new Date(v);
        return ChronicaCalendarUtils.isValidDate(d) ? d : null;
      };
      let startDate = toDate(value.startDate);
      let endDate = toDate(value.endDate);
      if (startDate && endDate && endDate < startDate) {
        [startDate, endDate] = [endDate, startDate];
      }
      this._dateRange = { startDate, endDate };
    } else {
      this._dateRange = { startDate: null, endDate: null };
    }
    this.cdr.markForCheck();
  }

  validate(control: AbstractControl): ValidationErrors | null {
    if (this.parseError) {
      return { invalidDate: true };
    }
    const value = control.value as ChronicaDateRange | null;
    const start = value?.startDate ?? null;
    const end = value?.endDate ?? null;
    const { minDate, maxDate } = this.calendarConfig();
    if (!start && !end) {
      return this.required ? { required: true } : null;
    }
    if (!start || !end) {
      return { incompleteRange: true };
    }
    if (end < start) {
      return { invalidRange: true };
    }
    if (ChronicaCalendarUtils.isOutOfRange(start, minDate, null)) {
      return { minDate: { min: minDate, actual: start } };
    }
    if (ChronicaCalendarUtils.isOutOfRange(end, null, maxDate)) {
      return { maxDate: { max: maxDate, actual: end } };
    }
    const config = this.calendarConfig();
    if (
      ChronicaCalendarUtils.isDateDisabled(start, config) ||
      ChronicaCalendarUtils.isDateDisabled(end, config)
    ) {
      return { disabledDate: true };
    }
    return null;
  }

  /** Immutable copy handed to consumers so internal mutation never leaks out */
  private snapshot(): ChronicaDateRange {
    return {
      startDate: this._dateRange.startDate ? new Date(this._dateRange.startDate) : null,
      endDate: this._dateRange.endDate ? new Date(this._dateRange.endDate) : null,
    };
  }

  private emitRange(): void {
    const value = this.snapshot();
    this.onChange(value);
    this.dateRangeChange.emit(value);
    this.cdr.markForCheck();
  }

  // ── selection ───────────────────────────────────────────────────────────────
  selectDate(day: number): void {
    if (this.isDayDisabled(day)) return;

    const selectedDate = this.dateOf(day);

    this.setParseError(false);
    if (this._selectingStartDate) {
      this._dateRange = { startDate: selectedDate, endDate: null };
      this._selectingStartDate = false;
    } else {
      const start = this._dateRange.startDate;
      this._dateRange =
        start && selectedDate < start
          ? { startDate: selectedDate, endDate: start }
          : { startDate: start, endDate: selectedDate };
      this._selectingStartDate = true;
      this.closePopup();
    }

    this.announceSelected(this.getDateLabel(day));
    this.emitRange();
    this.calendarEvent.emit({
      type: 'dateSelect',
      payload: new Date(selectedDate),
      timestamp: Date.now(),
    });
  }

  onDateHover(day: number): void {
    this.hoveredDate = this.dateOf(day);
  }

  onDateLeave(): void {
    this.hoveredDate = null;
  }

  // ── state checks ────────────────────────────────────────────────────────────
  isStartDate(day: number): boolean {
    const start = this._dateRange.startDate;
    return !!start && ChronicaCalendarUtils.isSameDate(this.dateOf(day), start);
  }

  isEndDate(day: number): boolean {
    const end = this._dateRange.endDate;
    return !!end && ChronicaCalendarUtils.isSameDate(this.dateOf(day), end);
  }

  isInRange(day: number): boolean {
    const { startDate, endDate } = this._dateRange;
    if (!startDate || !endDate) return false;
    const date = this.dateOf(day);
    return (
      date >= ChronicaCalendarUtils.stripTime(startDate) &&
      date <= ChronicaCalendarUtils.stripTime(endDate)
    );
  }

  isInHoverRange(day: number): boolean {
    if (!this._dateRange.startDate || !this.hoveredDate || this._selectingStartDate) {
      return false;
    }
    const date = this.dateOf(day);
    const start = ChronicaCalendarUtils.stripTime(this._dateRange.startDate);
    const end = this.hoveredDate;
    return (date > start && date < end) || (date > end && date < start);
  }

  isDayDisabled(day: number): boolean {
    return this.isDateDisabled(day);
  }

  override getDayTabIndex(day: number): number {
    return this.isDayDisabled(day) ? -1 : super.getDayTabIndex(day);
  }

  getDayLabel(day: number): string {
    const labels = this.getCurrentLocale().labels;
    return (
      this.getDateLabel(day) +
      (this.isDayDisabled(day) ? ` (${labels.disabled ?? 'disabled'})` : '') +
      (this.isStartDate(day) ? ` (${labels.startDate ?? 'start date'})` : '') +
      (this.isEndDate(day) ? ` (${labels.endDate ?? 'end date'})` : '')
    );
  }

  // ── presets (normalised to local midnight) ──────────────────────────────────
  private applyPreset(startDate: Date, endDate: Date): void {
    this._dateRange = {
      startDate: ChronicaCalendarUtils.stripTime(startDate),
      endDate: ChronicaCalendarUtils.stripTime(endDate),
    };
    this._selectingStartDate = true;
    this.emitRange();
    this.closePopup();
  }

  selectToday(): void {
    if (this.disabled) return;
    const today = new Date();
    if (ChronicaCalendarUtils.isDateDisabled(today, this.calendarConfig())) return;
    this.applyPreset(today, today);
  }

  selectThisWeek(): void {
    if (this.disabled) return;
    const today = ChronicaCalendarUtils.stripTime(new Date());
    const offset = (today.getDay() - this.firstDayOfWeek() + 7) % 7;
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    this.applyPreset(start, end);
  }

  selectThisMonth(): void {
    if (this.disabled) return;
    const today = new Date();
    this.applyPreset(
      new Date(today.getFullYear(), today.getMonth(), 1),
      new Date(today.getFullYear(), today.getMonth() + 1, 0)
    );
  }

  /** Enter / blur in the text field (editable mode): "03/12/2025 - 03/18/2025" (the order is fixed if reversed) */
  onTextCommit(raw: string): void {
    const text = raw.trim();
    const { startDate, endDate } = this._dateRange;
    if (text === (startDate || endDate ? this.formattedDateRange : '') && !this.parseError) {
      return;
    }
    if (!text) {
      this.setParseError(false);
      this.clearRange();
      this.onTouched();
      return;
    }

    const locale = this.getCurrentLocale();
    const config = this.calendarConfig();
    const parts = text.split(/\s+(?:-|–|—|to)\s+/i);
    const dates = parts.length === 2 ? parts.map((p) => ChronicaCalendarUtils.parseDate(p, locale)) : [];
    if (dates.length !== 2 || dates.some((d) => !d || ChronicaCalendarUtils.isDateDisabled(d, config))) {
      this.setParseError(true);
      this.onTouched();
      return;
    }

    const [a, b] = dates as Date[];
    const [start, end] = a <= b ? [a, b] : [b, a];
    this.setParseError(false);
    this._dateRange = { startDate: start, endDate: end };
    this._selectingStartDate = true;
    this.generateMonth(start.getFullYear(), start.getMonth());
    this.emitRange();
  }

  clearRange(): void {
    this._dateRange = { startDate: null, endDate: null };
    this._selectingStartDate = true;
    this.emitRange();
  }

  getDaysDifference(): number {
    const { startDate, endDate } = this._dateRange;
    return startDate && endDate ? ChronicaCalendarUtils.daysBetweenInclusive(startDate, endDate) : 0;
  }

  // ── formatting / getters ────────────────────────────────────────────────────
  formatDate(date: Date): string {
    return ChronicaCalendarUtils.formatDate(date, this.getCurrentLocale());
  }

  get dateRange(): ChronicaDateRange {
    return this._dateRange;
  }

  get isSelectingStartDate(): boolean {
    return this._selectingStartDate;
  }

  get formattedDateRange(): string {
    const { startDate, endDate } = this._dateRange;
    if (!startDate && !endDate) {
      return this.placeholder;
    }
    const labels = this.getCurrentLocale().labels;
    const startStr = startDate ? this.formatDate(startDate) : '';
    const endStr = endDate ? this.formatDate(endDate) : '';

    if (startStr && endStr) return `${startStr} - ${endStr}`;
    if (startStr) return `${startStr} - ${labels.selectEndDate ?? 'Select end date'}`;
    if (endStr) return `${labels.selectStartDate ?? 'Select start date'} - ${endStr}`;
    return this.placeholder;
  }
}
