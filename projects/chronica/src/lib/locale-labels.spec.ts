import { TestBed } from '@angular/core/testing';
import { OverlayContainer, OverlayModule } from '@angular/cdk/overlay';
import { ChronicaDatepickerComponent } from './components/datepicker/datepicker.component';
import { ChronicaDateRangeComponent } from './components/date-range/date-range.component';
import { ChronicaDateTimePickerComponent } from './components/datetime-picker/datetime-picker.component';
import { ChronicaInlineCalendarComponent } from './components/inline-calendar/inline-calendar.component';
import { ChronicaTimePickerComponent } from './components/time-picker/time-picker.component';
import { CHRONICA_LOCALES, ChronicaLocale, ChronicaLocaleLabels } from './models';

const OPTIONAL_LABELS: (keyof ChronicaLocaleLabels)[] = [
  'selectEndDate', 'selectStartDate', 'noDate', 'noTime', 'period', 'previousMonth', 'nextMonth',
  'selectMonth', 'selectYear', 'chooseDate', 'chooseDateRange', 'chooseDateTime', 'dateAndTime',
  'selected', 'disabled', 'startDate', 'endDate', 'duration', 'totalMinutes', 'totalSeconds',
  'durationUnits',
];

describe('Locale labels', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [OverlayModule] }));
  afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

  const overlay = () => TestBed.inject(OverlayContainer).getContainerElement();

  it('every built-in locale defines every label', () => {
    for (const [code, locale] of Object.entries(CHRONICA_LOCALES)) {
      for (const key of OPTIONAL_LABELS) {
        expect(locale.labels[key]).withContext(`${code}.${key}`).toBeTruthy();
      }
    }
  });

  it('non-English locales are actually translated, not copied from English', () => {
    const en = CHRONICA_LOCALES['en-US'].labels;
    const keys: (keyof ChronicaLocaleLabels)[] = [
      'selectEndDate', 'noDate', 'previousMonth', 'selectMonth', 'chooseDate', 'selected', 'startDate',
    ];
    for (const [code, locale] of Object.entries(CHRONICA_LOCALES)) {
      if (code.startsWith('en-')) continue;
      for (const key of keys) {
        expect(locale.labels[key]).withContext(`${code}.${key}`).not.toBe(en[key]);
      }
    }
  });

  describe('text', () => {
    it('date-range prompts for the missing end date in the locale', () => {
      const f = TestBed.createComponent(ChronicaDateRangeComponent);
      f.componentInstance.locale = 'es-ES';
      f.componentInstance.writeValue({ startDate: new Date(2025, 2, 10), endDate: null });
      f.detectChanges();
      expect(f.componentInstance.formattedDateRange).toContain('Seleccionar fecha de fin');

      f.componentInstance.writeValue({ startDate: null, endDate: new Date(2025, 2, 10) });
      expect(f.componentInstance.formattedDateRange).toContain('Seleccionar fecha de inicio');
    });

    it('datetime shows the localized "no date" / "no time" placeholders', () => {
      const f = TestBed.createComponent(ChronicaDateTimePickerComponent);
      f.componentInstance.locale = 'de-DE';
      f.componentInstance.writeValue({ date: new Date(2025, 2, 10), time: null });
      f.detectChanges();
      expect(f.componentInstance.formattedDateTime).toContain('Keine Uhrzeit');

      f.componentInstance.writeValue({ date: null, time: { hours: 9, minutes: 5 } });
      expect(f.componentInstance.formattedDateTime).toContain('Kein Datum');
    });
  });

  describe('accessible names', () => {
    it('datepicker popup, navigation and dropdowns use the locale', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.componentInstance.locale = 'fr-FR';
      f.detectChanges();
      f.componentInstance.openPopup();
      f.detectChanges();

      const root = overlay();
      expect(root.querySelector('[role="dialog"]')!.getAttribute('aria-label')).toBe('Choisir une date');
      expect(root.querySelector('.chronica-month-select')!.getAttribute('aria-label')).toBe('Sélectionner le mois');
      expect(root.querySelector('.chronica-year-select')!.getAttribute('aria-label')).toBe("Sélectionner l'année");
      const nav = Array.from(root.querySelectorAll('.chronica-nav-button')).map((b) => b.getAttribute('aria-label'));
      expect(nav).toEqual(['Mois précédent', 'Mois suivant']);
      f.componentInstance.closePopup();
    });

    it('date-range popup name and day annotations use the locale', () => {
      const f = TestBed.createComponent(ChronicaDateRangeComponent);
      f.componentInstance.locale = 'de-DE';
      f.componentInstance.initialMonth = 2;
      f.componentInstance.initialYear = 2025;
      f.componentInstance.writeValue({ startDate: new Date(2025, 2, 10), endDate: new Date(2025, 2, 12) });
      f.detectChanges();
      f.componentInstance.openPopup();
      f.detectChanges();

      expect(overlay().querySelector('[role="dialog"]')!.getAttribute('aria-label')).toBe('Datumsbereich wählen');
      expect(f.componentInstance.getDayLabel(10)).toContain('(Startdatum)');
      expect(f.componentInstance.getDayLabel(12)).toContain('(Enddatum)');
      f.componentInstance.closePopup();
    });

    it('disabled days are annotated in the locale', () => {
      const f = TestBed.createComponent(ChronicaDateRangeComponent);
      f.componentInstance.locale = 'es-ES';
      f.componentInstance.initialMonth = 2;
      f.componentInstance.initialYear = 2025;
      f.componentInstance.minDate = new Date(2025, 2, 15);
      f.detectChanges();
      expect(f.componentInstance.getDayLabel(3)).toContain('(deshabilitado)');
    });

    it('datetime popup, tab strip and AM/PM header use the locale', () => {
      const f = TestBed.createComponent(ChronicaDateTimePickerComponent);
      f.componentInstance.locale = 'it-IT';
      f.componentInstance.config = { layout: 'tabs', timeConfig: { timeFormat: '12h' } };
      f.detectChanges();
      f.componentInstance.openPopup();
      f.detectChanges();

      const root = overlay();
      expect(root.querySelector('[role="dialog"]')!.getAttribute('aria-label')).toBe('Scegli data e ora');
      expect(root.querySelector('[role="tablist"]')!.getAttribute('aria-label')).toBe('Data e ora');
      f.componentInstance.switchTab('time');
      f.detectChanges();
      expect(root.textContent).toContain('Periodo');
      f.componentInstance.closePopup();
    });

    it('time picker AM/PM header uses the locale', () => {
      const f = TestBed.createComponent(ChronicaTimePickerComponent);
      f.componentInstance.locale = 'ru-RU';
      f.componentInstance.config = { ...f.componentInstance.config, format24Hour: false };
      f.detectChanges();
      f.componentInstance.openPopup();
      f.detectChanges();
      expect(overlay().textContent).toContain('Период');
      f.componentInstance.closePopup();
    });

    it('inline calendar navigation and view pickers use the locale', () => {
      const f = TestBed.createComponent(ChronicaInlineCalendarComponent);
      f.componentInstance.locale = 'pt-BR';
      f.detectChanges();
      const labels = Array.from(f.nativeElement.querySelectorAll('button[aria-label]')).map((b) =>
        (b as HTMLElement).getAttribute('aria-label')
      );
      expect(labels).toContain('Mês anterior');
      expect(labels).toContain('Próximo mês');
    });
  });

  describe('live announcements', () => {
    it('are spoken in the locale after choosing a date', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.componentInstance.locale = 'es-ES';
      f.componentInstance.initialMonth = 2;
      f.componentInstance.initialYear = 2025;
      f.detectChanges();
      f.componentInstance.selectDate(10);
      expect(f.componentInstance.liveAnnouncement.endsWith(' seleccionado')).toBeTrue();
    });

    it('fall back to English for custom locales without the label', () => {
      const custom: ChronicaLocale = {
        ...CHRONICA_LOCALES['en-US'],
        labels: { ...CHRONICA_LOCALES['en-US'].labels },
      };
      delete custom.labels.selected;
      delete custom.labels.chooseDate;
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.componentInstance.locale = custom;
      f.componentInstance.initialMonth = 2;
      f.componentInstance.initialYear = 2025;
      f.detectChanges();
      f.componentInstance.selectDate(10);
      expect(f.componentInstance.liveAnnouncement.endsWith(' selected')).toBeTrue();

      f.componentInstance.openPopup();
      f.detectChanges();
      expect(overlay().querySelector('[role="dialog"]')!.getAttribute('aria-label')).toBe('Choose date');
      f.componentInstance.closePopup();
    });
  });
});
