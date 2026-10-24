import { TestBed } from '@angular/core/testing';
import { ChronicaInlineCalendarComponent } from './components/inline-calendar/inline-calendar.component';

describe('Inline calendar: paging the month and year grids', () => {
  function setup(config = {}) {
    const f = TestBed.createComponent(ChronicaInlineCalendarComponent);
    f.componentInstance.initialMonth = 11;
    f.componentInstance.initialYear = 2023;
    f.componentInstance.config = config;
    f.detectChanges();
    const buttons = () => Array.from(f.nativeElement.querySelectorAll('.chronica-nav-btn')) as HTMLButtonElement[];
    const click = (i: 0 | 1) => {
      buttons()[i].click();
      f.detectChanges();
    };
    const years = () =>
      Array.from(f.nativeElement.querySelectorAll('.chronica-year-cell')).map((e) => (e as HTMLElement).textContent!.trim());
    const header = () => (f.nativeElement.querySelector('.chronica-month-year') as HTMLElement).textContent!.replace(/\s+/g, ' ').trim();
    const cycle = () => {
      (f.nativeElement.querySelector('.chronica-month-year') as HTMLElement).click();
      f.detectChanges();
    };
    return { f, cmp: f.componentInstance, click, years, header, buttons, cycle };
  }

  it('pages the year grid by decade and shows the range in the header', () => {
    const { cycle, click, years, header } = setup();
    cycle(); // months
    cycle(); // years
    expect(years()[0]).toBe('2020');
    click(1);
    expect(years()[0]).toBe('2030');
    expect(years()[9]).toBe('2039');
    expect(header()).toBe('2030 – 2039');
    click(0);
    click(0);
    expect(years()[0]).toBe('2010');
  });

  it('pages the month grid by year, and the day grid by month', () => {
    const { cycle, click, header } = setup();
    click(1);
    expect(header()).toContain('2024'); // December -> January 2024
    cycle(); // months
    click(1);
    expect(header()).toContain('2025');
    click(0);
    click(0);
    expect(header()).toContain('2023');
  });

  it('stops at minDate and maxDate in the year grid', () => {
    const { cycle, click, buttons } = setup({ minDate: new Date(2015, 0, 1), maxDate: new Date(2031, 0, 1) });
    cycle();
    cycle();
    click(1); // 2030s still reachable: the max is in it
    expect(buttons()[1].disabled).toBeTrue();
    click(0);
    click(0); // 2010s hold 2015
    expect(buttons()[0].disabled).toBeTrue();
  });
});
