import { TestBed } from '@angular/core/testing';
import { OverlayContainer, OverlayModule } from '@angular/cdk/overlay';
import { ChronicaDatepickerComponent } from './components/datepicker/datepicker.component';
import { ChronicaDateRangeComponent } from './components/date-range/date-range.component';
import { ChronicaDateTimePickerComponent } from './components/datetime-picker/datetime-picker.component';
import { ChronicaTimePickerComponent } from './components/time-picker/time-picker.component';
import { ChronicaDurationPickerComponent } from './components/duration-picker/duration-picker.component';
import { ChronicaInlineCalendarComponent } from './components/inline-calendar/inline-calendar.component';
import { CHRONICA_LOCALES } from './models';

describe('Right-to-left', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [OverlayModule] }));
  afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

  it('flags Arabic and Hebrew as right-to-left and no other built-in locale', () => {
    const rtl = Object.entries(CHRONICA_LOCALES).filter(([, l]) => l.rtl).map(([code]) => code);
    expect(rtl.sort()).toEqual(['ar-SA', 'he-IL']);
  });

  it('the new locales are complete', () => {
    for (const code of ['ar-SA', 'he-IL']) {
      const l = CHRONICA_LOCALES[code];
      expect(l.monthNames.length).withContext(code).toBe(12);
      expect(l.dayNames.length).toBe(7);
      expect(l.dayNamesShort.length).toBe(7);
      expect(l.labels.weekNumber).toBeTruthy();
      expect(l.labels.durationUnits?.day.other).toBeTruthy();
    }
  });

  it('follows the locale, and can be forced', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    expect(f.componentInstance.textDirection).toBe('ltr');
    f.componentInstance.locale = 'ar-SA';
    expect(f.componentInstance.textDirection).toBe('rtl');
    f.componentInstance.direction = 'ltr';
    expect(f.componentInstance.textDirection).toBe('ltr');
    f.componentInstance.locale = 'en-US';
    f.componentInstance.direction = 'rtl';
    expect(f.componentInstance.textDirection).toBe('rtl');
  });

  it('sets dir on the input and on the popup (which lives in the overlay)', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.componentInstance.locale = 'he-IL';
    f.detectChanges();
    expect(f.nativeElement.querySelector('.chronica-input-container').getAttribute('dir')).toBe('rtl');
    f.componentInstance.openPopup();
    f.detectChanges();
    const popup = TestBed.inject(OverlayContainer).getContainerElement().querySelector('[role="dialog"]')!;
    expect(popup.getAttribute('dir')).toBe('rtl');
    f.componentInstance.closePopup();
  });

  it('is ltr by default', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.detectChanges();
    expect(f.nativeElement.querySelector('.chronica-input-container').getAttribute('dir')).toBe('ltr');
  });

  it('every component carries dir', () => {
    for (const type of [
      ChronicaDateRangeComponent,
      ChronicaDateTimePickerComponent,
      ChronicaTimePickerComponent,
      ChronicaDurationPickerComponent,
      ChronicaInlineCalendarComponent,
    ] as const) {
      const f = TestBed.createComponent(type as never) as { componentInstance: { locale: string }; nativeElement: HTMLElement; detectChanges(): void };
      f.componentInstance.locale = 'ar-SA';
      f.detectChanges();
      expect(f.nativeElement.querySelector('[dir="rtl"]')).withContext(type.name).not.toBeNull();
    }
  });

  it('lays the weekday columns out right to left', () => {
    const f = TestBed.createComponent(ChronicaInlineCalendarComponent);
    f.componentInstance.locale = 'ar-SA';
    f.detectChanges();
    const cells = Array.from(f.nativeElement.querySelectorAll('.chronica-day-header')) as HTMLElement[];
    expect(cells[0].getBoundingClientRect().left).toBeGreaterThan(cells[6].getBoundingClientRect().left);
  });

  it('flips the previous/next chevrons', () => {
    const f = TestBed.createComponent(ChronicaInlineCalendarComponent);
    f.componentInstance.locale = 'ar-SA';
    f.detectChanges();
    const svg = f.nativeElement.querySelector('.chronica-nav-btn svg') as SVGElement;
    expect(getComputedStyle(svg).transform).not.toBe('none');
    const ltr = TestBed.createComponent(ChronicaInlineCalendarComponent);
    ltr.detectChanges();
    expect(getComputedStyle(ltr.nativeElement.querySelector('.chronica-nav-btn svg')).transform).toBe('none');
  });

  describe('keyboard', () => {
    const press = (cmp: ChronicaDatepickerComponent, key: string, day: number) => {
      cmp.onDayKeydown(new KeyboardEvent('keydown', { key }), day);
      return cmp.focusedDay;
    };

    it('ArrowRight moves to the next day in ltr and the previous day in rtl', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.componentInstance.initialMonth = 2;
      f.componentInstance.initialYear = 2025;
      f.detectChanges();
      expect(press(f.componentInstance, 'ArrowRight', 15)).toBe(16);
      expect(press(f.componentInstance, 'ArrowLeft', 15)).toBe(14);

      f.componentInstance.locale = 'ar-SA';
      expect(press(f.componentInstance, 'ArrowRight', 15)).toBe(14);
      expect(press(f.componentInstance, 'ArrowLeft', 15)).toBe(16);
      expect(press(f.componentInstance, 'ArrowDown', 15)).toBe(22); // vertical keys unchanged
    });
  });

  it('formats durations with Arabic plural categories', () => {
    const f = TestBed.createComponent(ChronicaDurationPickerComponent);
    f.componentInstance.locale = 'ar-SA';
    f.detectChanges();
    const text = (f.componentInstance as unknown as { formatUnit(u: string, n: number): string });
    expect(text.formatUnit('hours', 2)).toBe('2 ساعتان');
    expect(text.formatUnit('hours', 5)).toBe('5 ساعات');
  });
});
