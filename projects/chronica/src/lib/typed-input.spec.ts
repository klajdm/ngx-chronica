import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { OverlayContainer, OverlayModule } from '@angular/cdk/overlay';
import { ChronicaDatepickerComponent } from './components/datepicker/datepicker.component';
import { ChronicaCalendarUtils } from './utils/calendar.utils';
import { CHRONICA_LOCALES } from './models';

describe('ChronicaCalendarUtils.parseDate', () => {
  const parse = (text: string, code = 'en-US') => ChronicaCalendarUtils.parseDate(text, CHRONICA_LOCALES[code]);
  const ymd = (d: Date | null) => (d ? [d.getFullYear(), d.getMonth() + 1, d.getDate()] : null);

  it('reads every built-in format back to the date it was formatted from', () => {
    const date = new Date(2025, 2, 9);
    for (const [code, locale] of Object.entries(CHRONICA_LOCALES)) {
      const text = ChronicaCalendarUtils.formatDate(date, locale);
      expect(ymd(ChronicaCalendarUtils.parseDate(text, locale)))
        .withContext(`${code} "${text}"`)
        .toEqual([2025, 3, 9]);
    }
  });

  it('follows the order of the locale format', () => {
    expect(ymd(parse('03/12/2025', 'en-US'))).toEqual([2025, 3, 12]); // MM/dd/yyyy
    expect(ymd(parse('03/12/2025', 'en-GB'))).toEqual([2025, 12, 3]); // dd/MM/yyyy
    expect(ymd(parse('2025/03/12', 'ja-JP'))).toEqual([2025, 3, 12]); // yyyy/MM/dd
  });

  it('accepts single digits, other separators and the compact form', () => {
    expect(ymd(parse('3/4/2025'))).toEqual([2025, 3, 4]);
    expect(ymd(parse('3-4-2025'))).toEqual([2025, 3, 4]);
    expect(ymd(parse('  03.04.2025 '))).toEqual([2025, 3, 4]);
    expect(ymd(parse('03042025'))).toEqual([2025, 3, 4]);
    expect(ymd(parse('04032025', 'de-DE'))).toEqual([2025, 3, 4]);
  });

  it('rejects dates that do not exist instead of rolling them over', () => {
    expect(parse('02/31/2025')).toBeNull();
    expect(parse('02/29/2025')).toBeNull(); // not a leap year
    expect(ymd(parse('02/29/2024'))).toEqual([2024, 2, 29]);
    expect(parse('13/01/2025')).toBeNull();
    expect(parse('00/10/2025')).toBeNull();
  });

  it('rejects text that is not a full date', () => {
    for (const text of ['', 'abc', '1/2', '1/2/25', '01/02/20255', '1/2/3/4', '01/02/2025x', 'March 3 2025', '1234567']) {
      expect(parse(text)).withContext(`"${text}"`).toBeNull();
    }
  });
});

