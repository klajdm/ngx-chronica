import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { OutlineService } from '../../services/outline.service';

/** Right-hand "On this page" table of contents with scroll-spy. */
@Component({
  selector: 'app-page-outline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (outline.headings().length > 1) {
      <nav aria-labelledby="page-outline-title" class="max-h-[calc(100vh-8rem)] overflow-y-auto pr-2">
        <h2 id="page-outline-title" class="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
          On this page
        </h2>
        <ul class="space-y-1 border-l border-gray-200 text-sm">
          @for (heading of outline.headings(); track heading.id) {
            <li>
              <a
                [href]="'#' + heading.id"
                (click)="go($event, heading.id)"
                class="-ml-px block border-l-2 py-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                [class.pl-3]="heading.level === 2"
                [class.pl-6]="heading.level === 3"
                [class.border-blue-600]="outline.activeId() === heading.id"
                [class.text-blue-600]="outline.activeId() === heading.id"
                [class.font-medium]="outline.activeId() === heading.id"
                [class.border-transparent]="outline.activeId() !== heading.id"
                [class.text-gray-600]="outline.activeId() !== heading.id"
                [attr.aria-current]="outline.activeId() === heading.id ? 'location' : null"
                >{{ heading.text }}</a
              >
            </li>
          }
        </ul>
      </nav>
    }
  `,
})
export class PageOutlineComponent {
  protected readonly outline = inject(OutlineService);

  protected go(event: Event, id: string): void {
    event.preventDefault();
    this.outline.scrollTo(id);
  }
}
