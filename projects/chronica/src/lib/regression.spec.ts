import { TestBed } from '@angular/core/testing';
import { OverlayContainer, OverlayModule } from '@angular/cdk/overlay';
import { ChronicaDatepickerComponent } from './components/datepicker/datepicker.component';
import { ChronicaDateRangeComponent } from './components/date-range/date-range.component';
import { ChronicaInlineCalendarComponent } from './components/inline-calendar/inline-calendar.component';
import { ChronicaTimePickerComponent } from './components/time-picker/time-picker.component';
import { ChronicaDurationPickerComponent } from './components/duration-picker/duration-picker.component';
import { ChronicaDateTimePickerComponent } from './components/datetime-picker/datetime-picker.component';
import { ChronicaCalendarUtils } from './utils/calendar.utils';
import { CHRONICA_LOCALES } from './models';

const d = (y: number, m: number, day: number, h = 0, min = 0) => new Date(y, m, day, h, min);

describe('Regression: calendar utils', () => {
  it('getFirstDayOfWeek prefers config, then locale, then Sunday', () => {
    expect(ChronicaCalendarUtils.getFirstDayOfWeek({ firstDayOfWeek: 3 })).toBe(3);
    expect(ChronicaCalendarUtils.getFirstDayOfWeek({ locale: CHRONICA_LOCALES['de-DE'] })).toBe(1);
    expect(ChronicaCalendarUtils.getFirstDayOfWeek({})).toBe(0);
    expect(ChronicaCalendarUtils.getFirstDayOfWeek({ firstDayOfWeek: 8 })).toBe(1);
  });

  it('generateCalendarMonth honours the locale week start', () => {
    const m = ChronicaCalendarUtils.generateCalendarMonth(2025, 2, {
      locale: CHRONICA_LOCALES['de-DE'],
    });
    expect(m.weeks[0][0].date.getDay()).toBe(1);
  });

  it('isOutOfRange ignores the time of day', () => {
    const min = d(2025, 5, 10, 15, 30);
    expect(ChronicaCalendarUtils.isOutOfRange(d(2025, 5, 10), min, null)).toBeFalse();
    expect(ChronicaCalendarUtils.isOutOfRange(d(2025, 5, 9), min, null)).toBeTrue();
    expect(ChronicaCalendarUtils.isOutOfRange(d(2025, 5, 11), null, d(2025, 5, 10, 1))).toBeTrue();
  });

  it('month navigation limits keep the min/max month reachable', () => {
    const min = d(2025, 2, 15);
    // viewing April: March (contains Mar 15-31) must stay reachable
    expect(ChronicaCalendarUtils.isPreviousMonthBeforeMin(2025, 3, min)).toBeFalse();
    // viewing March: February is entirely before min
    expect(ChronicaCalendarUtils.isPreviousMonthBeforeMin(2025, 2, min)).toBeTrue();
    const max = d(2025, 2, 15);
    expect(ChronicaCalendarUtils.isNextMonthAfterMax(2025, 1, max)).toBeFalse();
    expect(ChronicaCalendarUtils.isNextMonthAfterMax(2025, 2, max)).toBeTrue();
  });

  it('daysBetweenInclusive is DST safe', () => {
    // Europe DST ends 2025-10-26; local midnight dates still count whole days
    expect(ChronicaCalendarUtils.daysBetweenInclusive(d(2025, 9, 20), d(2025, 10, 2))).toBe(14);
    expect(ChronicaCalendarUtils.daysBetweenInclusive(d(2025, 0, 1), d(2025, 0, 1))).toBe(1);
  });

  it('safeStep never returns a value that could loop forever', () => {
    expect(ChronicaCalendarUtils.safeStep(-5)).toBe(1);
    expect(ChronicaCalendarUtils.safeStep(0)).toBe(1);
    expect(ChronicaCalendarUtils.safeStep(NaN)).toBe(1);
    expect(ChronicaCalendarUtils.safeStep(2.9)).toBe(2);
    expect(ChronicaCalendarUtils.safeStep(15)).toBe(15);
  });

  it('addMonths clamps to the end of shorter months', () => {
    const r = ChronicaCalendarUtils.addMonths(d(2025, 0, 31), 1);
    expect(r.getMonth()).toBe(1);
    expect(r.getDate()).toBe(28);
  });

  it('getDateLabel uses the locale names', () => {
    const label = ChronicaCalendarUtils.getDateLabel(d(2025, 2, 3), CHRONICA_LOCALES['de-DE']);
    expect(label).toContain(CHRONICA_LOCALES['de-DE'].monthNames[2]);
    expect(label).toContain(CHRONICA_LOCALES['de-DE'].dayNames[1]);
  });
});

