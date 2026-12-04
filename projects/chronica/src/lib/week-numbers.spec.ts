import { TestBed } from '@angular/core/testing';
import { OverlayContainer, OverlayModule } from '@angular/cdk/overlay';
import { ChronicaDatepickerComponent } from './components/datepicker/datepicker.component';
import { ChronicaDateRangeComponent } from './components/date-range/date-range.component';
import { ChronicaDateTimePickerComponent } from './components/datetime-picker/datetime-picker.component';
import { ChronicaInlineCalendarComponent } from './components/inline-calendar/inline-calendar.component';
import { ChronicaCalendarUtils } from './utils/calendar.utils';
import { CHRONICA_LOCALES } from './models';

describe('ChronicaCalendarUtils.getISOWeek', () => {
  const week = (y: number, m: number, d: number) => ChronicaCalendarUtils.getISOWeek(new Date(y, m - 1, d));

  it('matches known ISO 8601 weeks', () => {
    expect(week(2025, 1, 1)).toBe(1);
    expect(week(2024, 12, 30)).toBe(1); // belongs to the next year's week 1
    expect(week(2021, 1, 3)).toBe(53); // belongs to the previous year's week 53
    expect(week(2020, 12, 31)).toBe(53);
    expect(week(2026, 1, 1)).toBe(1);
    expect(week(2025, 3, 12)).toBe(11);
    expect(week(2025, 12, 29)).toBe(1);
  });

  it('gives the same week for Monday through Sunday', () => {
    for (let day = 10; day <= 16; day++) {
      expect(week(2025, 3, day)).withContext(`March ${day}`).toBe(11);
    }
  });

  it('does not depend on the time of day', () => {
    expect(ChronicaCalendarUtils.getISOWeek(new Date(2025, 2, 12, 23, 59))).toBe(11);
  });
});

describe('Week numbers', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [OverlayModule] }));
  afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

  function popupOf(cmp: ChronicaDatepickerComponent | ChronicaDateRangeComponent | ChronicaDateTimePickerComponent, f: { detectChanges(): void }) {
    cmp.openPopup();
    f.detectChanges();
    return TestBed.inject(OverlayContainer).getContainerElement();
  }

  it('is off by default', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.detectChanges();
    const root = popupOf(f.componentInstance, f);
    expect(root.querySelector('.chronica-week-number')).toBeNull();
    expect(root.querySelector('.chronica-has-weeks')).toBeNull();
    f.componentInstance.closePopup();
  });

  it('datepicker shows the ISO week of every row (Sunday-first locale)', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.componentInstance.initialMonth = 2; // March 2025
    f.componentInstance.initialYear = 2025;
    f.componentInstance.config = { showWeekNumbers: true };
    f.detectChanges();
    const root = popupOf(f.componentInstance, f);

    const numbers = Array.from(root.querySelectorAll('[role="rowheader"].chronica-week-number')).map((e) =>
      e.textContent!.trim()
    );
    expect(numbers).toEqual(['9', '10', '11', '12', '13', '14']);
    expect(root.querySelector('.chronica-week-number-head')!.textContent!.trim()).toBe('Wk');
    f.componentInstance.closePopup();
  });

  it('adds a column to the grid', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.componentInstance.config = { showWeekNumbers: true };
    f.detectChanges();
    const root = popupOf(f.componentInstance, f);
    const grid = root.querySelector('[role="grid"]') as HTMLElement;
    expect(getComputedStyle(grid).gridTemplateColumns.split(' ').length).toBe(8);
    f.componentInstance.closePopup();
  });

  it('follows a Monday-first locale and announces the week in its language', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.componentInstance.locale = 'de-DE';
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.componentInstance.config = { showWeekNumbers: true };
    f.detectChanges();
    const root = popupOf(f.componentInstance, f);

    const first = root.querySelector('[role="rowheader"].chronica-week-number') as HTMLElement;
    expect(first.textContent!.trim()).toBe('9');
    expect(first.getAttribute('aria-label')).toBe('Kalenderwoche 9');
    expect(root.querySelector('.chronica-week-number-head')!.textContent!.trim()).toBe('KW');
    f.componentInstance.closePopup();
  });

  it('keeps the gridcell structure intact (rowheaders are not cells)', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.componentInstance.config = { showWeekNumbers: true };
    f.detectChanges();
    const root = popupOf(f.componentInstance, f);
    const rows = Array.from(root.querySelectorAll('[role="row"]')).slice(1);
    expect(new Set(rows.map((r) => r.querySelectorAll('[role="gridcell"]').length))).toEqual(new Set([7]));
    f.componentInstance.closePopup();
  });

  it('date range and datetime picker show them too', () => {
    const range = TestBed.createComponent(ChronicaDateRangeComponent);
    range.componentInstance.initialMonth = 2;
    range.componentInstance.initialYear = 2025;
    range.componentInstance.config = { showWeekNumbers: true };
    range.detectChanges();
    const rangeRoot = popupOf(range.componentInstance, range);
    expect(rangeRoot.querySelectorAll('[role="rowheader"]').length).toBe(range.componentInstance.weekRows.length);
    range.componentInstance.closePopup();

    const dt = TestBed.createComponent(ChronicaDateTimePickerComponent);
    dt.componentInstance.initialMonth = 2;
    dt.componentInstance.initialYear = 2025;
    dt.componentInstance.config = { calendarConfig: { showWeekNumbers: true } };
    dt.detectChanges();
    const dtRoot = popupOf(dt.componentInstance, dt);
    expect(dtRoot.querySelectorAll('[role="rowheader"]').length).toBe(dt.componentInstance.weekRows.length);
    expect(dt.componentInstance.weekRows.length).toBeGreaterThanOrEqual(5);
    dt.componentInstance.closePopup();
  });

  it('inline calendar shows them', () => {
    const f = TestBed.createComponent(ChronicaInlineCalendarComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.componentInstance.config = { showWeekNumbers: true };
    f.detectChanges();
    const numbers = Array.from(f.nativeElement.querySelectorAll('[role="rowheader"]')).map((e) =>
      (e as HTMLElement).textContent!.trim()
    );
    expect(numbers).toEqual(['9', '10', '11', '12', '13', '14']);
  });

  it('has a translated label in every built-in locale', () => {
    for (const [code, locale] of Object.entries(CHRONICA_LOCALES)) {
      expect(locale.labels.weekNumber).withContext(code).toBeTruthy();
      expect(locale.labels.week).withContext(code).toBeTruthy();
    }
  });
});
