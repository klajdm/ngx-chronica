import { TestBed } from '@angular/core/testing';
import { ChronicaStyleLoader } from './chronica-styles';

describe('ChronicaStyleLoader', () => {
  const refOf = (loader: ChronicaStyleLoader) =>
    (loader as unknown as { ref: unknown }).ref;

  it('creates the shared-styles component only once, however often ensure() is called', () => {
    const loader = TestBed.inject(ChronicaStyleLoader);
    expect(refOf(loader)).toBeNull();

    loader.ensure();
    const first = refOf(loader);
    expect(first).not.toBeNull();

    loader.ensure();
    loader.ensure();
    expect(refOf(loader)).toBe(first);
  });

  it('is a root singleton', () => {
    expect(TestBed.inject(ChronicaStyleLoader)).toBe(TestBed.inject(ChronicaStyleLoader));
  });

  it('releases the component on destroy and can be ensured again', () => {
    const loader = TestBed.inject(ChronicaStyleLoader);
    loader.ensure();
    const first = refOf(loader);

    loader.ngOnDestroy();
    expect(refOf(loader)).toBeNull();

    loader.ensure();
    expect(refOf(loader)).not.toBeNull();
    expect(refOf(loader)).not.toBe(first);
  });

  it('is triggered by creating any Chronica component', async () => {
    const { ChronicaTimePickerComponent } = await import(
      '../components/time-picker/time-picker.component'
    );
    TestBed.configureTestingModule({ imports: [ChronicaTimePickerComponent] });
    const loader = TestBed.inject(ChronicaStyleLoader);
    expect(refOf(loader)).toBeNull();

    TestBed.createComponent(ChronicaTimePickerComponent);

    expect(refOf(loader)).not.toBeNull();
  });
});
