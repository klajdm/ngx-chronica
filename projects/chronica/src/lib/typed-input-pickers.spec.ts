import { Type } from '@angular/core';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { OverlayContainer, OverlayModule } from '@angular/cdk/overlay';
import { ChronicaDateRangeComponent } from './components/date-range/date-range.component';
import { ChronicaDateTimePickerComponent } from './components/datetime-picker/datetime-picker.component';
import { ChronicaTimePickerComponent } from './components/time-picker/time-picker.component';
import { ChronicaDurationPickerComponent } from './components/duration-picker/duration-picker.component';

/** Typing into the editable trigger of any picker */
function harness<C extends { editable: boolean; registerOnChange(fn: (v: any) => void): void }>(
  type: Type<C>,
  setup?: (c: C) => void
) {
  const f = TestBed.createComponent(type) as ComponentFixture<C>;
  f.componentInstance.editable = true;
  setup?.(f.componentInstance);
  const changes: unknown[] = [];
  f.componentInstance.registerOnChange((v) => changes.push(v));
  f.detectChanges();
  const input = () => f.nativeElement.querySelector('input.chronica-input-field') as HTMLInputElement;
  const type_ = (text: string, key: 'Enter' | 'blur' = 'Enter') => {
    const el = input();
    el.value = text;
    el.dispatchEvent(new Event('input'));
    if (key === 'Enter') el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    else el.dispatchEvent(new Event('blur'));
    f.detectChanges();
  };
  return { f, cmp: f.componentInstance, changes, input, type: type_ };
}

