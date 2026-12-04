import { ChangeDetectorRef, Directive, Input, inject } from '@angular/core';
import { ControlValueAccessor } from '@angular/forms';
import { ChronicaBaseConfig, ChronicaLocale, CHRONICA_LOCALES } from '../models';
import { ChronicaStyleLoader } from './chronica-styles';
import { CHRONICA_DEFAULTS, ChronicaGlobalDefaults } from './chronica-defaults';

/**
 * Behaviour shared by every Chronica component: shared stylesheet registration,
 * locale resolution, theme classes and the ControlValueAccessor plumbing.
 */
@Directive()
export abstract class ChronicaFormControlBase<T> implements ControlValueAccessor {
  /** App-wide defaults from `provideChronica()`, if any */
  protected readonly globalDefaults: ChronicaGlobalDefaults | null = inject(CHRONICA_DEFAULTS, { optional: true });

  @Input() locale: ChronicaLocale | string = this.globalDefaults?.locale ?? 'en-US';
  @Input() disabled = false;

  /** Let people type or paste a value (in the locale's format) instead of only picking one */
  @Input() editable = false;
  /** The text last committed in editable mode could not be read as an allowed value */
  protected parseError = false;
  private validatorChange: () => void = () => {};

  registerOnValidatorChange(fn: () => void): void {
    this.validatorChange = fn;
  }

  protected setParseError(value: boolean): void {
    if (this.parseError !== value) {
      this.parseError = value;
      this.validatorChange();
      this.cdr.markForCheck();
    }
  }

  /** Every component exposes a config that extends the base config */
  abstract config: ChronicaBaseConfig;

  protected readonly cdr = inject(ChangeDetectorRef);
  private readonly styleLoader = inject(ChronicaStyleLoader);

  protected onChange: (value: T | null) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    this.styleLoader.ensure();
  }

  abstract writeValue(value: T | null): void;

  registerOnChange(fn: (value: T | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    this.cdr.markForCheck();
  }

  /** A component's built-in default config, with the app-wide defaults layered on top of it */
  protected layerOverDefaults<C extends ChronicaBaseConfig>(libraryDefault: C): C {
    const global = this.globalDefaults?.config;
    return global ? ({ ...libraryDefault, ...global } as C) : libraryDefault;
  }

  /** A config passed by the consumer: app-wide defaults only fill the keys it leaves out */
  protected layerUnderConfig<C extends ChronicaBaseConfig>(config: C): C {
    const global = this.globalDefaults?.config;
    return global && config ? ({ ...global, ...config } as C) : config;
  }

  getCurrentLocale(): ChronicaLocale {
    if (typeof this.locale === 'string') {
      return CHRONICA_LOCALES[this.locale] || CHRONICA_LOCALES['en-US'];
    }
    return this.locale;
  }

  /** Layout direction: `auto` follows the locale (`rtl` flag), or force `ltr` / `rtl` */
  @Input() direction: 'auto' | 'ltr' | 'rtl' = 'auto';

  get textDirection(): 'ltr' | 'rtl' {
    if (this.direction !== 'auto') return this.direction;
    return this.getCurrentLocale().rtl ? 'rtl' : 'ltr';
  }

  get themeClass(): string {
    return `chronica-${this.config.theme || 'light'}`;
  }

  get colorThemeClass(): string {
    return `chronica-${this.config.colorTheme || 'blue'}`;
  }
}
