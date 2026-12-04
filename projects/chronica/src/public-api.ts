/*
 * Public API Surface of ngx-chronica
 */

// Component exports
export * from './lib/components/datepicker/datepicker.component';
export * from './lib/components/inline-calendar/inline-calendar.component';
export * from './lib/components/date-range/date-range.component';
export * from './lib/components/time-picker/time-picker.component';
export * from './lib/components/datetime-picker/datetime-picker.component';
export * from './lib/components/duration-picker/duration-picker.component';

// Model exports - New organized structure
export * from './lib/models/index';

// App-wide defaults
export * from './lib/shared/chronica-defaults';

// Utilities
export * from './lib/utils/calendar.utils';
export * from './lib/utils/time.utils';

// Module export
export * from './lib/chronica.module';
