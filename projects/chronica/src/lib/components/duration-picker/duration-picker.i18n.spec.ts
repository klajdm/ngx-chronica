import { TestBed } from '@angular/core/testing';
import { OverlayContainer, OverlayModule } from '@angular/cdk/overlay';
import { ChronicaDurationPickerComponent } from './duration-picker.component';
import { CHRONICA_LOCALES, ChronicaLocale } from '../../models';

describe('ChronicaDurationPickerComponent localization', () => {
  function create(locale: string | ChronicaLocale, config: object = {}) {
    TestBed.configureTestingModule({ imports: [ChronicaDurationPickerComponent, OverlayModule] });
    const f = TestBed.createComponent(ChronicaDurationPickerComponent);
    f.componentInstance.locale = locale;
    f.componentInstance.config = {
      ...f.componentInstance.config,
      showDays: true,
      showHours: true,
      showMinutes: true,
      ...config,
    };
    f.detectChanges();
    return f.componentInstance;
  }

  afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

  describe('formattedDuration', () => {
    it('keeps the English singular / plural forms by default', () => {
      const c = create('en-US');
      c.writeValue({ days: 1, hours: 1, minutes: 5 });
      expect(c.formattedDuration).toBe('1 day 1 hour 5 minutes');
    });

    it('skips zero days but keeps zero smaller units', () => {
      const c = create('en-US');
      c.writeValue({ days: 0, hours: 0, minutes: 30 });
      expect(c.formattedDuration).toBe('0 hours 30 minutes');
    });

    it('translates the unit names', () => {
      const c = create('de-DE');
      c.writeValue({ days: 2, hours: 1, minutes: 1 });
      expect(c.formattedDuration).toBe('2 Tage 1 Stunde 1 Minute');
    });

    it('uses Russian plural categories (one / few / many)', () => {
      const c = create('ru-RU');
      const text = (days: number) => {
        c.writeValue({ days, hours: 0, minutes: 0 });
        return c.formattedDuration.split(' ').slice(0, 2).join(' ');
      };
      expect(text(1)).toBe('1 день');
      expect(text(2)).toBe('2 дня');
      expect(text(5)).toBe('5 дней');
      expect(text(21)).toBe('21 день');
      expect(text(22)).toBe('22 дня');
      expect(text(11)).toBe('11 дней');
    });

    it('does not put a space between number and unit for CJK locales', () => {
      const c = create('ja-JP');
      c.writeValue({ days: 3, hours: 2, minutes: 15 });
      expect(c.formattedDuration).toBe('3日 2時間 15分');
    });

    it('shows seconds only when configured', () => {
      const c = create('fr-FR', { showSeconds: true });
      c.writeValue({ days: 0, hours: 1, minutes: 0, seconds: 2 });
      expect(c.formattedDuration).toBe('1 heure 0 minute 2 secondes');
    });

    it('falls back to English for a custom locale without unit names', () => {
      const custom: ChronicaLocale = { ...CHRONICA_LOCALES['en-US'], labels: { ...CHRONICA_LOCALES['en-US'].labels } };
      delete custom.labels.durationUnits;
      const c = create(custom);
      c.writeValue({ days: 2, hours: 1, minutes: 1 });
      expect(c.formattedDuration).toBe('2 days 1 hour 1 minute');
    });

    it('accepts custom unit names on a custom locale', () => {
      const custom: ChronicaLocale = {
        ...CHRONICA_LOCALES['en-US'],
        labels: {
          ...CHRONICA_LOCALES['en-US'].labels,
          durationUnits: {
            day: { one: 'jour', other: 'jours' },
            hour: { one: 'heure', other: 'heures' },
            minute: { one: 'min', other: 'mins' },
            second: { one: 's', other: 's' },
          },
        },
      };
      const c = create(custom);
      c.writeValue({ days: 2, hours: 1, minutes: 30 });
      expect(c.formattedDuration).toBe('2 jours 1 heure 30 mins');
    });
  });

  describe('presets', () => {
    it('lists English presets by default', () => {
      const c = create('en-US');
      expect(c.presets.map((p) => p.label)).toEqual(['15 min', '30 min', '1 hour', '2 hours', '8 hours', '1 day']);
    });

    it('translates preset labels', () => {
      const c = create('es-ES');
      expect(c.presets.map((p) => p.label)).toEqual(['15 min', '30 min', '1 hora', '2 horas', '8 horas', '1 día']);
    });

    it('formats CJK presets without a space', () => {
      const c = create('zh-CN');
      expect(c.presets.map((p) => p.label)).toEqual(['15分钟', '30分钟', '1小时', '2小时', '8小时', '1天']);
    });

    it('only offers presets for visible units', () => {
      const c = create('en-US', { showDays: false, showHours: false });
      expect(c.presets.map((p) => p.label)).toEqual(['15 min', '30 min']);
    });

    it('applying a localized preset still sets the right value', () => {
      const c = create('de-DE');
      const hours = c.presets.find((p) => p.unit === 'hours' && p.value === 2)!;
      c.setQuickDuration(hours.unit, hours.value);
      expect(c.durationValue?.hours).toBe(2);
    });
  });

  describe('popup summary labels', () => {
    it('renders translated summary labels', () => {
      const f = TestBed.configureTestingModule({
        imports: [ChronicaDurationPickerComponent, OverlayModule],
      }).createComponent(ChronicaDurationPickerComponent);
      f.componentInstance.locale = 'de-DE';
      f.componentInstance.writeValue({ hours: 1, minutes: 30 });
      f.detectChanges();
      f.componentInstance.openPopup();
      f.detectChanges();

      const text = TestBed.inject(OverlayContainer).getContainerElement().textContent!;
      expect(text).toContain('Dauer:');
      expect(text).toContain('Gesamtminuten:');
      expect(text).toContain('1 Stunde 30 Minuten');
      f.componentInstance.closePopup();
    });
  });

  it('every built-in locale ships duration unit names and summary labels', () => {
    for (const [code, locale] of Object.entries(CHRONICA_LOCALES)) {
      const { durationUnits, duration, totalMinutes, totalSeconds } = locale.labels;
      expect(durationUnits).withContext(code).toBeDefined();
      for (const unit of ['day', 'hour', 'minute', 'second'] as const) {
        expect(durationUnits![unit].one).withContext(`${code} ${unit}`).toBeTruthy();
        expect(durationUnits![unit].other).withContext(`${code} ${unit}`).toBeTruthy();
      }
      expect(duration && totalMinutes && totalSeconds).withContext(code).toBeTruthy();
    }
  });
});
