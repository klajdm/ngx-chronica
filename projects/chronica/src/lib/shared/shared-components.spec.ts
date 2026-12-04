import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChronicaTriggerComponent } from './trigger.component';
import { ChronicaOptionColumnComponent } from './option-column.component';
import { ChronicaCalendarHeaderComponent } from './calendar-header.component';
import { ChronicaIconComponent } from './icon.component';

describe('ChronicaTriggerComponent', () => {
  let fixture: ComponentFixture<ChronicaTriggerComponent>;
  let el: HTMLElement;
  let activations: number;

  const trigger = () => el.querySelector('.chronica-input-trigger') as HTMLElement;
  const set = (inputs: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ChronicaTriggerComponent] });
    fixture = TestBed.createComponent(ChronicaTriggerComponent);
    el = fixture.nativeElement;
    activations = 0;
    fixture.componentInstance.activate.subscribe(() => activations++);
    fixture.detectChanges();
  });

  it('shows the placeholder until there is text', () => {
    set({ placeholder: 'Pick one' });
    expect(el.querySelector('.chronica-input-display')!.textContent!.trim()).toBe('Pick one');
    expect(el.querySelector('.chronica-placeholder')).not.toBeNull();

    set({ text: '2025-01-01' });
    expect(el.querySelector('.chronica-input-display')!.textContent!.trim()).toBe('2025-01-01');
    expect(el.querySelector('.chronica-placeholder')).toBeNull();
  });

  it('activates on click, Enter and Space', () => {
    trigger().click();
    trigger().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    const space = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
    trigger().dispatchEvent(space);

    expect(activations).toBe(3);
    expect(space.defaultPrevented).toBeTrue();
  });

  it('exposes dialog / expanded / required semantics', () => {
    set({ expanded: true, required: true });
    expect(trigger().getAttribute('role')).toBe('button');
    expect(trigger().getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-required')).toBe('true');

    set({ required: false });
    expect(trigger().hasAttribute('aria-required')).toBeFalse();
  });

  it('is removed from the tab order when disabled', () => {
    expect(trigger().getAttribute('tabindex')).toBe('0');
    set({ disabled: true });
    expect(trigger().getAttribute('tabindex')).toBe('-1');
    expect(trigger().getAttribute('aria-disabled')).toBe('true');
    expect(trigger().classList).toContain('chronica-disabled');
  });

  it('prefers an explicit aria-label, then text, then placeholder', () => {
    set({ placeholder: 'ph' });
    expect(trigger().getAttribute('aria-label')).toBe('ph');
    set({ text: 'txt' });
    expect(trigger().getAttribute('aria-label')).toBe('txt');
    set({ ariaLabel: 'custom' });
    expect(trigger().getAttribute('aria-label')).toBe('custom');
  });

  it('flags the invalid state', () => {
    set({ invalid: true });
    expect(trigger().classList).toContain('chronica-required-error');
  });
});

