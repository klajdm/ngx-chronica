# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.3.0] - 2026-12-04

### Fixed

- **Calendars**: Day-name header and date grid now agree on the first weekday when only a locale (e.g. `de-DE`) is set; `firstDayOfWeek` falls back to `locale.weekStartsOn` everywhere
- **Calendars**: Previous/next month buttons no longer lock out the month that contains `minDate`/`maxDate`; the DateTimePicker now respects them too
- **Calendars**: `minDate`/`maxDate` comparisons ignore time of day (a `minDate` of "now" no longer disables today)
- **Popups**: Overlays are disposed when the component is destroyed while open; disabled DatePicker/DateRange no longer open; `touched` is reported when the popup closes
- **DateRange**: Correct day count across DST changes; presets normalised to midnight; emitted values are copies; `config.minDate`/`maxDate`/`disabledDates` honoured; first click starts a fresh range
- **TimePicker / DurationPicker**: Out-of-range picks are clamped instead of silently ignored (UI and model stay in sync); seconds are validated; `allowZero: false` no longer removes `0` from the lists; non-positive steps can no longer freeze the page
- **DateTimePicker**: Picking a date commits the displayed time; reopens on the selected month; header alignment fixed
- **InlineCalendar**: Opens on the selected date's month; `monthChanged` also fires from the month/year grids; "Today" respects disabled dates
- **InlineCalendar**: The header arrows page by decade in the year grid and by year in the month grid (they used to keep moving by month, so a fixed decade could not be left); the header shows the decade range
- **Popups**: The year dropdown lists 101 years around the current one instead of 21
- **Popups / Calendars**: No more NG0956 (grids re-created on every change) or NG0953 (output emitted while the host is destroyed) warnings

### Added

- **All pickers**: `editable` input renders a real text field (type or paste) with a separate calendar button. DatePicker reads dates in the locale's format; DateRange reads `start - end`; TimePicker reads `14:30` and `2:30 PM`; DateTimePicker reads date plus time; DurationPicker reads `1h 30m`, `1:45` and locale unit names. Unreadable or disallowed text reports `invalidDate`, `invalidTime`, `invalidDateTime` or `invalidDuration` form errors
- **RTL**: locales carry an `rtl` flag and a `direction` input (`auto` | `ltr` | `rtl`) forces it. The layout mirrors, navigation chevrons flip and the left/right arrow keys swap. New built-in locales `ar-SA` and `he-IL` (13 in total)
- **Calendars**: `dateFilter: (date) => boolean` and `disabledDaysOfWeek: number[]` config options; DateRange validates endpoints against them
- **Calendars**: `showWeekNumbers` config option shows ISO 8601 week numbers (translated labels in all 13 locales)
- `provideChronica({ locale, config })` sets app-wide defaults; component inputs still override them
- `ChronicaCalendarUtils.parseDate` and `ChronicaCalendarUtils.getISOWeek`
- Form validators (`required`, min/max, invalid) on DatePicker, DateRange, TimePicker and DurationPicker; `required` input on DatePicker
- Escape closes popups; focus moves into and is restored from popups; roving tabindex and locale-aware aria labels on day cells
- `ChronicaCalendarUtils` and `ChronicaTimeUtils` are exported from the public API
- Optional locale labels: `selectEndDate`, `selectStartDate`, `noDate`, `noTime`, `period`, `previousMonth`, `nextMonth`
- Working ESLint setup (`npm run lint`) and regression test suite

### Changed

- **Peer dependencies**: Angular range is now `^17.3.0 || … || ^21` (the library uses `output()` and built-in control flow, so 15/16 never worked)
- Year dropdowns are limited to the `minDate`/`maxDate` years
- CI/release: Node 22, lint + demo build in CI, release verifies the git tag matches both `package.json` versions
- Dependencies: Angular 21.2.27 and CDK 21.2.14 (clears the production `npm audit` advisories); in-range updates of Tailwind, Prettier, ng-packagr, lucide, zone.js and tslib

### Website

- Documentation: demos for typed input on every picker, date filter, week numbers and app-wide defaults; Arabic and Hebrew in the locale switcher
- Search (Ctrl+K), on-this-page outline with scroll-spy and heading anchors, previous/next page links and a changelog page rendered from `CHANGELOG.md`
- Code blocks use highlight.js; install commands have npm / pnpm / yarn tabs
- "On this page": the clicked item stays active while the page scrolls to it
- Per-route meta descriptions and social preview text; Lighthouse CI check for accessibility and SEO
- Security headers and CSP in `vercel.json`; rewrite no longer turns missing assets into HTTP 200 pages
- Fixed social preview image paths; added `robots.txt` and `sitemap.xml`; per-route canonical URLs, `noindex` on the 404 page; removed the author email from structured data
- Skip link, keyboard-closable theme menu, `rel="noopener noreferrer"` on external links, clipboard fallback

## [1.2.1] - 2026-05-03

### Added

- **InlineCalendar**: Smooth fade-slide animations when switching between day/month/year views with accessibility support (`prefers-reduced-motion`)
- **All Calendar Components**: Weekend styling (Saturday/Sunday dates display in red color)
- **UI**: Lucide icons integration replacing emoji icons across all components for better consistency and accessibility
- **Interactive Elements**: Hover and active state animations with scale transforms and cubic-bezier easing
- **Navigation**: Smooth transitions for month/year header and navigation buttons
- **Demo**: CodePreviewComponent for displaying formatted code snippets with syntax highlighting
- **Demo**: ConfigOptionsComponent for displaying configuration options in a structured format
- **Demo**: KeyFeaturesComponent for feature listings with responsive layout
- **Demo**: LocalesDemoComponent showcasing internationalization support with all 11 built-in locales

