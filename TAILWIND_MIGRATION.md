# Tailwind migration continuation

This continuation builds on the Tailwind v4 setup already present in `Flutter_Vue(4).zip`.

## What was completed

- Added a shared Tailwind component layer in `src/assets/tailwind-components.css` for management-page cards, tables, forms, buttons, badges, modals, empty/loading/error states, and old/new comparison accents.
- Kept the existing Tailwind v4 + `@tailwindcss/vite` integration and local Sarabun fonts.
- Converted key user-facing pages to direct Tailwind utility classes:
  - Login
  - User home
  - Curriculum/course/credit-bank presentation pages
  - Course comparison old/new presentation
  - Course detail and short-course detail presentation
  - Pie-chart layout/legend styling
- Converted several management pages/forms to direct Tailwind utility classes:
  - Dashboard
  - User management
  - Course form
  - Component-course assignment form
  - Short-course transfer list/detail
- Added Tailwind utility classes across the remaining management views and modal components so every routed screen participates in the Tailwind design system while preserving complex existing behavior.
- Preserved specialized scoped CSS where it still handles complex page-specific layout, dynamic component colors, print behavior, large pickers, or other interaction-specific styling. It can be removed incrementally later without blocking use of Tailwind now.

## Validation

- `npm run type-check` passes with `vue-tsc --build`.
- `vite build` could not be completed in the Linux sandbox because the uploaded Windows `node_modules` does not include Rolldown's Linux native binding (`@rolldown/binding-linux-x64-gnu`). This is an environment/native-module issue, not a TypeScript error. Run `npm install` and `npm run build` on the Windows development machine.

## No backend changes

This continuation only changes frontend presentation/styling files. Backend APIs, database schema, authentication, authorization, routes/business rules, transfer logic, similarity logic, and report calculations were not redesigned.
