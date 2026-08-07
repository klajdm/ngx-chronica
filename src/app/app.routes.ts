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
        title: 'Introduction | ngx-chronica',
      },
      {
        path: 'start',
        loadComponent: () =>
          import('./features/main/getting-started/getting-started.component').then(
            (m) => m.GettingStartedComponent
          ),
        title: 'Getting Started | ngx-chronica',
      },
      {
        path: 'documentation',
        loadComponent: () =>
          import('./features/main/documentation/documentation.component').then(
            (m) => m.DocumentationComponent
          ),
        title: 'Documentation | ngx-chronica',
      },
      {
        path: 'styling-guide',
        loadComponent: () =>
          import('./features/main/styling-guide/styling-guide.component').then(
            (m) => m.StylingGuideComponent
          ),
        title: 'Styling Guide | ngx-chronica',
      },
      {
        path: 'components/datepicker',
        loadComponent: () =>
          import('./features/main/datepicker-demo/datepicker-demo.component').then(
            (m) => m.DatepickerDemoComponent
          ),
        title: 'Datepicker | ngx-chronica',
      },
      {
        path: 'components/date-range',
        loadComponent: () =>
          import('./features/main/date-range-demo/date-range-demo.component').then(
            (m) => m.DateRangeDemoComponent
          ),
        title: 'Date Range | ngx-chronica',
      },
      {
        path: 'components/time-picker',
        loadComponent: () =>
          import('./features/main/time-picker-demo/time-picker-demo.component').then(
            (m) => m.TimePickerDemoComponent
          ),
        title: 'Time Picker | ngx-chronica',
      },
      {
        path: 'components/datetime-picker',
        loadComponent: () =>
          import('./features/main/datetime-picker-demo/datetime-picker-demo.component').then(
            (m) => m.DateTimePickerDemoComponent
          ),
        title: 'DateTime Picker | ngx-chronica',
      },
      {
        path: 'components/duration-picker',
        loadComponent: () =>
          import('./features/main/duration-picker-demo/duration-picker-demo.component').then(
            (m) => m.DurationPickerDemoComponent
          ),
        title: 'Duration Picker | ngx-chronica',
      },
      {
        path: 'components/inline-calendar',
        loadComponent: () =>
          import('./features/main/inline-calendar-demo/inline-calendar-demo.component').then(
            (m) => m.InlineCalendarDemoComponent
          ),
        title: 'Inline Calendar | ngx-chronica',
      },
      {
        path: 'components/locales',
        loadComponent: () =>
          import('./features/main/locales-demo/locales-demo.component').then(
            (m) => m.LocalesDemoComponent
          ),
        title: 'Locales / i18n | ngx-chronica',
      },
      {
        path: 'development/contributing',
        loadComponent: () =>
          import('./features/main/contributing/contributing.component').then(
            (m) => m.ContributingComponent
          ),
        title: 'Contributing | ngx-chronica',
      },
      {
        path: 'development/code-of-conduct',
        loadComponent: () =>
          import('./features/main/code-of-conduct/code-of-conduct.component').then(
            (m) => m.CodeOfConductComponent
          ),
        title: 'Code of Conduct | ngx-chronica',
      },
      {
        path: 'license',
        loadComponent: () =>
          import('./features/main/license/license.component').then((m) => m.LicenseComponent),
        title: 'License | ngx-chronica',
      },
    ],
  },
  {
    path: '**',
    loadComponent: () =>
      import('../app/features/not-found/not-found.component').then((m) => m.NotFoundComponent),
    title: 'Page not found | ngx-chronica',
  },
];
