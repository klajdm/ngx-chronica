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
import { NgTemplateOutlet } from '@angular/common';
import { AbstractControl, FormsModule, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import {
  ChronicaCalendarConfig,
  ChronicaDateTimeConfig,
  ChronicaDateTimeValue,
  ChronicaTimeConfig,
  ChronicaTimeValue,
  DEFAULT_CALENDAR_CONFIG,
  DEFAULT_DATETIME_CONFIG,
  DEFAULT_TIME_CONFIG,
} from '../../models/index';
import { ChronicaCalendarUtils } from '../../utils/calendar.utils';
import { ChronicaTimeUtils } from '../../utils/time.utils';
import { ChronicaCalendarBase } from '../../shared/calendar.base';
import { ChronicaPopupController, ChronicaPopupPosition } from '../../shared/popup.controller';
import { ChronicaTimeSelection } from '../../shared/time-selection';
import { ChronicaTriggerComponent } from '../../shared/trigger.component';
import { ChronicaCalendarHeaderComponent } from '../../shared/calendar-header.component';
import { ChronicaOptionColumnComponent } from '../../shared/option-column.component';

@Component({
  selector: 'chronica-datetime-picker',
  standalone: true,
  imports: [
    FormsModule,
    NgTemplateOutlet,
    ChronicaTriggerComponent,
    ChronicaCalendarHeaderComponent,
    ChronicaOptionColumnComponent,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ChronicaDateTimePickerComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => ChronicaDateTimePickerComponent),
      multi: true,
    },
  ],
  templateUrl: './datetime-picker.component.html',
  styleUrls: ['./datetime-picker.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChronicaDateTimePickerComponent
  extends ChronicaCalendarBase<ChronicaDateTimeValue>
  implements OnInit, OnChanges, Validator
{
  @Input() set config(value: ChronicaDateTimeConfig) {
    this._config = this.layerUnderConfig(value);
  }
  get config(): ChronicaDateTimeConfig {
    return this._config;
  }
  private _config: ChronicaDateTimeConfig = this.layerOverDefaults(DEFAULT_DATETIME_CONFIG);
  @Input() placeholder = 'Select date and time';
  @Input() required = false;
  @Input() hideInput = false;
  @Input() popupPosition: ChronicaPopupPosition = 'auto';

  readonly dateTimeChange = output<ChronicaDateTimeValue>();
  readonly dateSelected = output<Date>();
  readonly timeSelected = output<ChronicaTimeValue>();
  readonly calendarOpened = output<void>();
  readonly calendarClosed = output<void>();

  private _value: ChronicaDateTimeValue = { date: null, time: null };

  private readonly selection = new ChronicaTimeSelection(() => {
    const cfg = this.effectiveTimeConfig;
    return {
      is24h: cfg.timeFormat === '24h',
      showSeconds: !!cfg.showSeconds,
      minuteStep: cfg.minuteStep,
      secondStep: cfg.secondStep,
    };
  });

  // Column state lives in the shared selection helper; these keep the public surface unchanged
  get selectedHour(): number {
    return this.selection.hour;
  }
  set selectedHour(value: number) {
    this.selection.hour = value;
  }
  get selectedMinute(): number {
    return this.selection.minute;
  }
  set selectedMinute(value: number) {
    this.selection.minute = value;
  }
  get selectedSecond(): number {
    return this.selection.second;
  }
  set selectedSecond(value: number) {
    this.selection.second = value;
  }
  get selectedPeriod(): 'AM' | 'PM' {
    return this.selection.period;
  }
  set selectedPeriod(value: 'AM' | 'PM') {
    this.selection.period = value;
  }
  get hours(): number[] {
    return this.selection.hours;
  }
  get minutes(): number[] {
    return this.selection.minutes;
  }
  get seconds(): number[] {
    return this.selection.seconds;
  }

  activeTab: 'date' | 'time' = 'date';

  private cachedTimeConfig: { source: unknown; value: ChronicaTimeConfig } | null = null;
  private cachedCalendarConfig: { source: unknown; value: ChronicaCalendarConfig } | null = null;

  @ViewChild('datetimePickerTemplate', { static: true })
  datetimePickerTemplate!: TemplateRef<unknown>;

  private readonly popup = new ChronicaPopupController({
    template: () => this.datetimePickerTemplate,
    isDisabled: () => this.disabled,
    position: () => this.popupPosition,
    initialFocus: '[data-day][tabindex="0"], .selected, button',
    scrollSelected: '.chronica-option.selected',
    touched: () => this.onTouched(),
    beforeOpen: () => {
      if (ChronicaCalendarUtils.isValidDate(this._value.date)) {
        this.generateMonth(this._value.date.getFullYear(), this._value.date.getMonth());
      }
    },
    afterOpen: () => this.calendarOpened.emit(),
    afterClose: () => this.calendarClosed.emit(),
  });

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
    this.initializeComponent();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['config']) {
      this.initializeComponent();
    }
  }

  private initializeComponent(): void {
    this.initializeCalendar();
    this.initializeTimeLists();
    if (!this._value.date && !this._value.time) {
      this.resetToCurrentDateTime();
    }
  }

  // ── calendar base hooks ─────────────────────────────────────────────────────
  protected calendarConfig(): ChronicaCalendarConfig {
    return this.effectiveCalendarConfig;
  }

  protected getSelectedDate(): Date | null {
    return this._value.date;
  }

  protected override popupElement(): HTMLElement | null {
    return this.popup.overlayElement;
  }

  // ── layout ──────────────────────────────────────────────────────────────────
  get layout(): string {
    return this.config.layout ?? 'inline';
  }

  switchTab(tab: 'date' | 'time'): void {
    this.activeTab = tab;
  }

  // ── time lists / selection ──────────────────────────────────────────────────
  private initializeTimeLists(): void {
    this.selection.buildLists();
  }

  private resetToCurrentDateTime(): void {
    const now = new Date();
    this.updateTimeSelection({
      hours: now.getHours(),
      minutes: now.getMinutes(),
      seconds: now.getSeconds(),
    });
  }

  private updateTimeSelection(time: ChronicaTimeValue): void {
    this.selection.set(time);
  }

  private buildTimeFromSelection(): ChronicaTimeValue {
    return this.selection.current();
  }

  onHourChange(hour: number): void {
    this.selectedHour = hour;
    this.updateTimeValue();
  }

  onMinuteChange(minute: number): void {
    this.selectedMinute = minute;
    this.updateTimeValue();
  }

  onSecondChange(second: number): void {
    this.selectedSecond = second;
    this.updateTimeValue();
  }

  onPeriodChange(period: 'AM' | 'PM'): void {
    this.selectedPeriod = period;
    this.updateTimeValue();
  }

  private updateTimeValue(): void {
    const time = this.buildTimeFromSelection();
    this._value.time = time;
    this.timeSelected.emit(time);
    this.updateValue();
  }

  setCurrentTime(): void {
    const now = new Date();
    const time: ChronicaTimeValue = {
      hours: now.getHours(),
      minutes: now.getMinutes(),
      seconds: this.showSeconds ? now.getSeconds() : undefined,
    };
    this.updateTimeSelection(time);
    this._value.time = time;
    this.timeSelected.emit(time);
    this.updateValue();
  }

  setCurrentDateTime(): void {
    const now = new Date();
    this.generateMonth(now.getFullYear(), now.getMonth());
    if (!this.isDateDisabled(now.getDate())) {
      const today = ChronicaCalendarUtils.stripTime(now);
      this._value.date = today;
      this.dateSelected.emit(new Date(today));
    }
    this.setCurrentTime();
  }

  clearDateTime(): void {
    this._value = { date: null, time: null };
    this.onChange(null);
    this.dateTimeChange.emit({ date: null, time: null });
    this.closePopup();
  }

  validate(_control: AbstractControl): ValidationErrors | null {
    return this.parseError ? { invalidDateTime: true } : null;
  }

  /** Enter / blur in the text field (editable mode): "03/12/2025 14:30", "03/12/2025 2:30 PM" or just a date */
  onTextCommit(raw: string): void {
    const text = raw.trim();
    if (text === this.formattedDateTime && !this.parseError) {
      return;
    }
    if (!text) {
      this.setParseError(false);
      this._value = { date: null, time: null };
      this.updateValue();
      this.onTouched();
      return;
    }

    const tail = text.match(/^(.+?)[\sT,]+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]m)?)$/i);
    const date = ChronicaCalendarUtils.parseDate(tail ? tail[1] : text, this.getCurrentLocale());
    const typedTime = tail ? (ChronicaTimeUtils.parseTime(tail[2], '24h') ?? ChronicaTimeUtils.parseTime(tail[2], '12h')) : null;
    if (!date || (tail && !typedTime) || ChronicaCalendarUtils.isDateDisabled(date, this.calendarConfig())) {
      this.setParseError(true);
      this.onTouched();
      return;
    }

    this.setParseError(false);
    this.generateMonth(date.getFullYear(), date.getMonth());
    this._value.date = date;
    if (typedTime) {
      const time = { hours: typedTime.hours, minutes: typedTime.minutes, seconds: this.showSeconds ? typedTime.seconds : undefined };
      this._value.time = time;
      this.updateTimeSelection(time);
    } else if (!this._value.time) {
      this._value.time = this.buildTimeFromSelection();
    }
    this.updateValue();
  }

  // ── date selection ──────────────────────────────────────────────────────────
  selectDate(day: number): void {
    if (this.isDateDisabled(day)) return;

    const selectedDate = this.dateOf(day);
    this.setParseError(false);
    this._value.date = selectedDate;

    // The time columns already display a time; commit it so the value is complete
    if (!this._value.time) {
      this._value.time = this.buildTimeFromSelection();
      this.timeSelected.emit({ ...this._value.time });
    }

    this.announceSelected(this.getDateLabel(day));
    this.dateSelected.emit(new Date(selectedDate));
    this.updateValue();
  }

  isSelectedDate(day: number): boolean {
    const date = this._value.date;
    if (!date) return false;
    return ChronicaCalendarUtils.isSameDate(date, this.dateOf(day));
  }

  goToToday(): void {
    const today = new Date();
    this.generateMonth(today.getFullYear(), today.getMonth());
    this.selectDate(today.getDate());
  }

  // ── value plumbing ──────────────────────────────────────────────────────────
  writeValue(value: ChronicaDateTimeValue | null): void {
    if (value) {
      this._value = {
        ...value,
        date: ChronicaCalendarUtils.isValidDate(value.date) ? value.date : null,
      };
      if (ChronicaCalendarUtils.isValidDate(this._value.date) && this.currentMonth) {
        this.generateMonth(this._value.date.getFullYear(), this._value.date.getMonth());
      }
      if (value.time) {
        this.updateTimeSelection(value.time);
      }
    } else {
      this._value = { date: null, time: null };
      this.resetToCurrentDateTime();
    }
    this.cdr.markForCheck();
  }

  private updateValue(): void {
    const requireBoth = this.config.requireBoth ?? true;
    const isComplete = !!this._value.date && !!this._value.time;
    const snapshot: ChronicaDateTimeValue = {
      ...this._value,
      date: this._value.date ? new Date(this._value.date) : null,
      time: this._value.time ? { ...this._value.time } : null,
    };
    this.onChange(requireBoth && !isComplete ? null : snapshot);
    this.dateTimeChange.emit(snapshot);
    this.cdr.markForCheck();
  }

  // ── formatting ──────────────────────────────────────────────────────────────
  private formatDate(date: Date): string {
    return ChronicaCalendarUtils.formatDate(date, this.getCurrentLocale());
  }

  private formatTime(time: ChronicaTimeValue): string {
    const { hours, minutes, seconds } = time;
    const pad = (n: number) => n.toString().padStart(2, '0');
    const withSeconds = this.showSeconds ? `:${pad(seconds || 0)}` : '';

    if (this.format24Hour) {
      return `${pad(hours)}:${pad(minutes)}${withSeconds}`;
    }
    const { hour, period } = ChronicaTimeUtils.toSelection(hours, false);
    return `${hour}:${pad(minutes)}${withSeconds} ${period}`;
  }

  get formattedDate(): string {
    return this._value.date ? this.formatDate(this._value.date) : '';
  }

  get formattedTimeDisplay(): string {
    return this._value.time ? this.formatTime(this._value.time) : '';
  }

  get formattedDateTime(): string {
    if (!this._value.date && !this._value.time) {
      return '';
    }
    const labels = this.getCurrentLocale().labels;
    const datePart = this._value.date ? this.formatDate(this._value.date) : (labels.noDate ?? 'No date');
    const timePart = this._value.time ? this.formatTime(this._value.time) : (labels.noTime ?? 'No time');
    return `${datePart} ${timePart}`;
  }

  get dateTimeValue(): ChronicaDateTimeValue {
    return this._value;
  }

  get format24Hour(): boolean {
    return this.effectiveTimeConfig.timeFormat === '24h';
  }

  get showSeconds(): boolean {
    return !!this.effectiveTimeConfig.showSeconds;
  }

  get effectiveTimeConfig(): ChronicaTimeConfig {
    const source = this.config.timeConfig;
    if (!this.cachedTimeConfig || this.cachedTimeConfig.source !== source) {
      this.cachedTimeConfig = {
        source,
        value: { ...(DEFAULT_TIME_CONFIG as ChronicaTimeConfig), ...(source || {}) },
      };
    }
    return this.cachedTimeConfig.value;
  }

  get effectiveCalendarConfig(): ChronicaCalendarConfig {
    const source = this.config.calendarConfig;
    if (!this.cachedCalendarConfig || this.cachedCalendarConfig.source !== source) {
      this.cachedCalendarConfig = {
        source,
        value: { ...(DEFAULT_CALENDAR_CONFIG as ChronicaCalendarConfig), ...(source || {}) },
      };
    }
    return this.cachedCalendarConfig.value;
  }
}
