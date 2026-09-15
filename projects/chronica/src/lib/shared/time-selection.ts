import { ChronicaTimeValue } from '../models/index';
import { ChronicaTimeUtils } from '../utils/time.utils';

export interface ChronicaTimeSelectionOptions {
  is24h: boolean;
  showSeconds: boolean;
  minuteStep?: number;
  secondStep?: number;
}

/**
 * The hour / minute / second / AM-PM column state shared by the time picker and the
 * date-time picker: option lists plus the conversion to and from a `ChronicaTimeValue`.
 */
export class ChronicaTimeSelection {
  hour = 0;
  minute = 0;
  second = 0;
  period: 'AM' | 'PM' = 'AM';

  hours: number[] = [];
  minutes: number[] = [];
  seconds: number[] = [];

  /** Options are read lazily so the owner's config can change between calls */
  constructor(private readonly options: () => ChronicaTimeSelectionOptions) {}

  /** (Re)build the option lists from the current options */
  buildLists(): void {
    const { is24h, showSeconds, minuteStep, secondStep } = this.options();
    this.hours = is24h ? ChronicaTimeUtils.range(0, 23) : ChronicaTimeUtils.range(1, 12);
    this.minutes = ChronicaTimeUtils.range(0, 59, minuteStep);
    if (showSeconds) {
      this.seconds = ChronicaTimeUtils.range(0, 59, secondStep);
    }
  }

  /** Show `time` in the columns */
  set(time: ChronicaTimeValue): void {
    const { is24h } = this.options();
    const { hour, period } = ChronicaTimeUtils.toSelection(time.hours, is24h);
    this.hour = hour;
    if (!is24h) this.period = period;
    this.minute = time.minutes;
    this.second = time.seconds || 0;
  }

  /** The time currently shown in the columns (seconds only when they are displayed) */
  current(): ChronicaTimeValue {
    const { is24h, showSeconds } = this.options();
    return {
      hours: ChronicaTimeUtils.fromSelection(this.hour, this.period, is24h),
      minutes: this.minute,
      seconds: showSeconds ? this.second : undefined,
    };
  }
}
