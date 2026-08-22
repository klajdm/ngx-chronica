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
import { ChronicaBaseConfig, ChronicaDurationValue, DEFAULT_CHRONICA_CONFIG } from '../../models/index';
import { ChronicaCalendarUtils } from '../../utils/calendar.utils';
import { ChronicaFormControlBase } from '../../shared/form-control.base';
import { ChronicaPopupController } from '../../shared/popup.controller';

export interface DurationPickerConfig extends Partial<ChronicaBaseConfig> {
  showDays?: boolean;
  showHours?: boolean;
  showMinutes?: boolean;
  showSeconds?: boolean;
  maxDays?: number;
  maxHours?: number;
  maxMinutes?: number;
  maxSeconds?: number;
  stepDays?: number;
  stepHours?: number;
  stepMinutes?: number;
  stepSeconds?: number;
  allowZero?: boolean;
}


import { ChronicaStyleLoader } from '../../shared/chronica-styles';
import { ChronicaTriggerComponent } from '../../shared/trigger.component';
import { ChronicaOptionColumnComponent } from '../../shared/option-column.component';

@Component({
  selector: 'chronica-duration-picker',
  standalone: true,
  imports: [FormsModule, ChronicaTriggerComponent, ChronicaOptionColumnComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ChronicaDurationPickerComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => ChronicaDurationPickerComponent),
      multi: true,
    },
  ],
  templateUrl: './duration-picker.component.html',
  styleUrls: ['./duration-picker.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChronicaDurationPickerComponent
  extends ChronicaFormControlBase<ChronicaDurationValue>
  implements OnInit, OnChanges, Validator
{
  @Input() config: DurationPickerConfig = {
    ...DEFAULT_CHRONICA_CONFIG,
    showDays: false,
    showHours: true,
    showMinutes: true,
    showSeconds: false,
    maxDays: 365,
    maxHours: 23,
    maxMinutes: 59,
    maxSeconds: 59,
    stepDays: 1,
    stepHours: 1,
    stepMinutes: 1,
    stepSeconds: 1,
    allowZero: true,
  };

  @Input() placeholder = 'Select duration';
  @Input() required = false;
  @Input() minDuration: ChronicaDurationValue | null = null;
  @Input() maxDuration: ChronicaDurationValue | null = null;

  readonly durationChange = output<ChronicaDurationValue | null>();

  private _durationValue: ChronicaDurationValue | null = null;

  selectedDays = 0;
  selectedHours = 0;
  selectedMinutes = 0;
  selectedSeconds = 0;

  days: number[] = [];
  hours: number[] = [];
  minutes: number[] = [];
  seconds: number[] = [];

  @ViewChild('durationPickerTemplate', { static: true }) durationPickerTemplate!: TemplateRef<unknown>;

  private readonly popup = new ChronicaPopupController({
    template: () => this.durationPickerTemplate,
    isDisabled: () => this.disabled,
    panelClass: () => [this.colorThemeClass, this.themeClass],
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
    this.initializeDurationLists();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['config']) {
      this.initializeDurationLists();
    }
    if (changes['minDuration'] || changes['maxDuration']) {
      this.cdr.markForCheck();
    }
  }

  /** Build [0..max] stepping by `step`; always terminates and always includes 0 */
  private buildList(max: number | undefined, fallbackMax: number, step: number | undefined): number[] {
    const safeMax = Number.isFinite(Number(max)) && Number(max) >= 0 ? Math.floor(Number(max)) : fallbackMax;
    const safeStep = ChronicaCalendarUtils.safeStep(step);
    const list: number[] = [];
    for (let i = 0; i <= safeMax; i += safeStep) {
      list.push(i);
    }
    return list;
  }

  private initializeDurationLists(): void {
    if (this.config.showDays) {
      this.days = this.buildList(this.config.maxDays, 365, this.config.stepDays);
    }
    if (this.config.showHours) {
      this.hours = this.buildList(this.config.maxHours, 23, this.config.stepHours);
    }
    if (this.config.showMinutes) {
      this.minutes = this.buildList(this.config.maxMinutes, 59, this.config.stepMinutes);
    }
    if (this.config.showSeconds) {
      this.seconds = this.buildList(this.config.maxSeconds, 59, this.config.stepSeconds);
    }
  }

  writeValue(value: ChronicaDurationValue | null): void {
    if (value && typeof value === 'object') {
      this._durationValue = { ...value };
      this.updateSelectedDuration(value);
    } else {
      this._durationValue = null;
      this.resetDuration();
    }
    this.cdr.markForCheck();
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const value = control.value as ChronicaDurationValue | null;
    if (!value) {
      return this.required ? { required: true } : null;
    }
    const total = this.calculateTotalSeconds(value);
    if (this.minDuration && total < this.calculateTotalSeconds(this.minDuration)) {
      return { minDuration: { min: this.minDuration, actual: value } };
    }
    if (this.maxDuration && total > this.calculateTotalSeconds(this.maxDuration)) {
      return { maxDuration: { max: this.maxDuration, actual: value } };
    }
    return null;
  }

  private updateSelectedDuration(duration: ChronicaDurationValue): void {
    this.selectedDays = duration.days || 0;
    this.selectedHours = duration.hours || 0;
    this.selectedMinutes = duration.minutes || 0;
    this.selectedSeconds = duration.seconds || 0;
  }

  private resetDuration(): void {
    this.selectedDays = 0;
    this.selectedHours = 0;
    this.selectedMinutes = 0;
    this.selectedSeconds = 0;
  }

  onDaysChange(days: number): void {
    this.selectedDays = days;
    this.updateDurationValue();
  }

  onHoursChange(hours: number): void {
    this.selectedHours = hours;
    this.updateDurationValue();
  }

  onMinutesChange(minutes: number): void {
    this.selectedMinutes = minutes;
    this.updateDurationValue();
  }

  onSecondsChange(seconds: number): void {
    this.selectedSeconds = seconds;
    this.updateDurationValue();
  }

  private updateDurationValue(): void {
    const newDurationValue: ChronicaDurationValue = {};

    if (this.config.showDays) {
      newDurationValue.days = this.selectedDays;
    }

    if (this.config.showHours) {
      newDurationValue.hours = this.selectedHours;
    }

    if (this.config.showMinutes) {
      newDurationValue.minutes = this.selectedMinutes;
    }

    if (this.config.showSeconds) {
      newDurationValue.seconds = this.selectedSeconds;
    }

    // Zero is only a "no value" when it is not allowed
    if (!this.config.allowZero && this.calculateTotalSeconds(newDurationValue) === 0) {
      this._durationValue = null;
      this.onChange(null);
      this.durationChange.emit(null);
      this.cdr.markForCheck();
      return;
    }

    // Clamp to min/max so the UI and the model never diverge
    let result = newDurationValue;
    if (!this.isDurationValid(newDurationValue)) {
      result = this.clampDuration(newDurationValue);
      this.updateSelectedDuration(result);
    }
    this._durationValue = result;
    this.onChange(this._durationValue);
    this.durationChange.emit(this._durationValue);
    this.cdr.markForCheck();
  }

  private clampDuration(duration: ChronicaDurationValue): ChronicaDurationValue {
    const total = this.calculateTotalSeconds(duration);
    if (this.minDuration && total < this.calculateTotalSeconds(this.minDuration)) {
      return { ...this.minDuration };
    }
    if (this.maxDuration && total > this.calculateTotalSeconds(this.maxDuration)) {
      return { ...this.maxDuration };
    }
    return duration;
  }

  private isDurationValid(duration: ChronicaDurationValue): boolean {
    const totalSeconds = this.calculateTotalSeconds(duration);

    if (this.minDuration) {
      const minTotalSeconds = this.calculateTotalSeconds(this.minDuration);
      if (totalSeconds < minTotalSeconds) return false;
    }

    if (this.maxDuration) {
      const maxTotalSeconds = this.calculateTotalSeconds(this.maxDuration);
      if (totalSeconds > maxTotalSeconds) return false;
    }

    // Check if duration is zero when not allowed
    if (!this.config.allowZero && totalSeconds === 0) {
      return false;
    }

    return true;
  }

  private calculateTotalSeconds(duration: ChronicaDurationValue): number {
    const { days = 0, hours = 0, minutes = 0, seconds = 0 } = duration;
    return days * 24 * 60 * 60 + hours * 60 * 60 + minutes * 60 + seconds;
  }

  clearDuration(): void {
    this._durationValue = null;
    this.onChange(null);
    this.durationChange.emit(null);
    this.closePopup();
  }

  setPresetDuration(preset: ChronicaDurationValue): void {
    const value = this.clampDuration(preset);
    this.writeValue(value);
    this.onChange(value);
    this.durationChange.emit(value);
  }

  // Common preset durations
  setQuickDuration(type: 'minutes' | 'hours' | 'days', value: number): void {
    const preset: ChronicaDurationValue = {};

    switch (type) {
      case 'minutes':
        preset.minutes = value;
        break;
      case 'hours':
        preset.hours = value;
        break;
      case 'days':
        preset.days = value;
        break;
    }

    this.setPresetDuration(preset);
  }

  //#region Getters
  get durationValue(): ChronicaDurationValue | null {
    return this._durationValue;
  }

  get formattedDuration(): string {
    if (!this._durationValue) return '';

    const parts: string[] = [];
    const { days, hours, minutes, seconds } = this._durationValue;

    if (this.config.showDays && days && days > 0) {
      parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);
    }

    if (this.config.showHours && hours !== undefined && hours >= 0) {
      parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
    }

    if (this.config.showMinutes && minutes !== undefined && minutes >= 0) {
      parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`);
    }

    if (this.config.showSeconds && seconds !== undefined && seconds >= 0) {
      parts.push(`${seconds} ${seconds === 1 ? 'second' : 'seconds'}`);
    }

    return parts.length > 0 ? parts.join(' ') : '0 minutes';
  }

  get totalMinutes(): number {
    if (!this._durationValue) return 0;

    const { days = 0, hours = 0, minutes = 0, seconds = 0 } = this._durationValue;
    return days * 24 * 60 + hours * 60 + minutes + Math.round(seconds / 60);
  }

  get totalSeconds(): number {
    if (!this._durationValue) return 0;

    const { days = 0, hours = 0, minutes = 0, seconds = 0 } = this._durationValue;
    return days * 24 * 60 * 60 + hours * 60 * 60 + minutes * 60 + seconds;
  }
}
