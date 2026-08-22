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
  ChronicaLocale,
  ChronicaTimeConfig,
  ChronicaTimeValue,
  DEFAULT_TIME_CONFIG,
} from '../../models/index';
import { ChronicaTimeUtils } from '../../utils/time.utils';
import { ChronicaFormControlBase } from '../../shared/form-control.base';
import { ChronicaPopupController } from '../../shared/popup.controller';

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
  @Input() config: TimePickerConfig = {
    ...DEFAULT_TIME_CONFIG,
    format24Hour: true,
    showSeconds: false,
    minuteStep: 1,
    secondStep: 1,
  };
  @Input() placeholder = 'Select time';
  @Input() required = false;
  @Input() minTime: ChronicaTimeValue | null = null;
  @Input() maxTime: ChronicaTimeValue | null = null;

  readonly timeChange = output<ChronicaTimeValue | null>();

  private _timeValue: ChronicaTimeValue | null = null;

  selectedHour = 0;
  selectedMinute = 0;
  selectedSecond = 0;
  selectedPeriod: 'AM' | 'PM' = 'AM';

  hours: number[] = [];
  minutes: number[] = [];
  seconds: number[] = [];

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
    this.hours = this.isFormat24Hour ? ChronicaTimeUtils.range(0, 23) : ChronicaTimeUtils.range(1, 12);
    this.minutes = ChronicaTimeUtils.range(0, 59, this.config.minuteStep);
    if (this.config.showSeconds) {
      this.seconds = ChronicaTimeUtils.range(0, 59, this.config.secondStep);
    }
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
      this.updateSelectedTime(value);
    } else {
      this._timeValue = null;
      this.resetToCurrentTime();
    }
    this.cdr.markForCheck();
  }

  validate(control: AbstractControl): ValidationErrors | null {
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

  private updateSelectedTime(time: ChronicaTimeValue): void {
    const { hour, period } = ChronicaTimeUtils.toSelection(time.hours, this.isFormat24Hour);
    this.selectedHour = hour;
    if (!this.isFormat24Hour) this.selectedPeriod = period;
    this.selectedMinute = time.minutes;
    this.selectedSecond = time.seconds || 0;
  }

  private resetToCurrentTime(): void {
    const now = new Date();
    this.updateSelectedTime(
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
    const hours = ChronicaTimeUtils.fromSelection(
      this.selectedHour,
      this.selectedPeriod,
      this.isFormat24Hour
    );

    let result: ChronicaTimeValue = {
      hours,
      minutes: this.selectedMinute,
      seconds: this.config.showSeconds ? this.selectedSecond : undefined,
    };

    // Out-of-range picks are clamped to min/max so the UI and the model never diverge
    if (!this.isTimeValid(result)) {
      result = this.clampTime(result);
      this.updateSelectedTime(result);
    }
    if (!this.config.showSeconds) {
      result = { hours: result.hours, minutes: result.minutes };
    }

    this._timeValue = result;
    this.onChange(result);
    this.timeChange.emit(result);
    this.cdr.markForCheck();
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
