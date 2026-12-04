import { ChangeDetectionStrategy, Component, Input, output } from '@angular/core';
import { ChronicaIconComponent } from './icon.component';

/** Month navigation: previous / next buttons with month and year dropdowns. */
@Component({
  selector: 'chronica-calendar-header',
  standalone: true,
  imports: [ChronicaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './calendar-header.component.html',
  styleUrl: './calendar-header.component.css',
  host: { '[class.chronica-header-compact]': 'compact' },
})
export class ChronicaCalendarHeaderComponent {
  @Input() monthNames: readonly string[] = [];
  @Input() month = 0;
  @Input() year = new Date().getFullYear();
  @Input() years: readonly number[] = [];
  @Input() previousDisabled = false;
  @Input() nextDisabled = false;
  @Input() previousLabel = 'Previous month';
  @Input() nextLabel = 'Next month';
  @Input() monthLabel = 'Select month';
  @Input() yearLabel = 'Select year';
  @Input() compact = false;

  readonly previous = output<void>();
  readonly next = output<void>();
  readonly monthChange = output<number>();
  readonly yearChange = output<number>();

  onMonth(event: Event): void {
    this.monthChange.emit(+(event.target as HTMLSelectElement).value);
  }

  onYear(event: Event): void {
    this.yearChange.emit(+(event.target as HTMLSelectElement).value);
  }
}
