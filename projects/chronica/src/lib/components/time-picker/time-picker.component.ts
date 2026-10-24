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
  ChronicaTimeConfig,
  ChronicaTimeValue,
  DEFAULT_TIME_CONFIG,
} from '../../models/index';
import { ChronicaTimeUtils } from '../../utils/time.utils';
import { ChronicaFormControlBase } from '../../shared/form-control.base';
import { ChronicaPopupController } from '../../shared/popup.controller';
import { ChronicaTimeSelection } from '../../shared/time-selection';

export interface TimePickerConfig extends Partial<ChronicaTimeConfig> {
  format24Hour?: boolean;
  showSeconds?: boolean;
  minuteStep?: number;
  secondStep?: number;
  minTime?: ChronicaTimeValue;
  maxTime?: ChronicaTimeValue;
}

import { ChronicaTriggerComponent } from '../../shared/trigger.component';
import { ChronicaOptionColumnComponent } from '../../shared/option-column.component';

@Component({
  selector: 'chronica-time-picker',
  standalone: true,
  imports: [FormsModule, ChronicaTriggerComponent, ChronicaOptionColumnComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ChronicaTimePickerComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => ChronicaTimePickerComponent),
      multi: true,
    },
  ],
  templateUrl: './time-picker.component.html',
  styleUrls: ['./time-picker.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChronicaTimePickerComponent
  extends ChronicaFormControlBase<ChronicaTimeValue>
  implements OnInit, OnChanges, Validator
{
  @Input() set config(value: TimePickerConfig) {
    this._config = this.layerUnderConfig(value);
  }
  get config(): TimePickerConfig {
    return this._config;
  }
  private _config: TimePickerConfig = this.layerOverDefaults({
    ...DEFAULT_TIME_CONFIG,
    format24Hour: true,
    showSeconds: false,
    minuteStep: 1,
    secondStep: 1,
  });
  @Input() placeholder = 'Select time';
  @Input() required = false;
  @Input() minTime: ChronicaTimeValue | null = null;
  @Input() maxTime: ChronicaTimeValue | null = null;

  readonly timeChange = output<ChronicaTimeValue | null>();

  private _timeValue: ChronicaTimeValue | null = null;

  private readonly selection = new ChronicaTimeSelection(() => ({
    is24h: this.isFormat24Hour,
    showSeconds: !!this.config.showSeconds,
    minuteStep: this.config.minuteStep,
    secondStep: this.config.secondStep,
  }));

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

  @ViewChild('timePickerTemplate', { static: true }) timePickerTemplate!: TemplateRef<unknown>;

  private readonly popup = new ChronicaPopupController({
    template: () => this.timePickerTemplate,
    isDisabled: () => this.disabled,
    scrollSelected: '.chronica-option.selected',
    initialFocus: '.chronica-option.selected, button',
    touched: () => this.onTouched(),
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

  ngOnInit(): void {
    this.initializeTimeLists();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['config']) {
      this.initializeTimeLists();
    }
    if (changes['minTime'] || changes['maxTime']) {
      this.cdr.markForCheck();
    }
  }

  private initializeTimeLists(): void {
    this.selection.buildLists();
  }

  writeValue(value: ChronicaTimeValue | null): void {
    if (
      value &&
      Number.isInteger(value.hours) &&
      Number.isInteger(value.minutes) &&
      value.hours >= 0 &&
      value.hours <= 23 &&
      value.minutes >= 0 &&
      value.minutes <= 59
    ) {
      this._timeValue = { ...value };
      this.selection.set(value);
    } else {
      this._timeValue = null;
      this.resetToCurrentTime();
    }
    this.cdr.markForCheck();
  }

  validate(control: AbstractControl): ValidationErrors | null {
    if (this.parseError) {
      return { invalidTime: true };
    }
    const value = control.value as ChronicaTimeValue | null;
    if (!value) {
      return this.required ? { required: true } : null;
    }
    const total = this.toSeconds(value);
    if (this.minTime && total < this.toSeconds(this.minTime)) {
      return { minTime: { min: this.minTime, actual: value } };
    }
    if (this.maxTime && total > this.toSeconds(this.maxTime)) {
      return { maxTime: { max: this.maxTime, actual: value } };
    }
    return null;
  }

  private resetToCurrentTime(): void {
    const now = new Date();
    this.selection.set(
      this.clampTime({ hours: now.getHours(), minutes: now.getMinutes(), seconds: now.getSeconds() })
    );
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
    let result = this.selection.current();

    // Out-of-range picks are clamped to min/max so the UI and the model never diverge
    if (!this.isTimeValid(result)) {
      result = this.clampTime(result);
      this.selection.set(result);
    }
    if (!this.config.showSeconds) {
      result = { hours: result.hours, minutes: result.minutes };
    }

    this.setParseError(false);
    this._timeValue = result;
    this.onChange(result);
    this.timeChange.emit(result);
    this.cdr.markForCheck();
  }

  /** Enter / blur in the text field (editable mode): "14:30", "2:30 PM", with seconds if you like */
  onTextCommit(raw: string): void {
    const text = raw.trim();
    if (text === this.formattedTime && !this.parseError) {
      return; // unchanged (also what a blur caused by clicking the clock button looks like)
    }
    if (!text) {
      this.setParseError(false);
      this._timeValue = null;
      this.onChange(null);
      this.timeChange.emit(null);
      this.onTouched();
      this.cdr.markForCheck();
      return;
    }

    // either notation is accepted whichever one the picker displays
    const parsed = ChronicaTimeUtils.parseTime(text, '24h') ?? ChronicaTimeUtils.parseTime(text, '12h');
    if (!parsed || !this.isTimeValid(parsed)) {
      this.setParseError(true);
      this.onTouched();
      return;
    }
    this.setParseError(false);
    this.selection.set({ hours: parsed.hours, minutes: parsed.minutes, seconds: parsed.seconds });
    this.updateTimeValue();
  }

  private toSeconds(time: ChronicaTimeValue): number {
    return time.hours * 3600 + time.minutes * 60 + (time.seconds ?? 0);
  }

  private clampTime(time: ChronicaTimeValue): ChronicaTimeValue {
    const value = this.toSeconds(time);
    if (this.minTime && value < this.toSeconds(this.minTime)) {
      return { ...this.minTime, seconds: this.minTime.seconds ?? 0 };
    }
    if (this.maxTime && value > this.toSeconds(this.maxTime)) {
      return { ...this.maxTime, seconds: this.maxTime.seconds ?? 0 };
    }
    return time;
  }

  private isTimeValid(time: ChronicaTimeValue): boolean {
    const value = this.toSeconds(time);
    if (this.minTime && value < this.toSeconds(this.minTime)) return false;
    if (this.maxTime && value > this.toSeconds(this.maxTime)) return false;
    return true;
  }

  clearTime(): void {
    this._timeValue = null;
    this.onChange(null);
    this.timeChange.emit(null);
    this.closePopup();
  }

  setCurrentTime(): void {
    const now = new Date();
    const clamped = this.clampTime({
      hours: now.getHours(),
      minutes: now.getMinutes(),
      seconds: this.config.showSeconds ? now.getSeconds() : undefined,
    });
    this.writeValue(clamped);
    this.onChange(clamped);
    this.timeChange.emit(clamped);
  }

  get timeValue(): ChronicaTimeValue | null {
    return this._timeValue;
  }

  get isFormat24Hour(): boolean {
    if (this.config.format24Hour !== undefined) return this.config.format24Hour;
    return this.config.timeFormat !== '12h';
  }

  get formattedTime(): string {
    if (!this._timeValue) return '';
    return ChronicaTimeUtils.formatTime(this._timeValue, this.isFormat24Hour ? '24h' : '12h');
  }
}
