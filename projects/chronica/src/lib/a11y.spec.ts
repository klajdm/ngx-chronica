import { TestBed } from '@angular/core/testing';
import { OverlayContainer, OverlayModule } from '@angular/cdk/overlay';
import { ChronicaDatepickerComponent } from './components/datepicker/datepicker.component';
import { ChronicaDateRangeComponent } from './components/date-range/date-range.component';
import { ChronicaDateTimePickerComponent } from './components/datetime-picker/datetime-picker.component';
import { ChronicaInlineCalendarComponent } from './components/inline-calendar/inline-calendar.component';

describe('Accessibility: calendar grid semantics', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [OverlayModule] });
  });

  afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

  describe('weekRows', () => {
    it('lays the month out in complete rows of 7 with null padding', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.componentInstance.initialMonth = 2; // March 2025 starts on a Saturday
      f.componentInstance.initialYear = 2025;
      f.detectChanges();

      const rows = f.componentInstance.weekRows;
      expect(rows.every((r) => r.length === 7)).toBeTrue();
      expect(rows[0].slice(0, 6).every((c) => c === null)).toBeTrue();
      expect(rows[0][6]).toBe(1);
      expect(rows.flat().filter((c) => c !== null).length).toBe(31);
      expect(rows.length).toBe(6);
    });

    it('respects a Monday-first locale', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.componentInstance.locale = 'de-DE';
      f.componentInstance.initialMonth = 2;
      f.componentInstance.initialYear = 2025;
      f.detectChanges();

      // Saturday is the 6th column when the week starts on Monday
      expect(f.componentInstance.weekRows[0].indexOf(1)).toBe(5);
    });

    it('is cached until the month changes', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.detectChanges();
      const first = f.componentInstance.weekRows;
      expect(f.componentInstance.weekRows).toBe(first);

      f.componentInstance.nextMonth();
      expect(f.componentInstance.weekRows).not.toBe(first);
    });

    it('exposes the month and year as the grid label', () => {
      const f = TestBed.createComponent(ChronicaDatepickerComponent);
      f.componentInstance.initialMonth = 5;
      f.componentInstance.initialYear = 2025;
      f.detectChanges();
      expect(f.componentInstance.gridLabel).toBe(`${f.componentInstance.monthNames[5]} 2025`);
    });
  });

  function expectGrid(root: HTMLElement, cellSelector: string): void {
    const grid = root.querySelector('[role="grid"]') as HTMLElement;
    expect(grid).withContext('grid').not.toBeNull();
    expect(grid.getAttribute('aria-label')).toMatch(/\d{4}$/);

    const rows = Array.from(grid.querySelectorAll('[role="row"]'));
    expect(rows.length).toBeGreaterThanOrEqual(5);

    const headers = rows[0].querySelectorAll('[role="columnheader"]');
    expect(headers.length).toBe(7);

    // every day cell sits in a row and is a gridcell that reports selection (not "pressed")
    const cells = Array.from(grid.querySelectorAll(cellSelector)) as HTMLElement[];
    expect(cells.length).toBeGreaterThanOrEqual(28);
    for (const cell of cells) {
      expect(cell.getAttribute('role')).toBe('gridcell');
      expect(cell.closest('[role="row"]')).not.toBeNull();
      expect(cell.hasAttribute('aria-selected')).toBeTrue();
      expect(cell.hasAttribute('aria-pressed')).toBeFalse();
    }
    // all rows contain the same number of cells so the grid stays rectangular
    const sizes = new Set(rows.slice(1).map((r) => r.querySelectorAll('[role="gridcell"]').length));
    expect(sizes.size).toBe(1);
    expect([...sizes][0]).toBe(7);
  }

  it('datepicker popup is a labelled grid of rows, headers and gridcells', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.detectChanges();
    f.componentInstance.openPopup();
    f.detectChanges();

    expectGrid(TestBed.inject(OverlayContainer).getContainerElement(), '[data-day]');
    f.componentInstance.closePopup();
  });

  it('date-range popup is a labelled grid and marks the whole range as selected', () => {
    const f = TestBed.createComponent(ChronicaDateRangeComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.componentInstance.writeValue({ startDate: new Date(2025, 2, 10), endDate: new Date(2025, 2, 12) });
    f.detectChanges();
    f.componentInstance.openPopup();
    f.detectChanges();

    const root = TestBed.inject(OverlayContainer).getContainerElement();
    expectGrid(root, '[data-day]');
    const selected = Array.from(root.querySelectorAll('[data-day][aria-selected="true"]')).map(
      (c) => c.getAttribute('data-day')
    );
    expect(selected).toEqual(['10', '11', '12']);
    f.componentInstance.closePopup();
  });

  it('datetime popup is a labelled grid', () => {
    const f = TestBed.createComponent(ChronicaDateTimePickerComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.detectChanges();
    f.componentInstance.openPopup();
    f.detectChanges();

    expectGrid(TestBed.inject(OverlayContainer).getContainerElement(), '[data-day]');
    f.componentInstance.closePopup();
  });

  it('inline calendar is a labelled grid with one row per week', () => {
    const f = TestBed.createComponent(ChronicaInlineCalendarComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.detectChanges();

    expectGrid(f.nativeElement, '.chronica-date-cell');
  });

  it('datepicker keeps exactly one tab stop in the grid', () => {
    const f = TestBed.createComponent(ChronicaDatepickerComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.detectChanges();
    f.componentInstance.openPopup();
    f.detectChanges();

    const root = TestBed.inject(OverlayContainer).getContainerElement();
    const stops = root.querySelectorAll('[data-day][tabindex="0"]');
    expect(stops.length).toBe(1);
    f.componentInstance.closePopup();
  });
});

describe('Date-range endpoint styling', () => {
  afterEach(() => TestBed.inject(OverlayContainer).ngOnDestroy());

  const bg = (el: Element) => getComputedStyle(el).backgroundColor;
  const transparent = 'rgba(0, 0, 0, 0)';

  function open(value: { startDate: Date | null; endDate: Date | null }) {
    TestBed.configureTestingModule({ imports: [OverlayModule] });
    const f = TestBed.createComponent(ChronicaDateRangeComponent);
    f.componentInstance.initialMonth = 2;
    f.componentInstance.initialYear = 2025;
    f.componentInstance.writeValue(value);
    f.detectChanges();
    f.componentInstance.openPopup();
    f.detectChanges();
    const root = TestBed.inject(OverlayContainer).getContainerElement();
    return { f, cell: (d: number) => root.querySelector(`[data-day="${d}"]`) as HTMLElement };
  }

  it('fills the start date even before an end date is chosen', () => {
    const { f, cell } = open({ startDate: new Date(2025, 2, 10), endDate: null });
    expect(bg(cell(10))).not.toBe(transparent);
    expect(bg(cell(11))).toBe(transparent);
    f.componentInstance.closePopup();
  });

  it('fills both endpoints with a stronger colour than the days between', () => {
    const { f, cell } = open({ startDate: new Date(2025, 2, 10), endDate: new Date(2025, 2, 14) });
    expect(bg(cell(10))).not.toBe(transparent);
    expect(bg(cell(14))).toBe(bg(cell(10)));
    expect(bg(cell(12))).not.toBe(transparent);
    expect(bg(cell(12))).not.toBe(bg(cell(10)));
    f.componentInstance.closePopup();
  });
});