describe('Regression: datepicker', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [ChronicaDatepickerComponent, OverlayModule] }));

  it('does not open when disabled', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.detectChanges();
    f.componentInstance.setDisabledState(true);
    f.componentInstance.openPopup();
    expect(f.componentInstance.isPopupOpen).toBeFalse();
  });

  it('disposes the overlay when destroyed while open', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.detectChanges();
    f.componentInstance.openPopup();
    const container = TestBed.inject(OverlayContainer).getContainerElement();
    expect(container.querySelector('.chronica-datepicker-popup')).toBeTruthy();
    f.destroy();
    expect(container.querySelector('.chronica-datepicker-popup')).toBeNull();
    expect(container.querySelector('.cdk-overlay-backdrop')).toBeNull();
  });

  it('minDate with a time component does not disable that day', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    const now = new Date();
    f.componentInstance.config = { minDate: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59) };
    f.componentInstance.initialMonth = now.getMonth();
    f.componentInstance.initialYear = now.getFullYear();
    f.detectChanges();
    expect(f.componentInstance.isDateDisabled(now.getDate())).toBeFalse();
  });

  it('can navigate back to the month that contains minDate', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.componentInstance.config = { minDate: d(2025, 2, 15) };
    f.componentInstance.initialMonth = 3;
    f.componentInstance.initialYear = 2025;
    f.detectChanges();
    expect(f.componentInstance.isPreviousMonthDisabled()).toBeFalse();
    f.componentInstance.previousMonth();
    expect(f.componentInstance.currentMonth.month).toBe(2);
    expect(f.componentInstance.isPreviousMonthDisabled()).toBeTrue();
  });

  it('keeps day-name header and grid aligned for a Monday-first locale', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.componentInstance.locale = 'de-DE';
    f.componentInstance.initialMonth = 2; // March 2025 starts on a Saturday
    f.componentInstance.initialYear = 2025;
    f.detectChanges();
    expect(f.componentInstance.dayNames[0]).toBe(CHRONICA_LOCALES['de-DE'].dayNamesShort[1]);
    expect(f.componentInstance.getFirstDayOffset().length).toBe(5);
  });

  it('ignores invalid values passed to writeValue', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.detectChanges();
    f.componentInstance.writeValue(new Date('nope'));
    expect(f.componentInstance.selectedDate).toBeNull();
    expect(f.componentInstance.formattedDate).toBe(f.componentInstance.placeholder);
  });

  it('closes on Escape', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.detectChanges();
    f.componentInstance.openPopup();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(f.componentInstance.isPopupOpen).toBeFalse();
  });

  it('marks the control touched when the popup closes', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.detectChanges();
    const touched = jasmine.createSpy('touched');
    f.componentInstance.registerOnTouched(touched);
    f.componentInstance.openPopup();
    f.componentInstance.closePopup();
    expect(touched).toHaveBeenCalledTimes(1);
  });

  it('exposes a single roving tab stop', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.detectChanges();
    const stops = f.componentInstance.getDaysInMonth().filter((day) => f.componentInstance.getDayTabIndex(day) === 0);
    expect(stops.length).toBe(1);
  });
});

