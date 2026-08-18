import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  EnvironmentInjector,
  Injectable,
  OnDestroy,
  ViewEncapsulation,
  createComponent,
  inject,
} from '@angular/core';

/**
 * Carries the stylesheet shared by every Chronica component (design tokens,
 * themes, trigger, buttons, option lists...). It is not encapsulated so the
 * CSS is registered in the document exactly once, no matter how many
 * components are on the page, instead of being bundled into each component.
 */
@Component({
  selector: 'chronica-shared-styles',
  standalone: true,
  template: '',
  styleUrl: '../../styles/chronica-shared.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: none' },
})
export class ChronicaSharedStylesComponent {}

/** Instantiates the shared-styles component once per application. */
@Injectable({ providedIn: 'root' })
export class ChronicaStyleLoader implements OnDestroy {
  private readonly injector = inject(EnvironmentInjector);
  private ref: ComponentRef<ChronicaSharedStylesComponent> | null = null;

  /** Idempotent: safe to call from every component */
  ensure(): void {
    if (!this.ref) {
      this.ref = createComponent(ChronicaSharedStylesComponent, {
        environmentInjector: this.injector,
      });
    }
  }

  ngOnDestroy(): void {
    this.ref?.destroy();
    this.ref = null;
  }
}
