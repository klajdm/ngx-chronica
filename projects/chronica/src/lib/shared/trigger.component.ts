import { ChangeDetectionStrategy, Component, Input, output } from '@angular/core';
import { ChronicaIconComponent, ChronicaIconName } from './icon.component';

/**
 * The clickable "input" shown by every popup component: display text, icon and
 * the keyboard/ARIA behaviour of a button that opens a dialog.
 */
@Component({
  selector: 'chronica-trigger',
  standalone: true,
  imports: [ChronicaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: block' },
  template: `
    <div
      class="chronica-input-trigger"
      role="button"
      aria-haspopup="dialog"
      [attr.tabindex]="disabled ? -1 : 0"
      [attr.aria-expanded]="expanded"
      [attr.aria-disabled]="disabled"
      [attr.aria-required]="required || null"
      [attr.aria-label]="ariaLabel || text || placeholder"
      [class.chronica-disabled]="disabled"
      [class.chronica-required-error]="invalid"
      (click)="activate.emit()"
      (keydown.enter)="activate.emit()"
      (keydown.space)="activate.emit(); $event.preventDefault()"
    >
      <span class="chronica-input-display" [class.chronica-placeholder]="!text">
        {{ text || placeholder }}
      </span>
      <span class="chronica-input-icon">
        <chronica-icon [name]="icon" [size]="iconSize" />
      </span>
    </div>
  `,
})
export class ChronicaTriggerComponent {
  /** Formatted value; empty shows the placeholder */
  @Input() text = '';
  @Input() placeholder = '';
  @Input() ariaLabel = '';
  @Input() icon: ChronicaIconName = 'calendar';
  @Input() iconSize = 20;
  @Input() disabled = false;
  @Input() expanded = false;
  @Input() required = false;
  /** Highlights the trigger as invalid */
  @Input() invalid = false;

  readonly activate = output<void>();
}