describe('Regression: date range', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [ChronicaDateRangeComponent, OverlayModule] }));

  it('does not open when disabled and cleans up on destroy', () => {
    const f = TestBed.createComponent(ChronicaDateRangeComponent);
    f.detectChanges();
    f.componentInstance.setDisabledState(true);
    f.componentInstance.openPopup();
    expect(f.componentInstance.isPopupOpen).toBeFalse();
    f.componentInstance.setDisabledState(false);
    f.componentInstance.openPopup();
    f.destroy();
    const container = TestBed.inject(OverlayContainer).getContainerElement();
    expect(container.querySelector('.cdk-overlay-backdrop')).toBeNull();
  });

  it('emits copies so consumers cannot mutate internal state', () => {
    const f = TestBed.createComponent(ChronicaDateRangeComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.detectChanges();
    const emitted: any[] = [];
    f.componentInstance.registerOnChange((v) => emitted.push(v));
    f.componentInstance.selectDate(3);
    f.componentInstance.selectDate(7);
    expect(emitted.length).toBe(2);
    expect(emitted[1]).not.toBe(f.componentInstance.dateRange);
    emitted[1].startDate = null;
    expect(f.componentInstance.dateRange.startDate).not.toBeNull();
  });

  it('a new first click starts a fresh range', () => {
    const f = TestBed.createComponent(ChronicaDateRangeComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.detectChanges();
    f.componentInstance.writeValue({ startDate: d(2025, 2, 1), endDate: d(2025, 2, 10) });
    f.componentInstance.openPopup();
    f.componentInstance.openPopup();
    f.componentInstance.writeValue({ startDate: d(2025, 2, 1), endDate: d(2025, 2, 10) });
    (f.componentInstance as any)._selectingStartDate = true;
    f.componentInstance.selectDate(3);
    expect(f.componentInstance.dateRange.endDate).toBeNull();
  });

  it('presets are normalised to midnight and counted correctly across DST', () => {
    const f = TestBed.createComponent(ChronicaDateRangeComponent);
    f.detectChanges();
    f.componentInstance.selectThisWeek();
    const r = f.componentInstance.dateRange;
    expect(r.startDate!.getHours()).toBe(0);
    expect(f.componentInstance.getDaysDifference()).toBe(7);
    f.componentInstance.writeValue({ startDate: d(2025, 9, 20), endDate: d(2025, 10, 2) });
    expect(f.componentInstance.getDaysDifference()).toBe(14);
  });

  it('honours config.minDate / disabledDates and ignores time of day', () => {
    const f = TestBed.createComponent(ChronicaDateRangeComponent);
    f.componentInstance.config = { minDate: d(2025, 2, 10, 18, 0), disabledDates: [d(2025, 2, 12)] };
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.detectChanges();
    expect(f.componentInstance.isDayDisabled(9)).toBeTrue();
    expect(f.componentInstance.isDayDisabled(10)).toBeFalse();
    expect(f.componentInstance.isDayDisabled(12)).toBeTrue();
  });

  it('normalises a reversed range in writeValue', () => {
    const f = TestBed.createComponent(ChronicaDateRangeComponent);
    f.detectChanges();
    f.componentInstance.writeValue({ startDate: d(2025, 2, 10), endDate: d(2025, 2, 1) });
    expect(f.componentInstance.dateRange.startDate!.getDate()).toBe(1);
  });
});