describe('ChronicaOptionColumnComponent', () => {
  let fixture: ComponentFixture<ChronicaOptionColumnComponent>;
  let el: HTMLElement;
  let picked: (number | string)[];

  const options = () => Array.from(el.querySelectorAll('.chronica-option')) as HTMLElement[];

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ChronicaOptionColumnComponent] });
    fixture = TestBed.createComponent(ChronicaOptionColumnComponent);
    el = fixture.nativeElement;
    picked = [];
    fixture.componentInstance.picked.subscribe((v) => picked.push(v));
    fixture.componentRef.setInput('label', 'Hours');
    fixture.componentRef.setInput('options', [1, 2, 3]);
    fixture.componentRef.setInput('selected', 2);
    fixture.detectChanges();
  });

  it('renders a labelled listbox of options', () => {
    const label = el.querySelector('.chronica-option-label') as HTMLElement;
    const list = el.querySelector('.chronica-option-list') as HTMLElement;
    expect(label.textContent).toBe('Hours');
    expect(list.getAttribute('role')).toBe('listbox');
    expect(list.getAttribute('aria-labelledby')).toBe(label.id);
    expect(options().every((o) => o.getAttribute('role') === 'option')).toBeTrue();
    expect(options().map((o) => o.textContent!.trim())).toEqual(['1', '2', '3']);
  });

  it('marks only the selected option', () => {
    expect(options().map((o) => o.classList.contains('selected'))).toEqual([false, true, false]);
    expect(options().map((o) => o.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
  });

  it('zero-pads numeric options when asked', () => {
    fixture.componentRef.setInput('pad', true);
    fixture.detectChanges();
    expect(options().map((o) => o.textContent!.trim())).toEqual(['01', '02', '03']);
  });

  it('never pads string options', () => {
    fixture.componentRef.setInput('options', ['AM', 'PM']);
    fixture.componentRef.setInput('pad', true);
    fixture.detectChanges();
    expect(options().map((o) => o.textContent!.trim())).toEqual(['AM', 'PM']);
  });

  it('emits the picked option on click', () => {
    options()[2].click();
    expect(picked).toEqual([3]);
  });

  it('emits on Enter and Space and prevents page scrolling', () => {
    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    const space = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
    options()[0].dispatchEvent(enter);
    options()[1].dispatchEvent(space);

    expect(picked).toEqual([1, 2]);
    expect(enter.defaultPrevented).toBeTrue();
    expect(space.defaultPrevented).toBeTrue();
  });

  it('uses a roving tab stop on the selected option', () => {
    expect(options().map((o) => o.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
  });

  it('falls back to the first option as tab stop when nothing is selected', () => {
    fixture.componentRef.setInput('selected', null);
    fixture.detectChanges();
    expect(options().map((o) => o.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
  });

  it('moves focus with the arrow keys, Home and End without selecting', () => {
    const press = (index: number, key: string) => {
      const event = new KeyboardEvent('keydown', { key, cancelable: true });
      options()[index].dispatchEvent(event);
      return event;
    };

    expect(press(1, 'ArrowDown').defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(options()[2]);

    press(2, 'ArrowDown'); // clamps at the end
    expect(document.activeElement).toBe(options()[2]);

    press(2, 'ArrowUp');
    expect(document.activeElement).toBe(options()[1]);

    press(1, 'Home');
    expect(document.activeElement).toBe(options()[0]);

    press(0, 'End');
    expect(document.activeElement).toBe(options()[2]);

    expect(picked).toEqual([]);
  });

  it('ignores unrelated keys', () => {
    const event = new KeyboardEvent('keydown', { key: 'a', cancelable: true });
    options()[0].dispatchEvent(event);
    expect(event.defaultPrevented).toBeFalse();
    expect(picked).toEqual([]);
  });

  it('falls back to aria-label when there is no visible label', () => {
    fixture.componentRef.setInput('label', '');
    fixture.componentRef.setInput('ariaLabel', 'Pick an hour');
    fixture.detectChanges();
    const list = el.querySelector('.chronica-option-list') as HTMLElement;
    expect(list.getAttribute('aria-label')).toBe('Pick an hour');
    expect(list.hasAttribute('aria-labelledby')).toBeFalse();
  });

  it('applies the fill class to the host', () => {
    expect(el.classList).not.toContain('chronica-option-column-fill');
    fixture.componentRef.setInput('fill', true);
    fixture.detectChanges();
    expect(el.classList).toContain('chronica-option-column-fill');
  });
});

describe('ChronicaCalendarHeaderComponent', () => {
  let fixture: ComponentFixture<ChronicaCalendarHeaderComponent>;
  let el: HTMLElement;

  const set = (inputs: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
  };
  const buttons = () => Array.from(el.querySelectorAll('.chronica-nav-button')) as HTMLButtonElement[];
  const monthSelect = () => el.querySelector('.chronica-month-select') as HTMLSelectElement;
  const yearSelect = () => el.querySelector('.chronica-year-select') as HTMLSelectElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ChronicaCalendarHeaderComponent] });
    fixture = TestBed.createComponent(ChronicaCalendarHeaderComponent);
    el = fixture.nativeElement;
    set({
      monthNames: ['Jan', 'Feb', 'Mar'],
      month: 1,
      years: [2024, 2025, 2026],
      year: 2025,
    });
  });

  it('renders month and year options with the current ones selected', () => {
    expect(Array.from(monthSelect().options).map((o) => o.text)).toEqual(['Jan', 'Feb', 'Mar']);
    expect(monthSelect().selectedIndex).toBe(1);
    expect(Array.from(yearSelect().options).map((o) => o.text)).toEqual(['2024', '2025', '2026']);
    expect(yearSelect().value).toBe('2025');
  });

  it('emits previous / next from the nav buttons', () => {
    const events: string[] = [];
    fixture.componentInstance.previous.subscribe(() => events.push('prev'));
    fixture.componentInstance.next.subscribe(() => events.push('next'));

    buttons()[0].click();
    buttons()[1].click();

    expect(events).toEqual(['prev', 'next']);
  });

  it('disables the nav buttons independently', () => {
    set({ previousDisabled: true });
    expect(buttons()[0].disabled).toBeTrue();
    expect(buttons()[1].disabled).toBeFalse();

    set({ previousDisabled: false, nextDisabled: true });
    expect(buttons()[0].disabled).toBeFalse();
    expect(buttons()[1].disabled).toBeTrue();
  });

  it('does not emit from a disabled button', () => {
    let count = 0;
    fixture.componentInstance.next.subscribe(() => count++);
    set({ nextDisabled: true });
    buttons()[1].click();
    expect(count).toBe(0);
  });

  it('emits numeric month and year changes', () => {
    const months: number[] = [];
    const years: number[] = [];
    fixture.componentInstance.monthChange.subscribe((m) => months.push(m));
    fixture.componentInstance.yearChange.subscribe((y) => years.push(y));

    monthSelect().value = '2';
    monthSelect().dispatchEvent(new Event('change'));
    yearSelect().value = '2026';
    yearSelect().dispatchEvent(new Event('change'));

    expect(months).toEqual([2]);
    expect(years).toEqual([2026]);
  });

  it('uses the supplied accessible names', () => {
    set({
      previousLabel: 'Mois précédent',
      nextLabel: 'Mois suivant',
      monthLabel: 'Mois',
      yearLabel: 'Année',
    });
    expect(buttons()[0].getAttribute('aria-label')).toBe('Mois précédent');
    expect(buttons()[1].getAttribute('aria-label')).toBe('Mois suivant');
    expect(monthSelect().getAttribute('aria-label')).toBe('Mois');
    expect(yearSelect().getAttribute('aria-label')).toBe('Année');
  });

  it('defaults to English accessible names', () => {
    expect(buttons()[0].getAttribute('aria-label')).toBe('Previous month');
    expect(monthSelect().getAttribute('aria-label')).toBe('Select month');
    expect(yearSelect().getAttribute('aria-label')).toBe('Select year');
  });

  it('adds the compact host class', () => {
    expect(el.classList).not.toContain('chronica-header-compact');
    set({ compact: true });
    expect(el.classList).toContain('chronica-header-compact');
  });
});

describe('ChronicaIconComponent', () => {
  it('renders an aria-hidden svg for every icon name', () => {
    TestBed.configureTestingModule({ imports: [ChronicaIconComponent] });
    for (const name of ['calendar', 'calendar-clock', 'clock', 'chevron-left', 'chevron-right']) {
      const fixture = TestBed.createComponent(ChronicaIconComponent);
      fixture.componentRef.setInput('name', name);
      fixture.componentRef.setInput('size', 18);
      fixture.detectChanges();
      const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
      expect(svg).withContext(name).not.toBeNull();
      expect(svg.getAttribute('width')).toBe('18');
      expect(svg.children.length).withContext(name).toBeGreaterThan(0);
      expect(fixture.nativeElement.getAttribute('aria-hidden')).toBe('true');
    }
  });
});