describe('Datepicker: typed input', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [OverlayModule] }));
  afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

  function setup(editable = true) {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    const cmp = f.componentInstance;
    cmp.editable = editable;
    const changes: (Date | null)[] = [];
    cmp.registerOnChange((v) => changes.push(v));
    f.detectChanges();
    const input = () => f.nativeElement.querySelector('input.chronica-input-field') as HTMLInputElement | null;
    const type = (text: string, key: 'Enter' | 'blur' = 'Enter') => {
      const el = input()!;
      el.value = text;
      el.dispatchEvent(new Event('input'));
      if (key === 'Enter') el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      else el.dispatchEvent(new Event('blur'));
      f.detectChanges();
    };
    return { f, cmp, changes, input, type };
  }

  it('stays a button (no text field) unless editable', () => {
    const { input, f } = setup(false);
    expect(input()).toBeNull();
    expect(f.nativeElement.querySelector('[role="button"]')).not.toBeNull();
  });

  it('renders a labelled text field and a separate calendar button when editable', () => {
    const { input, f } = setup();
    expect(input()).not.toBeNull();
    expect(input()!.getAttribute('aria-label')).toBeTruthy();
    const button = f.nativeElement.querySelector('button.chronica-icon-button') as HTMLButtonElement;
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-label')).toBe('Open calendar');
  });

  it('selects the typed date on Enter and reports it to the form', () => {
    const { cmp, changes, type } = setup();
    const emitted: Date[] = [];
    cmp.dateSelected.subscribe((d) => emitted.push(d));

    type('03/12/2025');

    expect(cmp.selectedDate).toEqual(new Date(2025, 2, 12));
    expect(changes.at(-1)).toEqual(new Date(2025, 2, 12));
    expect(emitted).toEqual([new Date(2025, 2, 12)]);
  });

  it('also applies the text on blur', () => {
    const { cmp, type } = setup();
    type('03/12/2025', 'blur');
    expect(cmp.selectedDate).toEqual(new Date(2025, 2, 12));
  });

  it('shows the formatted value back in the field', () => {
    const { input, type } = setup();
    type('3/4/2025');
    expect(input()!.value).toBe('03/04/2025');
  });

  it('flags text that is not a date and reports an invalidDate error', () => {
    const { cmp, input, type, f } = setup();
    type('31/45/2025');

    expect(cmp.selectedDate).toBeNull();
    expect(input()!.getAttribute('aria-invalid')).toBe('true');
    expect(input()!.value).toBe('31/45/2025'); // what was typed stays so it can be fixed
    expect(cmp.validate(new FormControl(null))).toEqual({ invalidDate: true });
    expect(f.nativeElement.querySelector('.chronica-required-error')).not.toBeNull();
  });

  it('clears the error once a valid date is typed', () => {
    const { cmp, input, type } = setup();
    type('nope');
    type('03/12/2025');
    expect(input()!.hasAttribute('aria-invalid')).toBeFalse();
    expect(cmp.validate(new FormControl(new Date(2025, 2, 12)))).toBeNull();
  });

  it('rejects a date the config disables, like a click on that day would', () => {
    const { cmp, type } = setup();
    cmp.config = { disabledDaysOfWeek: [0, 6] };
    type('03/01/2025'); // a Saturday
    expect(cmp.selectedDate).toBeNull();
    expect(cmp.validate(new FormControl(null))).toEqual({ invalidDate: true });
  });

  it('rejects a date outside min/max', () => {
    const { cmp, type } = setup();
    cmp.config = { minDate: new Date(2025, 5, 1) };
    type('03/12/2025');
    expect(cmp.selectedDate).toBeNull();
  });

  it('clears the selection when the field is emptied', () => {
    const { cmp, changes, type } = setup();
    type('03/12/2025');
    type('');
    expect(cmp.selectedDate).toBeNull();
    expect(changes.at(-1)).toBeNull();
  });

  it('does nothing when the text did not change (blur after a pick)', () => {
    const { cmp, type } = setup();
    type('03/12/2025');
    const emitted: Date[] = [];
    cmp.dateSelected.subscribe((d) => emitted.push(d));
    type('03/12/2025', 'blur');
    expect(emitted).toEqual([]);
  });

  it('parses in the locale of the component', () => {
    const { cmp, type } = setup();
    cmp.locale = 'de-DE';
    type('12.03.2025');
    expect(cmp.selectedDate).toEqual(new Date(2025, 2, 12));
  });

  it('opens the calendar on ArrowDown and from the calendar button', () => {
    const { cmp, input, f } = setup();
    input()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    f.detectChanges();
    expect(cmp.isPopupOpen).toBeTrue();
    cmp.closePopup();
    f.detectChanges();

    (f.nativeElement.querySelector('button.chronica-icon-button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(cmp.isPopupOpen).toBeTrue();
    cmp.closePopup();
  });

  it('shows a date picked in the popup, replacing rejected text', () => {
    const { cmp, input, type, f } = setup();
    type('garbage');
    cmp.openPopup();
    f.detectChanges();
    const root = TestBed.inject(OverlayContainer).getContainerElement();
    (root.querySelector('[data-day="15"]') as HTMLElement).click();
    f.detectChanges();

    expect(input()!.hasAttribute('aria-invalid')).toBeFalse();
    expect(input()!.value).toBe(ChronicaCalendarUtils.formatDate(cmp.selectedDate!, cmp.getCurrentLocale()));
  });
});
