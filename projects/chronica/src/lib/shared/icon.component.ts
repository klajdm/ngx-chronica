import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

export type ChronicaIconName =
  | 'calendar'
  | 'calendar-clock'
  | 'clock'
  | 'chevron-left'
  | 'chevron-right';

/** Inline SVG icons used by the Chronica components (no icon-font / asset dependency). */
@Component({
  selector: 'chronica-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', style: 'display: inline-flex; line-height: 0' },
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      [attr.width]="size"
      [attr.height]="size"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      @switch (name) {
        @case ('calendar') {
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        }
        @case ('calendar-clock') {
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <circle cx="12" cy="16" r="2" />
        }
        @case ('clock') {
          <circle cx="12" cy="12" r="10" />
          <polyline points="12,6 12,12 16,14" />
        }
        @case ('chevron-left') {
          <path d="m15 18-6-6 6-6" />
        }
        @case ('chevron-right') {
          <path d="m9 18 6-6-6-6" />
        }
      }
    </svg>
  `,
})
export class ChronicaIconComponent {
  @Input({ required: true }) name!: ChronicaIconName;
  @Input() size = 20;
}