describe('Typed input on the other pickers', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [OverlayModule] }));
  afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

  it('every picker stays a button unless editable', () => {
    const types: Type<unknown>[] = [
      ChronicaDateRangeComponent,
      ChronicaDateTimePickerComponent,
      ChronicaTimePickerComponent,
      ChronicaDurationPickerComponent,
    ];
    for (const type of types) {
      const f = TestBed.createComponent(type);
      f.detectChanges();
      expect(f.nativeElement.querySelector('input.chronica-input-field')).withContext(type.name).toBeNull();
    }
  });

  describe('time picker', () => {
    it('reads 24-hour and 12-hour text', () => {
      const { cmp, type, changes } = harness(ChronicaTimePickerComponent);
      type('14:30');
      expect(cmp.timeValue).toEqual(jasmine.objectContaining({ hours: 14, minutes: 30 }));
      type('2:45 pm');
      expect(cmp.timeValue).toEqual(jasmine.objectContaining({ hours: 14, minutes: 45 }));
      type('12:05 AM');
      expect(cmp.timeValue).toEqual(jasmine.objectContaining({ hours: 0, minutes: 5 }));
      expect(changes.length).toBe(3);
    });

    it('shows the formatted time back and applies on blur', () => {
      const { cmp, type, input } = harness(ChronicaTimePickerComponent);
      type('9:05', 'blur');
      expect(cmp.timeValue).toEqual(jasmine.objectContaining({ hours: 9, minutes: 5 }));
      expect(input().value).toBe('09:05');
    });

    it('flags nonsense and out-of-range text with invalidTime', () => {
      const { cmp, type, input } = harness(ChronicaTimePickerComponent, (c) => (c.minTime = { hours: 9, minutes: 0 }));
      type('25:00');
      expect(input().getAttribute('aria-invalid')).toBe('true');
      expect(cmp.validate(new FormControl(null))).toEqual({ invalidTime: true });
      expect(cmp.timeValue).toBeNull();

      type('08:00'); // before minTime
      expect(input().getAttribute('aria-invalid')).toBe('true');

      type('09:30');
      expect(input().hasAttribute('aria-invalid')).toBeFalse();
      expect(cmp.validate(new FormControl({ hours: 9, minutes: 30 }))).toBeNull();
    });

    it('clears when emptied', () => {
      const { cmp, type, changes } = harness(ChronicaTimePickerComponent);
      type('10:00');
      type('');
      expect(cmp.timeValue).toBeNull();
      expect(changes.at(-1)).toBeNull();
    });
  });

  describe('duration picker', () => {
    const duration = (c: ChronicaDurationPickerComponent) => c.durationValue;

    it('reads compact, spelled-out and clock notation', () => {
      const { cmp, type } = harness(ChronicaDurationPickerComponent);
      type('1h 30m');
      expect(duration(cmp)).toEqual(jasmine.objectContaining({ hours: 1, minutes: 30 }));
      type('2 hours 15 minutes');
      expect(duration(cmp)).toEqual(jasmine.objectContaining({ hours: 2, minutes: 15 }));
      type('1:45');
      expect(duration(cmp)).toEqual(jasmine.objectContaining({ hours: 1, minutes: 45 }));
      type('45'); // a bare number is minutes
      expect(duration(cmp)).toEqual(jasmine.objectContaining({ hours: 0, minutes: 45 }));
      type('1h30m');
      expect(duration(cmp)).toEqual(jasmine.objectContaining({ hours: 1, minutes: 30 }));
    });

    it('understands the unit names of the locale', () => {
      const { cmp, type } = harness(ChronicaDurationPickerComponent, (c) => (c.locale = 'de-DE'));
      type('2 Stunden 5 Minuten');
      expect(duration(cmp)).toEqual(jasmine.objectContaining({ hours: 2, minutes: 5 }));
    });

    it('rejects units the picker does not offer, repeated units and junk', () => {
      const { cmp, type, input } = harness(ChronicaDurationPickerComponent);
      for (const text of ['3 days', '1h 2h', 'soon', '1x', '99h']) {
        type(text);
        expect(input().getAttribute('aria-invalid')).withContext(text).toBe('true');
        expect(cmp.validate(new FormControl(null))).toEqual({ invalidDuration: true });
      }
      expect(duration(cmp)).toBeNull();
    });

    it('rejects a duration outside min/max', () => {
      const { cmp, type } = harness(ChronicaDurationPickerComponent, (c) => (c.maxDuration = { hours: 2 }));
      type('3h');
      expect(duration(cmp)).toBeNull();
      type('2h');
      expect(duration(cmp)).toEqual(jasmine.objectContaining({ hours: 2 }));
    });
  });

  describe('date range', () => {
    const ymd = (d: Date | null) => (d ? [d.getFullYear(), d.getMonth() + 1, d.getDate()] : null);

    it('reads "start - end" in the locale format', () => {
      const { cmp, type } = harness(ChronicaDateRangeComponent);
      type('03/12/2025 - 03/18/2025');
      expect(ymd(cmp.dateRange.startDate)).toEqual([2025, 3, 12]);
      expect(ymd(cmp.dateRange.endDate)).toEqual([2025, 3, 18]);
    });

    it('accepts "to" and en dashes, and puts a reversed range in order', () => {
      const { cmp, type } = harness(ChronicaDateRangeComponent);
      type('03/18/2025 to 03/12/2025');
      expect(ymd(cmp.dateRange.startDate)).toEqual([2025, 3, 12]);
      type('3/1/2025 – 3/5/2025');
      expect(ymd(cmp.dateRange.endDate)).toEqual([2025, 3, 5]);
    });

    it('follows the locale', () => {
      const { cmp, type } = harness(ChronicaDateRangeComponent, (c) => (c.locale = 'de-DE'));
      type('12.03.2025 - 18.03.2025');
      expect(ymd(cmp.dateRange.startDate)).toEqual([2025, 3, 12]);
    });

    it('flags a single date, junk and disabled days with invalidDate', () => {
      const { cmp, type, input } = harness(ChronicaDateRangeComponent, (c) => (c.config = { disabledDaysOfWeek: [6] }));
      for (const text of ['03/12/2025', 'a - b', '03/01/2025 - 03/05/2025' /* starts on a Saturday */]) {
        type(text);
        expect(input().getAttribute('aria-invalid')).withContext(text).toBe('true');
        expect(cmp.validate(new FormControl(null))).toEqual({ invalidDate: true });
      }
      expect(cmp.dateRange.startDate).toBeNull();
    });

    it('shows the formatted range back and clears when emptied', () => {
      const { cmp, type, input, changes } = harness(ChronicaDateRangeComponent);
      type('3/12/2025 - 3/18/2025');
      expect(input().value).toBe('03/12/2025 - 03/18/2025');
      type('');
      expect(cmp.dateRange.startDate).toBeNull();
      expect((changes.at(-1) as { startDate: Date | null }).startDate).toBeNull();
    });
  });

  describe('datetime picker', () => {
    const value = (c: ChronicaDateTimePickerComponent) => c.dateTimeValue;

    it('reads date and time together', () => {
      const { cmp, type } = harness(ChronicaDateTimePickerComponent);
      type('03/12/2025 14:30');
      expect(value(cmp).date).toEqual(new Date(2025, 2, 12));
      expect(value(cmp).time).toEqual(jasmine.objectContaining({ hours: 14, minutes: 30 }));
    });

    it('reads a 12-hour time and a T separator', () => {
      const { cmp, type } = harness(ChronicaDateTimePickerComponent);
      type('03/12/2025 2:30 PM');
      expect(value(cmp).time).toEqual(jasmine.objectContaining({ hours: 14, minutes: 30 }));
      type('03/13/2025T08:15');
      expect(value(cmp).date).toEqual(new Date(2025, 2, 13));
      expect(value(cmp).time).toEqual(jasmine.objectContaining({ hours: 8, minutes: 15 }));
    });

    it('keeps the time when only a date is typed', () => {
      const { cmp, type } = harness(ChronicaDateTimePickerComponent);
      type('03/12/2025 09:00');
      type('03/20/2025');
      expect(value(cmp).date).toEqual(new Date(2025, 2, 20));
      expect(value(cmp).time).toEqual(jasmine.objectContaining({ hours: 9, minutes: 0 }));
    });

    it('flags a bad date, a bad time and a disabled date with invalidDateTime', () => {
      const { cmp, type, input } = harness(ChronicaDateTimePickerComponent, (c) => (c.config = { calendarConfig: { disabledDaysOfWeek: [6] } }));
      for (const text of ['nope', '03/12/2025 25:00', '03/01/2025 10:00' /* Saturday */]) {
        type(text);
        expect(input().getAttribute('aria-invalid')).withContext(text).toBe('true');
        expect(cmp.validate(new FormControl(null))).toEqual({ invalidDateTime: true });
      }
      type('03/12/2025 10:00');
      expect(input().hasAttribute('aria-invalid')).toBeFalse();
    });

    it('clears when emptied', () => {
      const { cmp, type } = harness(ChronicaDateTimePickerComponent);
      type('03/12/2025 10:00');
      type('');
      expect(value(cmp).date).toBeNull();
      expect(value(cmp).time).toBeNull();
    });
  });
});