describe('Regression: inline calendar', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [ChronicaInlineCalendarComponent] }));

  it('starts on the month of the selected date', () => {
    const f = TestBed.createComponent(ChronicaInlineCalendarComponent);
    f.componentInstance.selectedDate = d(2020, 4, 5);
    f.detectChanges();
    expect(f.componentInstance.currentMonth.year).toBe(2020);
    expect(f.componentInstance.currentMonth.month).toBe(4);
  });

  it('can navigate back to the min month and has one tab stop', () => {
    const f = TestBed.createComponent(ChronicaInlineCalendarComponent);
    f.componentInstance.config = { minDate: d(2025, 2, 15) };
    f.componentInstance.initialMonth = 3;
    f.componentInstance.initialYear = 2025;
    f.detectChanges();
    expect(f.componentInstance.isPreviousMonthDisabled()).toBeFalse();
    const stops = f.componentInstance.currentMonth.dates.filter((x) => f.componentInstance.getCellTabIndex(x) === 0);
    expect(stops.length).toBe(1);
  });

  it('does not select a disabled today and emits month changes from the month/year grids', () => {
    const f = TestBed.createComponent(ChronicaInlineCalendarComponent);
    const now = new Date();
    f.componentInstance.config = { disabledDates: [now] };
    f.detectChanges();
    f.componentInstance.goToToday();
    expect(f.componentInstance.selectedDate).toBeNull();
    const spy = jasmine.createSpy('m');
    f.componentInstance.monthChanged.subscribe(spy);
    f.componentInstance.selectMonth(1);
    f.componentInstance.selectYear(2030);
    expect(spy).toHaveBeenCalledTimes(2);
  });
});

describe('Regression: time picker', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [ChronicaTimePickerComponent, OverlayModule] }));

  it('survives non-positive steps', () => {
    const f = TestBed.createComponent(ChronicaTimePickerComponent);
    f.componentInstance.config = { minuteStep: -5, secondStep: 0, showSeconds: true };
    f.detectChanges();
    expect(f.componentInstance.minutes.length).toBe(60);
    expect(f.componentInstance.seconds.length).toBe(60);
  });

  it('clamps picks to minTime/maxTime instead of silently ignoring them', () => {
    const f = TestBed.createComponent(ChronicaTimePickerComponent);
    f.componentInstance.minTime = { hours: 9, minutes: 0 };
    f.componentInstance.maxTime = { hours: 17, minutes: 0 };
    f.detectChanges();
    const emitted: any[] = [];
    f.componentInstance.registerOnChange((v) => emitted.push(v));
    f.componentInstance.onHourChange(5);
    expect(emitted.at(-1)).toEqual({ hours: 9, minutes: 0 });
    expect(f.componentInstance.selectedHour).toBe(9);
    f.componentInstance.onHourChange(22);
    expect(emitted.at(-1).hours).toBe(17);
  });

  it('respects seconds when validating', () => {
    const f = TestBed.createComponent(ChronicaTimePickerComponent);
    f.componentInstance.config = { showSeconds: true };
    f.componentInstance.maxTime = { hours: 10, minutes: 0, seconds: 0 };
    f.detectChanges();
    const emitted: any[] = [];
    f.componentInstance.registerOnChange((v) => emitted.push(v));
    f.componentInstance.selectedHour = 10;
    f.componentInstance.selectedMinute = 0;
    f.componentInstance.onSecondChange(30);
    expect(emitted.at(-1).seconds).toBe(0);
  });

  it('rejects malformed values and cleans up on destroy', () => {
    const f = TestBed.createComponent(ChronicaTimePickerComponent);
    f.detectChanges();
    f.componentInstance.writeValue({ hours: 99, minutes: 0 });
    expect(f.componentInstance.timeValue).toBeNull();
    f.componentInstance.openPopup();
    f.destroy();
    expect(TestBed.inject(OverlayContainer).getContainerElement().querySelector('.cdk-overlay-backdrop')).toBeNull();
  });
});

