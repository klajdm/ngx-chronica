import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { ChronicaBaseConfig, ChronicaLocale } from '../models';

/** App-wide defaults for every Chronica component. */
export interface ChronicaGlobalDefaults {
  /** Locale code or object used when a component has no `locale` of its own */
  locale?: ChronicaLocale | string;
  /**
   * Config keys shared by all components (`theme`, `colorTheme`, `showTodayButton`, `firstDayOfWeek`, ...).
   * A component's own `config` always wins; these only fill what it leaves out.
   */
  config?: Partial<ChronicaBaseConfig> & Record<string, unknown>;
}

export const CHRONICA_DEFAULTS = new InjectionToken<ChronicaGlobalDefaults>('CHRONICA_DEFAULTS');

/**
 * Sets locale, theme and other defaults once for the whole application:
 *
 * ```ts
 * bootstrapApplication(App, {
 *   providers: [provideChronica({ locale: 'de-DE', config: { colorTheme: 'green', theme: 'dark' } })],
 * });
 * ```
 */
export function provideChronica(defaults: ChronicaGlobalDefaults): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: CHRONICA_DEFAULTS, useValue: defaults }]);
}
