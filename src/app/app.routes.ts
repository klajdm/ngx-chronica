import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('../app/features/main/main.component').then((m) => m.MainComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        // Homepage/Introduction
        loadComponent: () =>
          import('../app/features/main/introduction/introduction.component').then(
            (m) => m.IntroductionComponent
          ),
        title: 'Introduction - ngx-chronica',
        data: {
          description:
            'ngx-chronica is an Angular date and time component library: datepicker, date range, time picker, datetime picker, duration picker and inline calendar with themes, dark mode and 13 locales.',
        },
      },
      {
        path: 'start',
        loadComponent: () =>
          import('./features/main/getting-started/getting-started.component').then(
            (m) => m.GettingStartedComponent
          ),
        title: 'Getting Started - ngx-chronica',
        data: {
          description:
            'Install ngx-chronica with npm, yarn or pnpm and add your first Angular datepicker, time picker, date range or duration picker in a few minutes.',
        },
      },
      {
        path: 'documentation',
        loadComponent: () =>
          import('./features/main/documentation/documentation.component').then(
            (m) => m.DocumentationComponent
          ),
        title: 'Documentation - ngx-chronica',
        data: {
          description:
            'Complete ngx-chronica reference: features, display modes, component inputs and outputs, configuration interfaces and TypeScript types.',
        },
      },
      {
        path: 'styling-guide',
        loadComponent: () =>
          import('./features/main/styling-guide/styling-guide.component').then(
            (m) => m.StylingGuideComponent
          ),
        title: 'Styling Guide - ngx-chronica',
        data: {
          description:
            'Theme ngx-chronica with 8 accent colors, light and dark mode, CSS custom properties and the Angular Material theme bridge.',
        },
      },
      {
        path: 'components/datepicker',
        loadComponent: () =>
          import('./features/main/datepicker-demo/datepicker-demo.component').then(
            (m) => m.DatepickerDemoComponent
          ),
        title: 'Datepicker - ngx-chronica',
        data: {
          description:
            'Angular datepicker with popup calendar: default input, custom trigger, date restrictions, forms integration, themes and accessibility. Live demos and code.',
        },
      },
      {
        path: 'components/date-range',
        loadComponent: () =>
          import('./features/main/date-range-demo/date-range-demo.component').then(
            (m) => m.DateRangeDemoComponent
          ),
        title: 'Date Range - ngx-chronica',
        data: {
          description:
            'Angular date range picker with presets, min/max restrictions, disabled dates and forms integration. Live demos and code.',
        },
      },
      {
        path: 'components/time-picker',
        loadComponent: () =>
          import('./features/main/time-picker-demo/time-picker-demo.component').then(
            (m) => m.TimePickerDemoComponent
          ),
        title: 'Time Picker - ngx-chronica',
        data: {
          description:
            'Angular time picker with 12 and 24 hour formats, seconds, steps and min/max limits. Live demos and code.',
        },
      },
      {
        path: 'components/datetime-picker',
        loadComponent: () =>
          import('./features/main/datetime-picker-demo/datetime-picker-demo.component').then(
            (m) => m.DateTimePickerDemoComponent
          ),
        title: 'DateTime Picker - ngx-chronica',
        data: {
          description:
            'Angular datetime picker combining date and time in one control, with separate-input mode and forms integration. Live demos and code.',
        },
      },
      {
        path: 'components/duration-picker',
        loadComponent: () =>
          import('./features/main/duration-picker-demo/duration-picker-demo.component').then(
            (m) => m.DurationPickerDemoComponent
          ),
        title: 'Duration Picker - ngx-chronica',
        data: {
          description:
            'Angular duration picker for hours, minutes and seconds with presets, limits and localized labels. Live demos and code.',
        },
      },
      {
        path: 'components/inline-calendar',
        loadComponent: () =>
          import('./features/main/inline-calendar-demo/inline-calendar-demo.component').then(
            (m) => m.InlineCalendarDemoComponent
          ),
        title: 'Inline Calendar - ngx-chronica',
        data: {
          description:
            'Always-visible Angular inline calendar with month, months and year views, restrictions and themes. Live demos and code.',
        },
      },
      {
        path: 'components/locales',
        loadComponent: () =>
          import('./features/main/locales-demo/locales-demo.component').then(
            (m) => m.LocalesDemoComponent
          ),
        title: 'Locales / i18n - ngx-chronica',
        data: {
          description:
            '13 built-in locales for ngx-chronica with localized month and day names, date formats and week start, plus custom locale support.',
        },
      },
      {
        path: 'development/contributing',
        loadComponent: () =>
          import('./features/main/contributing/contributing.component').then(
            (m) => m.ContributingComponent
          ),
        title: 'Contributing - ngx-chronica',
        data: {
          description:
            'How to contribute to ngx-chronica: set up the project, run tests, follow the commit conventions and open a pull request.',
        },
      },
      {
        path: 'development/code-of-conduct',
        loadComponent: () =>
          import('./features/main/code-of-conduct/code-of-conduct.component').then(
            (m) => m.CodeOfConductComponent
          ),
        title: 'Code of Conduct - ngx-chronica',
        data: { description: 'The code of conduct for the ngx-chronica community.' },
      },
      {
        path: 'changelog',
        loadComponent: () =>
          import('./features/main/changelog/changelog.component').then((m) => m.ChangelogComponent),
        title: 'Changelog - ngx-chronica',
        data: {
          description:
            'Every notable change to ngx-chronica, release by release: fixes, new features and breaking changes.',
        },
      },
      {
        path: 'license',
        loadComponent: () =>
          import('./features/main/license/license.component').then((m) => m.LicenseComponent),
        title: 'License - ngx-chronica',
        data: { description: 'ngx-chronica is released under the MIT License.' },
      },
    ],
  },
  {
    path: '**',
    loadComponent: () =>
      import('../app/features/not-found/not-found.component').then((m) => m.NotFoundComponent),
    title: 'Page not found - ngx-chronica',
  },
];
