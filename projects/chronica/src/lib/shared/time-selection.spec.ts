import { ChronicaTimeSelection, ChronicaTimeSelectionOptions } from './time-selection';

describe('ChronicaTimeSelection', () => {
  let options: ChronicaTimeSelectionOptions;
  let selection: ChronicaTimeSelection;

  beforeEach(() => {
    options = { is24h: true, showSeconds: false, minuteStep: 1, secondStep: 1 };
    selection = new ChronicaTimeSelection(() => options);
  });

  describe('buildLists', () => {
    it('builds 0-23 hours in 24h mode', () => {
      selection.buildLists();
      expect(selection.hours.length).toBe(24);
      expect(selection.hours[0]).toBe(0);
      expect(selection.hours[23]).toBe(23);
    });

    it('builds 1-12 hours in 12h mode', () => {
      options.is24h = false;
      selection.buildLists();
      expect(selection.hours).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    });

    it('honours the minute step', () => {
      options.minuteStep = 15;
      selection.buildLists();
      expect(selection.minutes).toEqual([0, 15, 30, 45]);
    });

    it('only builds seconds when they are shown', () => {
      selection.buildLists();
      expect(selection.seconds).toEqual([]);

      options.showSeconds = true;
      options.secondStep = 30;
      selection.buildLists();
      expect(selection.seconds).toEqual([0, 30]);
    });

    it('falls back to a step of 1 for invalid steps instead of looping forever', () => {
      options.minuteStep = 0;
      selection.buildLists();
      expect(selection.minutes.length).toBe(60);
    });

    it('picks up option changes on the next build', () => {
      selection.buildLists();
      options.is24h = false;
      selection.buildLists();
      expect(selection.hours.length).toBe(12);
    });
  });

  describe('set / current', () => {
    it('round-trips a 24h time', () => {
      selection.set({ hours: 17, minutes: 45 });
      expect(selection.hour).toBe(17);
      expect(selection.minute).toBe(45);
      expect(selection.current()).toEqual({ hours: 17, minutes: 45, seconds: undefined });
    });

    it('maps 24h hours to 12h hour + period', () => {
      options.is24h = false;

      selection.set({ hours: 0, minutes: 5 });
      expect([selection.hour, selection.period]).toEqual([12, 'AM']);

      selection.set({ hours: 12, minutes: 5 });
      expect([selection.hour, selection.period]).toEqual([12, 'PM']);

      selection.set({ hours: 15, minutes: 5 });
      expect([selection.hour, selection.period]).toEqual([3, 'PM']);
    });

    it('converts 12h selections back to 24h hours', () => {
      options.is24h = false;
      selection.hour = 12;
      selection.period = 'AM';
      expect(selection.current().hours).toBe(0);

      selection.period = 'PM';
      expect(selection.current().hours).toBe(12);

      selection.hour = 7;
      expect(selection.current().hours).toBe(19);
    });

    it('does not touch the period in 24h mode', () => {
      selection.period = 'PM';
      selection.set({ hours: 3, minutes: 0 });
      expect(selection.period).toBe('PM');
    });

    it('includes seconds only when shown', () => {
      selection.set({ hours: 1, minutes: 2, seconds: 3 });
      expect(selection.current().seconds).toBeUndefined();

      options.showSeconds = true;
      expect(selection.current().seconds).toBe(3);
    });

    it('treats missing seconds as zero', () => {
      options.showSeconds = true;
      selection.second = 40;
      selection.set({ hours: 1, minutes: 2 });
      expect(selection.second).toBe(0);
    });
  });
});
