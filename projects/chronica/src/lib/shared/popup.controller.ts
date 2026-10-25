import { ChangeDetectorRef, DestroyRef, ElementRef, TemplateRef, ViewContainerRef, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ConnectedPosition, Overlay, OverlayConfig, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ChronicaCalendarUtils } from '../utils/calendar.utils';

export type ChronicaPopupPosition = 'bottom' | 'top' | 'auto';

export interface ChronicaPopupOptions {
  /** Template rendered inside the overlay */
  template: () => TemplateRef<unknown>;
  /** Blocks opening (e.g. disabled state) */
  isDisabled: () => boolean;
  /** Preferred position of the popup relative to the host (default 'auto') */
  position?: () => ChronicaPopupPosition;
  /** Extra panel classes applied to the CDK overlay pane */
  panelClass?: () => string[];
  /** Selector of the element that receives focus when the popup opens */
  initialFocus?: string;
  /** Selector of list options that are scrolled to the middle on open */
  scrollSelected?: string;
  /** Runs right before the overlay is created */
  beforeOpen?: () => void;
  /** Runs after the overlay is attached and `isOpen` is true */
  afterOpen?: () => void;
  /** Runs after the overlay is disposed (only if it was open) */
  afterClose?: () => void;
  /** Called once the popup closes so the form control can be marked as touched */
  touched?: () => void;
}

const OFFSET = 14;

/**
 * Owns everything every Chronica popup needs: CDK overlay lifecycle, backdrop click,
 * Escape, focus move/restore and clean-up when the host component is destroyed.
 * Must be constructed in an injection context (a field initializer).
 */
export class ChronicaPopupController {
  private readonly overlay = inject(Overlay);
  private readonly vcr = inject(ViewContainerRef);
  private readonly host = inject(ElementRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  private overlayRef: OverlayRef | null = null;
  private restoreFocusTo: HTMLElement | null = null;

  isOpen = false;

  constructor(private readonly options: ChronicaPopupOptions) {
    this.destroyRef.onDestroy(() => this.close(true));
  }

  /** The overlay's DOM element while open (used for focus management / queries) */
  get overlayElement(): HTMLElement | null {
    return this.overlayRef?.overlayElement ?? null;
  }

  open(): void {
    if (this.overlayRef || this.options.isDisabled()) {
      return;
    }

    this.restoreFocusTo = this.document.activeElement as HTMLElement | null;
    this.options.beforeOpen?.();

    this.overlayRef = this.overlay.create(
      new OverlayConfig({
        positionStrategy: this.overlay
          .position()
          .flexibleConnectedTo(this.host)
          .withPositions(this.positions()),
        hasBackdrop: true,
        backdropClass: 'cdk-overlay-transparent-backdrop',
        scrollStrategy: this.overlay.scrollStrategies.reposition(),
        panelClass: this.options.panelClass?.() ?? [],
      })
    );
    this.overlayRef.attach(new TemplatePortal(this.options.template(), this.vcr));
    this.isOpen = true;

    this.overlayRef
      .backdropClick()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.close());

    this.overlayRef
      .keydownEvents()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          this.close();
        }
      });

    this.options.afterOpen?.();
    this.cdr.markForCheck();

    setTimeout(() => {
      const el = this.overlayElement;
      if (!el) return;
      if (this.options.scrollSelected) {
        ChronicaCalendarUtils.scrollSelectedIntoView(el, this.options.scrollSelected);
      }
      const selector = this.options.initialFocus ?? 'button';
      (el.querySelector(selector) as HTMLElement | null)?.focus();
    });
  }

  /** `destroying`: the host is going away, so its outputs may no longer emit (no `afterClose`) */
  close(destroying = false): void {
    const wasOpen = this.isOpen || !!this.overlayRef;
    if (this.overlayRef) {
      this.overlayRef.dispose();
      this.overlayRef = null;
    }
    this.isOpen = false;
    if (wasOpen) {
      this.options.touched?.();
      if (!destroying) this.options.afterClose?.();
      this.restoreFocusTo?.focus?.();
      this.restoreFocusTo = null;
    }
    this.cdr.markForCheck();
  }

  private positions(): ConnectedPosition[] {
    const bottom: ConnectedPosition = {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: OFFSET,
    };
    const top: ConnectedPosition = {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -OFFSET,
    };
    const pref = this.options.position?.() ?? 'auto';
    if (pref === 'bottom') return [bottom];
    if (pref === 'top') return [top];
    return [bottom, top];
  }
}