### Fixed

- **All Calendar Components**: Selected weekend dates now properly display white text (added `!important` to color rules to override weekend styling)
- **DateTimePicker**: Added missing weekend styling to match other calendar components (red color for Saturday/Sunday)
- **DateRange**: Added missing weekend styling to match other calendar components (red color for Saturday/Sunday)
- **InlineCalendar**: Calendar width no longer contracts when switching between day/month/year views in introduction section
- **Documentation**: Type definitions now display proper syntax highlighting with color-coded TypeScript

## [1.2.0] - 2026-04-28

### Added

- **DateTimePicker**: `layout: 'tabs'` mode renders a tab strip (Date / Time) with `role="tablist"` / `role="tabpanel"` ARIA semantics
- **DateTimePicker**: `showSeparateInputs: true` config option renders side-by-side date and time trigger buttons
- **DateTimePicker**: `requireBoth` config option - when `false`, the form value is emitted even when only date or time is set (default remains `true`)
- **InlineCalendar**: multi-view navigation - clicking the month/year header cycles through Month → Months (12-month grid) → Year (decade grid)
- **InlineCalendar**: `isPreviousMonthDisabled()` / `isNextMonthDisabled()` - navigation arrows are now disabled when `minDate`/`maxDate` would be exceeded
- **DatePicker / DateTimePicker**: `popupPosition: 'top' | 'bottom' | 'auto'` input is now fully implemented via `getPositions()` helper
- **CalendarUtils**: `generateDecadeGrid(centerYear)` static method for decade-view year grids
- Colorblind-safe weekend indicator: small dot rendered below weekend date numbers via `::after` pseudo-element
- `:focus-visible` outline styles and `:focus:not(:focus-visible) { outline: none }` across all components (mouse clicks no longer show focus rings)
- `prefers-reduced-motion` support - `--chronica-transition`, `--chronica-transition-fast`, `--chronica-transition-slow` all set to `none` when user requests reduced motion
- `prefers-contrast: more` high-contrast variable overrides in both light and dark themes

### Fixed

- **DateRange**: `selectThisWeek()` now respects `config.firstDayOfWeek` (was hardcoded to Sunday)
- **DateRange**: `isInRange()` now uses `>=` / `<=` so start and end dates are included in the range highlight
- **DateTimePicker**: `initializeComponent()` no longer resets value to current date/time on every config change
- **DateTimePicker**: `formatDate()` now uses `locale.dateFormat` string replacement instead of `Intl.DateTimeFormat` (aligns with DatePicker and DateRange)
- **CalendarUtils**: `getDayNames()` no longer mutates the source array (`splice` replaced with immutable `slice`)
- **CalendarUtils**: `createCalendarDate()` now caches `stripTime(date)` to avoid three redundant calls
- **CalendarUtils**: removed duplicate `isSameDay` static method (was identical to `isSameDate`); `isToday` updated to call `isSameDate`
- **CalendarUtils**: removed duplicate instance `formatDate(date, locale: string)` method
- **TimePicker**: `resetToCurrentTime()` now clamps to `minTime`/`maxTime` constraints
- **TimePicker**: `formattedTime` getter now delegates to `ChronicaTimeUtils.formatTime()` instead of duplicating the formatting logic
- **DurationPicker**: `DurationPickerConfig` now extends `ChronicaBaseConfig` instead of `ChronicaCalendarConfig` (removed irrelevant `minDate`, `maxDate`, `disabledDates`)
- **chronica.module.ts**: removed circular import via `../public-api`; now imports `ChronicaDateTimePickerComponent` directly from its component file
- **All popup components**: `backdropClick()` subscription is now cleaned up via `Subject` + `takeUntil` to prevent callbacks firing on destroyed views
- Removed 4 redundant `cdr.detectChanges()` calls from event handlers in `DatePicker` and `DateRange` (Angular handles zone-triggered re-renders automatically)

### Changed

- `InlineCalendar.selectDate(date: any)` parameter type tightened to `ChronicaDate`
- `TimePicker`: unified `format24Hour` / `timeFormat` config duality via `isFormat24Hour` getter; both config keys now work correctly
- Library `package.json` description updated to list all 6 component names

### Documentation

- README: WCAG claim updated from "WCAG 2.1 AA compliant" to "WCAG 2.1 AA targeted" with feature list
- README: Added Angular 20.x to the version compatibility table
- README: Removed inaccurate "Virtual Scrolling" performance claim (time/duration pickers use CSS overflow)
- README: Added "What's New in v1.2.0" section documenting all new features

## [1.1.4] - 2026-04-10

### Fixed

- Updated repository URLs and package configuration
- Bumped version to 1.1.4

## [1.1.0] - 2026-03-01

### Added

- Initial public release with 6 picker components
- 8 color themes (blue, green, purple, red, orange, teal, pink, indigo)
- Light and dark mode support
- 11 built-in locales
- Angular CDK Overlay-based popups
- ControlValueAccessor support for all components