describe('Regression: duration picker', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [ChronicaDurationPickerComponent, OverlayModule] }));

  it('allowZero:false still lists 0 so 0h 30m is selectable', () => {
    const f = TestBed.createComponent(ChronicaDurationPickerComponent);
    f.componentInstance.config = { showHours: true, showMinutes: true, allowZero: false };
    f.detectChanges();
    expect(f.componentInstance.hours[0]).toBe(0);
    const emitted: any[] = [];
    f.componentInstance.registerOnChange((v) => emitted.push(v));
    f.componentInstance.onMinutesChange(30);
    expect(emitted.at(-1)).toEqual({ hours: 0, minutes: 30 });
    f.componentInstance.onMinutesChange(0);
    expect(emitted.at(-1)).toBeNull();
  });

  it('survives negative steps and a max of 0', () => {
    const f = TestBed.createComponent(ChronicaDurationPickerComponent);
    f.componentInstance.config = { showHours: true, showMinutes: true, stepMinutes: -3, maxHours: 0 };
    f.detectChanges();
    expect(f.componentInstance.minutes.length).toBe(60);
    expect(f.componentInstance.hours).toEqual([0]);
  });

  it('clamps to min/max duration', () => {
    const f = TestBed.createComponent(ChronicaDurationPickerComponent);
    f.componentInstance.minDuration = { hours: 1, minutes: 0 };
    f.detectChanges();
    const emitted: any[] = [];
    f.componentInstance.registerOnChange((v) => emitted.push(v));
    f.componentInstance.onMinutesChange(10);
    expect(emitted.at(-1)).toEqual({ hours: 1, minutes: 0 });
    expect(f.componentInstance.selectedHours).toBe(1);
  });

  it('cleans up the overlay on destroy', () => {
    const f = TestBed.createComponent(ChronicaDurationPickerComponent);
    f.detectChanges();
    f.componentInstance.openPopup();
    f.destroy();
    expect(TestBed.inject(OverlayContainer).getContainerElement().querySelector('.cdk-overlay-backdrop')).toBeNull();
  });
});

describe('Regression: datetime picker', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [ChronicaDateTimePickerComponent, OverlayModule] }));

  it('picking a date commits the displayed time so the value is complete', () => {
    const f = TestBed.createComponent(ChronicaDateTimePickerComponent);
    f.detectChanges();
    const emitted: any[] = [];
    f.componentInstance.registerOnChange((v) => emitted.push(v));
    f.componentInstance.selectDate(1);
    expect(emitted.at(-1)).not.toBeNull();
    expect(emitted.at(-1).time).toBeTruthy();
    expect(emitted.at(-1).date.getDate()).toBe(1);
  });

  it('emits snapshots, not the internal object', () => {
    const f = TestBed.createComponent(ChronicaDateTimePickerComponent);
    f.detectChanges();
    const emitted: any[] = [];
    f.componentInstance.registerOnChange((v) => emitted.push(v));
    f.componentInstance.selectDate(1);
    expect(emitted.at(-1)).not.toBe(f.componentInstance.dateTimeValue);
  });

  it('aligns headers with the grid and gates navigation on min/max', () => {
    const f = TestBed.createComponent(ChronicaDateTimePickerComponent);
    f.componentInstance.locale = 'de-DE';
    f.componentInstance.config = { calendarConfig: { minDate: d(2025, 2, 15) } };
    f.detectChanges();
    expect(f.componentInstance.dayNames[0]).toBe(CHRONICA_LOCALES['de-DE'].dayNamesShort[1]);
    f.componentInstance.changeYear(2025);
    f.componentInstance.changeMonth(2);
    expect(f.componentInstance.isPreviousMonthDisabled()).toBeTrue();
    f.componentInstance.previousMonth();
    expect(f.componentInstance.currentMonth.month).toBe(2);
    expect(f.componentInstance.isDateDisabled(15)).toBeFalse();
    expect(f.componentInstance.isDateDisabled(14)).toBeTrue();
  });

  it('reopens on the month of the selected date and cleans up on destroy', () => {
    const f = TestBed.createComponent(ChronicaDateTimePickerComponent);
    f.detectChanges();
    f.componentInstance.writeValue({ date: d(2020, 4, 5), time: { hours: 1, minutes: 2 } });
    f.componentInstance.changeYear(2030);
    f.componentInstance.openPopup();
    expect(f.componentInstance.currentMonth.year).toBe(2020);
    expect(f.componentInstance.currentMonth.month).toBe(4);
    f.destroy();
    expect(TestBed.inject(OverlayContainer).getContainerElement().querySelector('.cdk-overlay-backdrop')).toBeNull();
  });

  it('survives non-positive steps', () => {
    const f = TestBed.createComponent(ChronicaDateTimePickerComponent);
    f.componentInstance.config = { timeConfig: { minuteStep: -1 } };
    f.detectChanges();
    expect(f.componentInstance.minutes.length).toBe(60);
  });
});

