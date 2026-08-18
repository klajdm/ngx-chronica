import { ChangeDetectionStrategy, Component, Input, output } from '@angular/core';

/**
 * A labelled, scrollable column of selectable options (hours, minutes, AM/PM, days...).
 * Used by the time, duration and date-time pickers.
 */
@Component({
  selector: 'chronica-option-column',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './option-column.component.html',
  styleUrl: './option-column.component.css',
  host: { '[class.chronica-option-column-fill]': 'fill' },
})
export class ChronicaOptionColumnComponent {
  @Input() label = '';
  @Input() options: readonly (number | string)[] = [];
  @Input() selected: number | string | null = null;
  /** Zero-pad numeric options to two digits */
  @Input() pad = false;
  /** Stretch the list to the height of its container */
  @Input() fill = false;

  readonly picked = output<number | string>();

  display(option: number | string): string {
    return this.pad && typeof option === 'number' ? option.toString().padStart(2, '0') : String(option);
  }

  pick(option: number | string, event?: Event): void {
    event?.preventDefault();
    this.picked.emit(option);
  }
}
