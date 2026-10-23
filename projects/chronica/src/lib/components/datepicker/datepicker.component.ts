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
  ChronicaEvent,
  DEFAULT_CALENDAR_CONFIG,
} from '../../models/index';
import { ChronicaCalendarUtils } from '../../utils/calendar.utils';
import { ChronicaCalendarBase, ChronicaViewChange } from '../../shared/calendar.base';
import { ChronicaPopupController, ChronicaPopupPosition } from '../../shared/popup.controller';
import { ChronicaTriggerComponent } from '../../shared/trigger.component';
import { ChronicaCalendarHeaderComponent } from '../../shared/calendar-header.component';

@Component({
  selector: 'chronica-datepicker',
  standalone: true,
  imports: [FormsModule, ChronicaTriggerComponent, ChronicaCalendarHeaderComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ChronicaDatepickerComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => ChronicaDatepickerComponent),
      multi: true,
    },
  ],
  templateUrl: './datepicker.component.html',
  styleUrls: ['./datepicker.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChronicaDatepickerComponent
  extends ChronicaCalendarBase<Date>
  implements OnInit, OnChanges, Validator
{
  /** The text last committed in editable mode could not be read as an allowed date */
  protected parseError = false;
  private validatorChange: () => void = () => {};

  @Input() selectedDate: Date | null = null;
  @Input() set config(value: ChronicaCalendarConfig) {
    this._config = this.layerUnderConfig(value);
  }
  get config(): ChronicaCalendarConfig {
    return this._config;
  }
  private _config: ChronicaCalendarConfig = this.layerOverDefaults(DEFAULT_CALENDAR_CONFIG);
  @Input() popupPosition: ChronicaPopupPosition = 'auto';
  @Input() hideInput = false;
  /** Let people type or paste a date (in the locale's format) instead of only picking one */
  @Input() editable = false;
  @Input() placeholder = 'Select date';
  @Input() required = false;

  readonly dateSelected = output<Date>();
  readonly monthChanged = output<{ month: number; year: number }>();
  readonly calendarEvent = output<ChronicaEvent>();

  @ViewChild('calendarTemplate', { static: true }) calendarTemplate!: TemplateRef<unknown>;

  private readonly popup = new ChronicaPopupController({
    template: () => this.calendarTemplate,
    isDisabled: () => this.disabled,
    position: () => this.popupPosition,
    initialFocus: '[data-day][tabindex="0"]',
    touched: () => this.onTouched(),
    beforeOpen: () => {
      // Open on the month of the selected date
      if (this.selectedDate) {
        this.generateMonth(this.selectedDate.getFullYear(), this.selectedDate.getMonth());
      }
    },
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
    this.emitView(type);
  }

  protected override popupElement(): HTMLElement | null {
    return this.popup.overlayElement;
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

  private emitView(type: ChronicaViewChange): void {
    const payload = { month: this.currentMonth.month, year: this.currentMonth.year };
    this.monthChanged.emit(payload);
    this.calendarEvent.emit({ type, payload, timestamp: Date.now() });
  }

  // ── selection ───────────────────────────────────────────────────────────────
  selectDate(day: number): void {
    if (this.isDateDisabled(day)) return;

    const daysInCurrentMonth = new Date(this.currentMonth.year, this.currentMonth.month + 1, 0).getDate();
    const validDay = Math.min(day, daysInCurrentMonth);
    const selectedDate = new Date(this.currentMonth.year, this.currentMonth.month, validDay);
    this.selectedDate = selectedDate;
    this.setParseError(false);

    this.onChange(selectedDate);
    this.onTouched();

    this.dateSelected.emit(new Date(selectedDate));
    this.calendarEvent.emit({
      type: 'dateSelect',
      payload: new Date(selectedDate),
      timestamp: Date.now(),
    });

    this.announceSelected(this.getDateLabel(validDay));
    this.closePopup();
  }

  isSelectedDate(day: number): boolean {
    const date = this.selectedDate;
    if (!date) return false;
    return (
      date.getDate() === day &&
      date.getMonth() === this.currentMonth.month &&
      date.getFullYear() === this.currentMonth.year
    );
  }

  goToToday(): void {
    const today = new Date();
    this.generateMonth(today.getFullYear(), today.getMonth());
    this.viewChanged('monthChange');
    // Selecting is a no-op when today is disabled (min/max/disabledDates)
    this.selectDate(today.getDate());
  }

  // ── forms ───────────────────────────────────────────────────────────────────
  writeValue(value: Date | null): void {
    this.selectedDate = ChronicaCalendarUtils.isValidDate(value) ? value : null;
    if (this.currentMonth) {
      this.updateSelectedDate();
    }
    this.cdr.markForCheck();
  }

  registerOnValidatorChange(fn: () => void): void {
    this.validatorChange = fn;
  }

  validate(control: AbstractControl): ValidationErrors | null {
    if (this.parseError) {
      return { invalidDate: true };
    }
    const value = control.value as Date | null;
    if (value === null || value === undefined || (value as unknown) === '') {
      return this.required ? { required: true } : null;
    }
    if (!ChronicaCalendarUtils.isValidDate(value)) {
      return { invalidDate: true };
    }
    if (ChronicaCalendarUtils.isOutOfRange(value, this.config.minDate, null)) {
      return { minDate: { min: this.config.minDate, actual: value } };
    }
    if (ChronicaCalendarUtils.isOutOfRange(value, null, this.config.maxDate)) {
      return { maxDate: { max: this.config.maxDate, actual: value } };
    }
    if (ChronicaCalendarUtils.isDateDisabled(value, this.config)) {
      return { disabledDate: true };
    }
    return null;
  }

  // ── typed input ─────────────────────────────────────────────────────────────
  /** Enter / blur in the text field: apply what was typed (editable mode) */
  onTextCommit(raw: string): void {
    const text = raw.trim();
    const current = this.selectedDate ? this.formatDate(this.selectedDate) : '';
    if (text === current && !this.parseError) {
      return; // nothing changed (also what a blur caused by clicking the calendar button looks like)
    }

    if (!text) {
      this.setParseError(false);
      this.clearSelection();
      return;
    }

    const parsed = ChronicaCalendarUtils.parseDate(text, this.getCurrentLocale());
    if (!parsed || ChronicaCalendarUtils.isDateDisabled(parsed, this.config)) {
      this.setParseError(true);
      this.onTouched();
      return;
    }

    this.setParseError(false);
    this.generateMonth(parsed.getFullYear(), parsed.getMonth());
    this.viewChanged('monthChange');
    this.selectDate(parsed.getDate());
  }

  private clearSelection(): void {
    this.selectedDate = null;
    this.updateSelectedDate();
    this.onChange(null);
    this.onTouched();
    this.cdr.markForCheck();
  }

  private setParseError(value: boolean): void {
    if (this.parseError !== value) {
      this.parseError = value;
      this.validatorChange();
      this.cdr.markForCheck();
    }
  }

  // ── formatting ──────────────────────────────────────────────────────────────
  formatDate(date: Date): string {
    return ChronicaCalendarUtils.formatDate(date, this.getCurrentLocale());
  }

  get formattedDate(): string {
    return this.selectedDate ? this.formatDate(this.selectedDate) : this.placeholder;
  }
}