describe('Regression: form validation', () => {
  it('datepicker reports required / min / max / invalid', () => {
    TestBed.configureTestingModule({ imports: [ChronicaDatepickerComponent, OverlayModule] });
    const c = TestBed.createComponent(ChronicaDatepickerComponent).componentInstance;
    c.required = true;
    c.config = { minDate: d(2025, 0, 10), maxDate: d(2025, 0, 20), disabledDates: [d(2025, 0, 15)] };
    const v = (value: unknown) => c.validate({ value } as any);
    expect(v(null)).toEqual({ required: true });
    expect(v(new Date('x'))).toEqual({ invalidDate: true });
    expect(v(d(2025, 0, 9))?.['minDate']).toBeTruthy();
    expect(v(d(2025, 0, 21))?.['maxDate']).toBeTruthy();
    expect(v(d(2025, 0, 15))).toEqual({ disabledDate: true });
    expect(v(d(2025, 0, 12))).toBeNull();
    c.required = false;
    expect(v(null)).toBeNull();
  });

  it('date-range, time and duration validate required and bounds', () => {
    TestBed.configureTestingModule({
      imports: [ChronicaDateRangeComponent, ChronicaTimePickerComponent, ChronicaDurationPickerComponent, OverlayModule],
    });
    const r = TestBed.createComponent(ChronicaDateRangeComponent).componentInstance;
    r.required = true;
    r.minDate = d(2025, 0, 10);
    expect(r.validate({ value: null } as any)).toEqual({ required: true });
    expect(r.validate({ value: { startDate: d(2025, 0, 12), endDate: null } } as any)).toEqual({ incompleteRange: true });
    expect(r.validate({ value: { startDate: d(2025, 0, 14), endDate: d(2025, 0, 12) } } as any)).toEqual({ invalidRange: true });
    expect(r.validate({ value: { startDate: d(2025, 0, 1), endDate: d(2025, 0, 12) } } as any)?.['minDate']).toBeTruthy();
    expect(r.validate({ value: { startDate: d(2025, 0, 11), endDate: d(2025, 0, 12) } } as any)).toBeNull();

    const t = TestBed.createComponent(ChronicaTimePickerComponent).componentInstance;
    t.minTime = { hours: 9, minutes: 0 };
    t.maxTime = { hours: 17, minutes: 0 };
    expect(t.validate({ value: { hours: 8, minutes: 0 } } as any)?.['minTime']).toBeTruthy();
    expect(t.validate({ value: { hours: 18, minutes: 0 } } as any)?.['maxTime']).toBeTruthy();
    expect(t.validate({ value: { hours: 10, minutes: 0 } } as any)).toBeNull();

    const du = TestBed.createComponent(ChronicaDurationPickerComponent).componentInstance;
    du.required = true;
    du.minDuration = { hours: 1 };
    du.maxDuration = { hours: 2 };
    expect(du.validate({ value: null } as any)).toEqual({ required: true });
    expect(du.validate({ value: { minutes: 10 } } as any)?.['minDuration']).toBeTruthy();
    expect(du.validate({ value: { hours: 3 } } as any)?.['maxDuration']).toBeTruthy();
    expect(du.validate({ value: { hours: 1, minutes: 30 } } as any)).toBeNull();
  });
});
