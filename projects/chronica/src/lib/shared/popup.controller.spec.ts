import { Component, TemplateRef, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush } from '@angular/core/testing';
import { OverlayContainer, OverlayModule } from '@angular/cdk/overlay';
import { ChronicaPopupController, ChronicaPopupOptions } from './popup.controller';

@Component({
  standalone: true,
  imports: [OverlayModule],
  template: `
    <button id="opener" type="button">opener</button>
    <ng-template #tpl>
      <div id="popup-content">
        <button id="first" type="button">first</button>
        <div class="option selected" tabindex="0">selected</div>
      </div>
    </ng-template>
  `,
})
class HostComponent {
  @ViewChild('tpl', { static: true }) tpl!: TemplateRef<unknown>;

  disabled = false;
  calls: string[] = [];
  extra: Partial<ChronicaPopupOptions> = {};

  readonly popup = new ChronicaPopupController({
    template: () => this.tpl,
    isDisabled: () => this.disabled,
    beforeOpen: () => this.calls.push('beforeOpen'),
    afterOpen: () => this.calls.push('afterOpen'),
    afterClose: () => this.calls.push('afterClose'),
    touched: () => this.calls.push('touched'),
    position: () => this.extra.position?.() ?? 'auto',
    initialFocus: '.option.selected',
  });
}

describe('ChronicaPopupController', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let container: HTMLElement;

  const content = () => container.querySelector('#popup-content');

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HostComponent, OverlayModule] });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    container = TestBed.inject(OverlayContainer).getContainerElement();
    fixture.detectChanges();
  });

  afterEach(() => {
    host.popup.close();
    fixture.destroy();
    TestBed.inject(OverlayContainer).ngOnDestroy();
  });

  it('opens the template in an overlay and reports it', fakeAsync(() => {
    host.popup.open();
    flush();

    expect(host.popup.isOpen).toBeTrue();
    expect(content()).not.toBeNull();
    expect(host.popup.overlayElement).not.toBeNull();
    expect(host.calls).toEqual(['beforeOpen', 'afterOpen']);
  }));

  it('does not open twice', fakeAsync(() => {
    host.popup.open();
    host.popup.open();
    flush();

    expect(container.querySelectorAll('#popup-content').length).toBe(1);
    expect(host.calls.filter((c) => c === 'beforeOpen').length).toBe(1);
  }));

  it('does not open while disabled', fakeAsync(() => {
    host.disabled = true;
    host.popup.open();
    flush();

    expect(host.popup.isOpen).toBeFalse();
    expect(content()).toBeNull();
    expect(host.calls).toEqual([]);
  }));

  it('close() disposes the overlay and fires touched + afterClose once', fakeAsync(() => {
    host.popup.open();
    flush();
    host.calls.length = 0;

    host.popup.close();
    host.popup.close();

    expect(host.popup.isOpen).toBeFalse();
    expect(content()).toBeNull();
    expect(host.popup.overlayElement).toBeNull();
    expect(host.calls).toEqual(['touched', 'afterClose']);
  }));

  it('close() on a popup that never opened is a no-op (no touched)', () => {
    host.popup.close();
    expect(host.calls).toEqual([]);
  });

  it('can be reopened after closing', fakeAsync(() => {
    host.popup.open();
    flush();
    host.popup.close();
    host.popup.open();
    flush();

    expect(host.popup.isOpen).toBeTrue();
    expect(content()).not.toBeNull();
  }));

  it('closes on Escape', fakeAsync(() => {
    host.popup.open();
    flush();

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(host.popup.isOpen).toBeFalse();
    expect(content()).toBeNull();
  }));

  it('ignores other keys', fakeAsync(() => {
    host.popup.open();
    flush();

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));

    expect(host.popup.isOpen).toBeTrue();
  }));

  it('closes on backdrop click', fakeAsync(() => {
    host.popup.open();
    flush();

    (container.parentElement!.querySelector('.cdk-overlay-backdrop') as HTMLElement).click();

    expect(host.popup.isOpen).toBeFalse();
  }));

  it('moves focus into the popup and restores it on close', fakeAsync(() => {
    const opener = fixture.nativeElement.querySelector('#opener') as HTMLElement;
    opener.focus();
    expect(document.activeElement).toBe(opener);

    host.popup.open();
    flush();
    expect(document.activeElement).toBe(container.querySelector('.option.selected'));

    host.popup.close();
    expect(document.activeElement).toBe(opener);
  }));

  it('closes the overlay when the host is destroyed', fakeAsync(() => {
    host.popup.open();
    flush();
    expect(content()).not.toBeNull();

    fixture.destroy();

    expect(content()).toBeNull();
  }));

  it('supports explicit top / bottom positions', fakeAsync(() => {
    for (const position of ['top', 'bottom'] as const) {
      host.extra = { position: () => position };
      host.popup.open();
      flush();
      expect(host.popup.isOpen).toBeTrue();
      host.popup.close();
    }
  }));
});
