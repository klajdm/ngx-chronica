import { DOCUMENT } from '@angular/common';
import { AfterViewChecked, ChangeDetectionStrategy, Component, ElementRef, Input, inject, output, viewChild } from '@angular/core';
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
    @if (editable) {
      <div
        class="chronica-input-trigger chronica-input-editable"
        [class.chronica-disabled]="disabled"
        [class.chronica-required-error]="invalid"
      >
        <input
          #field
          class="chronica-input-field"
          type="text"
          autocomplete="off"
          spellcheck="false"
          [attr.placeholder]="placeholder"
          [disabled]="disabled"
          [required]="required"
          [attr.aria-label]="ariaLabel || placeholder"
          [attr.aria-invalid]="invalid || null"
          [value]="text"
          (keydown.enter)="commit.emit(field.value); $event.preventDefault()"
          (blur)="commit.emit(field.value)"
          (keydown.arrowDown)="activate.emit(); $event.preventDefault()"
          (keydown.escape)="field.value = text"
        />
        <button
          type="button"
          class="chronica-input-icon chronica-icon-button"
          [disabled]="disabled"
          aria-haspopup="dialog"
          [attr.aria-expanded]="expanded"
          [attr.aria-label]="iconLabel"
          (click)="activate.emit()"
        >
          <chronica-icon [name]="icon" [size]="iconSize" />
        </button>
      </div>
    } @else {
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
    }
  `,
})
export class ChronicaTriggerComponent implements AfterViewChecked {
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

  /** Renders a real text field (type or paste a date) with a separate calendar button */
  @Input() editable = false;
  @Input() iconLabel = 'Open calendar';

  readonly activate = output<void>();
  /** Editable mode: the text to interpret, on Enter and on blur */
  readonly commit = output<string>();

  private readonly document = inject(DOCUMENT);
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');

  ngAfterViewChecked(): void {
    // Keep the field in step with the value when it changed from outside (popup pick, form write),
    // but never overwrite text the user is still typing or text that was rejected as invalid.
    const input = this.field()?.nativeElement;
    if (input && !this.invalid && input.value !== this.text && this.document.activeElement !== input) {
      input.value = this.text;
    }
  }
}
