import { ChangeDetectorRef, Directive, Input, inject } from '@angular/core';
import { ControlValueAccessor } from '@angular/forms';
import { ChronicaBaseConfig, ChronicaLocale, CHRONICA_LOCALES } from '../models';
import { ChronicaStyleLoader } from './chronica-styles';

/**
 * Behaviour shared by every Chronica component: shared stylesheet registration,
 * locale resolution, theme classes and the ControlValueAccessor plumbing.
 */
@Directive()
export abstract class ChronicaFormControlBase<T> implements ControlValueAccessor {
  @Input() locale: ChronicaLocale | string = 'en-US';
  @Input() disabled = false;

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

  getCurrentLocale(): ChronicaLocale {
    if (typeof this.locale === 'string') {
      return CHRONICA_LOCALES[this.locale] || CHRONICA_LOCALES['en-US'];
    }
    return this.locale;
  }

  get themeClass(): string {
    return `chronica-${this.config.theme || 'light'}`;
  }

  get colorThemeClass(): string {
    return `chronica-${this.config.colorTheme || 'blue'}`;
  }
}
