import { ChangeDetectionStrategy, Component, ElementRef, Input, inject, output } from '@angular/core';

let nextId = 0;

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
  /** Accessible name used when no visible `label` is given */
  @Input() ariaLabel = '';
  @Input() options: readonly (number | string)[] = [];
  @Input() selected: number | string | null = null;
  /** Zero-pad numeric options to two digits */
  @Input() pad = false;
  /** Stretch the list to the height of its container */
  @Input() fill = false;

  readonly picked = output<number | string>();

  readonly labelId = `chronica-option-label-${nextId++}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Roving tab stop: the selected option, or the first one when nothing is selected */
  tabIndexFor(option: number | string, index: number): number {
    const hasSelection = this.options.includes(this.selected as number | string);
    return option === this.selected || (!hasSelection && index === 0) ? 0 : -1;
  }

  /** Listbox keyboard model: arrows/Home/End move focus, Enter/Space choose */
  onKeydown(event: KeyboardEvent, option: number | string, index: number): void {
    const last = this.options.length - 1;
    let target: number | null = null;
    switch (event.key) {
      case 'ArrowDown':
        target = Math.min(index + 1, last);
        break;
      case 'ArrowUp':
        target = Math.max(index - 1, 0);
        break;
      case 'Home':
        target = 0;
        break;
      case 'End':
        target = last;
        break;
      case 'Enter':
      case ' ':
      case 'Spacebar':
        this.pick(option, event);
        return;
      default:
        return;
    }
    event.preventDefault();
    this.host.nativeElement.querySelectorAll<HTMLElement>('.chronica-option')[target]?.focus();
  }

  display(option: number | string): string {
    return this.pad && typeof option === 'number' ? option.toString().padStart(2, '0') : String(option);
  }

  pick(option: number | string, event?: Event): void {
    event?.preventDefault();
    this.picked.emit(option);
  }
}
