import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { OverlayContainer, OverlayModule } from '@angular/cdk/overlay';
import { ChronicaDatepickerComponent } from './components/datepicker/datepicker.component';
import { ChronicaDateRangeComponent } from './components/date-range/date-range.component';
import { ChronicaTimePickerComponent } from './components/time-picker/time-picker.component';
import { ChronicaCalendarUtils } from './utils/calendar.utils';
import { provideChronica } from './shared/chronica-defaults';

describe('Date filtering', () => {
  const saturday = new Date(2025, 2, 1);
  const monday = new Date(2025, 2, 3);

  describe('ChronicaCalendarUtils.isDateDisabled', () => {
    it('disables whole weekdays', () => {
      const config = { disabledDaysOfWeek: [0, 6] };
      expect(ChronicaCalendarUtils.isDateDisabled(saturday, config)).toBeTrue();
      expect(ChronicaCalendarUtils.isDateDisabled(new Date(2025, 2, 2), config)).toBeTrue(); // Sunday
      expect(ChronicaCalendarUtils.isDateDisabled(monday, config)).toBeFalse();
    });

    it('asks the dateFilter predicate, with the date at midnight', () => {
      const seen: Date[] = [];
      const config = {
        dateFilter: (d: Date) => {
          seen.push(d);
          return d.getDate() !== 15;
        },
      };
      expect(ChronicaCalendarUtils.isDateDisabled(new Date(2025, 2, 15, 18, 30), config)).toBeTrue();
      expect(ChronicaCalendarUtils.isDateDisabled(new Date(2025, 2, 16, 9, 0), config)).toBeFalse();
      expect(seen.every((d) => d.getHours() === 0 && d.getMinutes() === 0)).toBeTrue();
    });

    it('does not let the predicate mutate the checked date', () => {
      const input = new Date(2025, 2, 15, 12);
      ChronicaCalendarUtils.isDateDisabled(input, { dateFilter: (d) => (d.setDate(1), true) });
      expect(input.getDate()).toBe(15);
    });

    it('still honours min/max and disabledDates together with the new options', () => {
      const config = {
        minDate: new Date(2025, 2, 10),
        disabledDates: [new Date(2025, 2, 12)],
        disabledDaysOfWeek: [0],
      };
      expect(ChronicaCalendarUtils.isDateDisabled(new Date(2025, 2, 9), config)).toBeTrue();
      expect(ChronicaCalendarUtils.isDateDisabled(new Date(2025, 2, 12), config)).toBeTrue();
      expect(ChronicaCalendarUtils.isDateDisabled(new Date(2025, 2, 16), config)).toBeTrue(); // Sunday
      expect(ChronicaCalendarUtils.isDateDisabled(new Date(2025, 2, 11), config)).toBeFalse();
    });
  });

  describe('components', () => {
    beforeEach(() => TestBed.configureTestingModule({ imports: [OverlayModule] }));
    afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

    it('datepicker validates a filtered date as disabledDate', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.componentInstance.config = { disabledDaysOfWeek: [6] };
      f.detectChanges();
      expect(f.componentInstance.validate(new FormControl(saturday))).toEqual({ disabledDate: true });
      expect(f.componentInstance.validate(new FormControl(monday))).toBeNull();
    });

    it('datepicker marks filtered days as disabled in the popup grid', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.componentInstance.initialMonth = 2;
      f.componentInstance.initialYear = 2025;
      f.componentInstance.config = { disabledDaysOfWeek: [0, 6] };
      f.detectChanges();
      f.componentInstance.openPopup();
      f.detectChanges();

      const root = TestBed.inject(OverlayContainer).getContainerElement();
      const cell = (day: number) => root.querySelector(`[data-day="${day}"]`) as HTMLElement;
      expect(cell(1).getAttribute('aria-disabled')).toBe('true'); // Saturday
      expect(cell(3).getAttribute('aria-disabled')).not.toBe('true'); // Monday
      f.componentInstance.closePopup();
    });

    it('date range validates endpoints against the filter', () => {
      const f = TestBed.createComponent(ChronicaDateRangeComponent);
      f.componentInstance.config = { dateFilter: (d) => d.getDay() !== 6 };
      f.detectChanges();
      expect(
        f.componentInstance.validate(new FormControl({ startDate: saturday, endDate: new Date(2025, 2, 5) }))
      ).toEqual({ disabledDate: true });
      expect(
        f.componentInstance.validate(new FormControl({ startDate: monday, endDate: new Date(2025, 2, 5) }))
      ).toBeNull();
    });
  });
});

describe('provideChronica (app-wide defaults)', () => {
  it('changes nothing without a provider', () => {
    TestBed.configureTestingModule({ imports: [OverlayModule] });
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    expect(f.componentInstance.locale).toBe('en-US');
    expect(f.componentInstance.colorThemeClass).toBe('chronica-blue');
  });

  describe('with a provider', () => {
    beforeEach(() =>
      TestBed.configureTestingModule({
        imports: [OverlayModule],
        providers: [
          provideChronica({ locale: 'de-DE', config: { colorTheme: 'green', theme: 'dark', showTodayButton: false } }),
        ],
      })
    );

    it('supplies the locale and the config of a component that has none of its own', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      expect(f.componentInstance.locale).toBe('de-DE');
      expect(f.componentInstance.colorThemeClass).toBe('chronica-green');
      expect(f.componentInstance.themeClass).toBe('chronica-dark');
      expect((f.componentInstance.config as { showTodayButton?: boolean }).showTodayButton).toBeFalse();
    });

    it('a component config only overrides the keys it sets', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.componentInstance.config = { colorTheme: 'red' };
      expect(f.componentInstance.colorThemeClass).toBe('chronica-red');
      expect(f.componentInstance.themeClass).toBe('chronica-dark'); // still the global default
    });

    it('an explicit locale input still wins', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.componentInstance.locale = 'fr-FR';
      expect(f.componentInstance.locale).toBe('fr-FR');
    });

    it('applies to every component, not just the datepicker', () => {
      const f = TestBed.createComponent(ChronicaTimePickerComponent);
      expect(f.componentInstance.locale).toBe('de-DE');
      expect(f.componentInstance.colorThemeClass).toBe('chronica-green');
      // the component's own defaults are kept for everything the provider does not mention
      expect(f.componentInstance.config.format24Hour).toBeTrue();
    });
  });
});
