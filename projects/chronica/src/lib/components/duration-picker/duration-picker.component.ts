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
  ChronicaBaseConfig,
  ChronicaDurationUnits,
  ChronicaDurationValue,
  ChronicaUnitNames,
  DEFAULT_CHRONICA_CONFIG,
} from '../../models/index';
import { ChronicaTimeUtils } from '../../utils/time.utils';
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

import { ChronicaTriggerComponent } from '../../shared/trigger.component';
import { ChronicaOptionColumnComponent } from '../../shared/option-column.component';

type DurationUnit = 'days' | 'hours' | 'minutes' | 'seconds';

const SECONDS_PER_UNIT: Record<DurationUnit, number> = {
  days: 86400,
  hours: 3600,
  minutes: 60,
  seconds: 1,
};

/** Per-unit wiring between config flags, generated lists and selected values */
const UNITS: readonly {
  key: DurationUnit;
  show: 'showDays' | 'showHours' | 'showMinutes' | 'showSeconds';
  max: 'maxDays' | 'maxHours' | 'maxMinutes' | 'maxSeconds';
  step: 'stepDays' | 'stepHours' | 'stepMinutes' | 'stepSeconds';
  fallbackMax: number;
}[] = [
  { key: 'days', show: 'showDays', max: 'maxDays', step: 'stepDays', fallbackMax: 365 },
  { key: 'hours', show: 'showHours', max: 'maxHours', step: 'stepHours', fallbackMax: 23 },
  { key: 'minutes', show: 'showMinutes', max: 'maxMinutes', step: 'stepMinutes', fallbackMax: 59 },
  { key: 'seconds', show: 'showSeconds', max: 'maxSeconds', step: 'stepSeconds', fallbackMax: 59 },
];

interface DurationPreset {
  label: string;
  unit: 'minutes' | 'hours' | 'days';
  value: number;
}

const PRESET_DEFS: readonly Omit<DurationPreset, 'label'>[] = [
  { unit: 'minutes', value: 15 },
  { unit: 'minutes', value: 30 },
  { unit: 'hours', value: 1 },
  { unit: 'hours', value: 2 },
  { unit: 'hours', value: 8 },
  { unit: 'days', value: 1 },
];

const SINGULAR: Record<DurationUnit, keyof ChronicaDurationUnits> = {
  days: 'day',
  hours: 'hour',
  minutes: 'minute',
  seconds: 'second',
};

