import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

/** What the visitor picked: a fixed mode, or "follow the operating system". */
export type ColorModePreference = 'light' | 'dark' | 'system';

/** The mode that is actually applied. */
export type ResolvedColorMode = 'light' | 'dark';

/** Colours of the browser UI (mobile address bar / task switcher) per mode. */
export const BROWSER_THEME_COLORS: Record<ResolvedColorMode, string> = {
  light: '#ffffff',
  dark: '#0b1120',
};

const STORAGE_KEY = 'ngx-chronica-mode';
const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * Light / dark / system colour mode for the whole site.
 *
 * - applies the `dark` class and `color-scheme` to `<html>` (the Tailwind `dark:` variant and the
 *   Chronica components both key off it),
 * - keeps `<meta name="theme-color">` in sync so mobile browsers tint their chrome,
 * - persists the choice and follows OS changes while the preference is `system`.
 *
 * `index.html` runs the same detection before Angular boots, so there is no flash on load.
 */
@Injectable({ providedIn: 'root' })
export class ColorModeService {
  private readonly document = inject(DOCUMENT);
  private readonly mediaQuery: MediaQueryList | null = this.document.defaultView?.matchMedia?.(DARK_QUERY) ?? null;

  private readonly _preference = signal<ColorModePreference>(this.loadPreference());
  private readonly systemPrefersDark = signal(this.mediaQuery?.matches ?? false);

  /** The visitor's choice (`system` until they pick something). */
  readonly preference = this._preference.asReadonly();

  /** The mode in effect, with `system` resolved against the OS setting. */
  readonly resolved = computed<ResolvedColorMode>(() => {
    const preference = this._preference();
    if (preference === 'system') {
      return this.systemPrefersDark() ? 'dark' : 'light';
    }
    return preference;
  });

  constructor() {
    this.mediaQuery?.addEventListener('change', (event) => this.systemPrefersDark.set(event.matches));

    effect(() => this.apply(this.resolved()));
    effect(() => this.persist(this._preference()));
  }

  setPreference(preference: ColorModePreference): void {
    this._preference.set(preference);
  }

  private apply(mode: ResolvedColorMode): void {
    const root = this.document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    root.style.colorScheme = mode;

    // One tag, always current: the static per-scheme tags in index.html only cover the first paint
    const metas = Array.from(this.document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));
    const meta = metas[0] ?? this.document.head.appendChild(Object.assign(this.document.createElement('meta'), { name: 'theme-color' }));
    metas.slice(1).forEach((extra) => extra.remove());
    meta.removeAttribute('media');
    meta.content = BROWSER_THEME_COLORS[mode];
  }

  private loadPreference(): ColorModePreference {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        return saved;
      }
    } catch {
      /* storage unavailable (private mode, blocked): fall back to the OS setting */
    }
    return 'system';
  }

  private persist(preference: ColorModePreference): void {
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      /* ignore: the choice just won't survive a reload */
    }
  }
}