const DEFAULT_UNIT_NAMES: ChronicaDurationUnits = {
  day: { one: 'day', other: 'days' },
  hour: { one: 'hour', other: 'hours' },
  minute: { one: 'minute', other: 'minutes' },
  second: { one: 'second', other: 'seconds' },
  minuteShort: 'min',
};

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
  @Input() set config(value: DurationPickerConfig) {
    this._config = this.layerUnderConfig(value);
  }
  get config(): DurationPickerConfig {
    return this._config;
  }
  private _config: DurationPickerConfig = this.layerOverDefaults({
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
  });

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
    return ChronicaTimeUtils.range(0, safeMax, step);
  }

  private initializeDurationLists(): void {
    for (const unit of UNITS) {
      if (this.config[unit.show]) {
        this[unit.key] = this.buildList(this.config[unit.max], unit.fallbackMax, this.config[unit.step]);
      }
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
    if (this.parseError) {
      return { invalidDuration: true };
    }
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
    const selected: Record<DurationUnit, number> = {
      days: this.selectedDays,
      hours: this.selectedHours,
      minutes: this.selectedMinutes,
      seconds: this.selectedSeconds,
    };
    const newDurationValue: ChronicaDurationValue = {};
    for (const unit of UNITS) {
      if (this.config[unit.show]) {
        newDurationValue[unit.key] = selected[unit.key];
      }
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
    this.setParseError(false);
    this._durationValue = result;
    this.onChange(this._durationValue);
    this.durationChange.emit(this._durationValue);
    this.cdr.markForCheck();
  }

  /**
   * Enter / blur in the text field (editable mode). Accepts "1h 30m", "2 hours 15 minutes", "90m" (a bare
   * number counts as minutes), "1:30" and "1:30:15", with the unit names of the locale or the English ones.
   */
  onTextCommit(raw: string): void {
    const text = raw.trim();
    if (text === this.formattedDuration && !this.parseError) {
      return;
    }
    if (!text) {
      this.setParseError(false);
      this.clearTyped();
      return;
    }
    const parsed = this.parseDurationText(text);
    if (!parsed || !this.isDurationValid(parsed)) {
      this.setParseError(true);
      this.onTouched();
      return;
    }
    this.setParseError(false);
    this.updateSelectedDuration(parsed);
    this.updateDurationValue();
  }

  private clearTyped(): void {
    this._durationValue = null;
    this.onChange(null);
    this.durationChange.emit(null);
    this.onTouched();
    this.cdr.markForCheck();
  }

  private parseDurationText(text: string): ChronicaDurationValue | null {
    const t = text.toLowerCase();
    const found: Partial<Record<DurationUnit, number>> = {};

    const clock = t.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
    if (clock) {
      found.hours = +clock[1];
      found.minutes = +clock[2];
      if (clock[3] !== undefined) found.seconds = +clock[3];
    } else {
      const words = this.unitWords();
      const token = /(\d+)\s*([^\d\s,]*)[\s,]*/y;
      let at = 0;
      while (at < t.length) {
        token.lastIndex = at;
        const m = token.exec(t);
        if (!m) return null;
        const unit = m[2] === '' ? 'minutes' : words.get(m[2]);
        if (!unit || found[unit] !== undefined) return null;
        found[unit] = +m[1];
        at = token.lastIndex;
      }
    }

    const result: ChronicaDurationValue = {};
    for (const unit of UNITS) {
      const value = found[unit.key];
      if (value !== undefined && (!this.config[unit.show] || value > (this.config[unit.max] ?? unit.fallbackMax))) {
        return null; // a unit this picker does not offer, or more than its list can hold
      }
      if (this.config[unit.show]) result[unit.key] = value ?? 0;
    }
    return result;
  }

  /** Every spelling of a unit: the locale's names, then the English words and one-letter forms */
  private unitWords(): Map<string, DurationUnit> {
    const words = new Map<string, DurationUnit>();
    const add = (word: string | undefined, unit: DurationUnit) => {
      if (word) words.set(word.toLowerCase(), unit);
    };
    const english: Record<DurationUnit, string[]> = {
      days: ['d', 'day', 'days'],
      hours: ['h', 'hr', 'hrs', 'hour', 'hours'],
      minutes: ['m', 'min', 'mins', 'minute', 'minutes'],
      seconds: ['s', 'sec', 'secs', 'second', 'seconds'],
    };
    for (const unit of UNITS) {
      english[unit.key].forEach((w) => add(w, unit.key));
      const names = this.unitNames[SINGULAR[unit.key]] as ChronicaUnitNames;
      Object.values(names).forEach((w) => add(w as string, unit.key));
    }
    add(this.unitNames.minuteShort, 'minutes');
    return words;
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
    return UNITS.reduce((sum, { key }) => sum + (duration[key] || 0) * SECONDS_PER_UNIT[key], 0);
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

  /** Presets shown in the popup (localized), limited to the units this picker displays */
  get presets(): readonly DurationPreset[] {
    const units = this.unitNames;
    return PRESET_DEFS.filter((p) => this.config[UNITS.find((u) => u.key === p.unit)!.show]).map((p) => ({
      ...p,
      label:
        p.unit === 'minutes' && units.minuteShort
          ? `${p.value}${units.separator ?? ' '}${units.minuteShort}`
          : this.formatUnit(p.unit, p.value),
    }));
  }

  private get unitNames(): ChronicaDurationUnits {
    return this.getCurrentLocale().labels.durationUnits ?? DEFAULT_UNIT_NAMES;
  }

  /** e.g. "1 hour", "2 hours", "5 часов" - honours the locale's plural rules */
  private formatUnit(unit: DurationUnit, count: number): string {
    const units = this.unitNames;
    const names = units[SINGULAR[unit]] as ChronicaUnitNames;
    let category: Intl.LDMLPluralRule = 'other';
    try {
      const tag = typeof this.locale === 'string' ? this.locale : 'en';
      category = new Intl.PluralRules(tag).select(count);
    } catch {
      /* unknown locale tag: fall back to "other" */
    }
    const name = names[category as keyof ChronicaUnitNames] ?? names.other;
    return `${count}${units.separator ?? ' '}${name}`;
  }

  setQuickDuration(type: 'minutes' | 'hours' | 'days', value: number): void {
    this.setPresetDuration({ [type]: value });
  }

  //#region Getters
  get durationValue(): ChronicaDurationValue | null {
    return this._durationValue;
  }

  get formattedDuration(): string {
    if (!this._durationValue) return '';

    const parts: string[] = [];
    for (const { key, show } of UNITS) {
      const value = this._durationValue[key];
      // Days are skipped at zero; smaller units show their zero ("0 minutes")
      const visible = key === 'days' ? !!value && value > 0 : value !== undefined && value >= 0;
      if (this.config[show] && visible) {
        parts.push(this.formatUnit(key, value as number));
      }
    }

    return parts.length > 0 ? parts.join(' ') : this.formatUnit('minutes', 0);
  }

  get totalMinutes(): number {
    if (!this._durationValue) return 0;

    const { days = 0, hours = 0, minutes = 0, seconds = 0 } = this._durationValue;
    return days * 24 * 60 + hours * 60 + minutes + Math.round(seconds / 60);
  }

  get totalSeconds(): number {
    return this._durationValue ? this.calculateTotalSeconds(this._durationValue) : 0;
  }
}
