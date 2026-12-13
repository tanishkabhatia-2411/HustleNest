# HustleNest Project Audit

**Audit scope:** Static inspection of the existing React + Vite workspace. No application files were changed, no dependencies were installed, and no build was run. `npm run lint` was run as a read-only check. The report file is the only file created for this task.

## A. Project Overview

HustleNest is a client-side job portal prototype for candidates and recruiters. Its current workflows cover browsing and filtering sample jobs, optionally fetching listings from an external public API, saving jobs, submitting and tracking applications, basic recruiter job posting/status review, profile preferences, theme switching, and a CV form/preview/download flow.

Persistence is browser `localStorage`; there is no project-owned backend, API, database, or real identity provider. The UI's login, signup, and role gates are demonstration behavior, not account security. Most workflows can be exercised locally in one browser, but the project is not ready to handle real accounts or sensitive candidate data.

## B. Technology Stack

| Area | Finding |
| --- | --- |
| UI/runtime | React and React DOM; package-lock resolves both to 19.3.0. `package.json` requests `^19.2.8`. |
| Bundler/dev server | Vite; `package.json` requests `^8.3.0`; React plugin `@vitejs/plugin-react` is `^6.1.1`. |
| Language | JavaScript with JSX and ES modules (`"type": "module"`). No TypeScript source/config is present. `@types/react` and `@types/react-dom` are dev dependencies, but source is JavaScript. |
| Styling | Global CSS in [src/index.css](src/index.css) (variables, reset, light/dark palette, print styles) and component/page styles in [src/App.css](src/App.css), plus substantial inline styles. Inter is imported from Google Fonts at runtime. |
| Routing | `react-router-dom` `^7.18.3`; lockfile resolves React Router 7.18.3. `BrowserRouter` wraps `Routes`/`Route` in [src/main.jsx](src/main.jsx) and [src/App.jsx](src/App.jsx). |
| State | React Context API and local component state; no Redux/Zustand/query library. Persistent data is mostly read/written through [src/utils/storage.js](src/utils/storage.js). |
| PDF | `jspdf` `^4.2.1`, lockfile resolves 4.2.1. Dynamically imported for CV download. |
| Testing | No Jest, Vitest, React Testing Library, Playwright, test files, or test script found. |
| Lint/build | Oxlint (`oxlint` `^1.81.0`, lockfile 1.82.0). Scripts: `dev`, `build`, `lint`, `preview`; there is no test script. |
| Other declared packages | `react`, `react-dom`, `react-router-dom`, `jspdf`; dev packages `@types/react`, `@types/react-dom`, `@vitejs/plugin-react`, `oxlint`, `vite`. No other direct runtime library is declared. |

Configuration inspected: [package.json](package.json), [package-lock.json](package-lock.json), [vite.config.js](vite.config.js), [.oxlintrc.json](.oxlintrc.json), [.gitignore](.gitignore), and [index.html](index.html). Vite config is minimal and only registers the React plugin. No environment file, CI config, Jest/Vitest config, or Vercel/Netlify config was found.

## C. Folder and File Structure

```text
Job_Project/
|-- index.html
|-- package.json
|-- package-lock.json
|-- vite.config.js
|-- .oxlintrc.json
|-- .gitignore
|-- README.md
|-- HUSTLENEST_PROJECT_AUDIT.md       # this report
|-- public/
|   |-- favicon.svg
|   `-- icons.svg
|-- src/
|   |-- main.jsx
|   |-- App.jsx
|   |-- App.css
|   |-- index.css
|   |-- assets/
|   |   |-- hero.png
|   |   |-- react.svg
|   |   `-- vite.svg
|   |-- components/
|   |   |-- ApplicationModal.jsx
|   |   |-- BrandLogoMark.jsx
|   |   |-- Button.jsx
|   |   |-- CVForm.jsx
|   |   |-- CVPreview.jsx
|   |   |-- FilterPanel.jsx
|   |   |-- Footer.jsx
|   |   |-- JobCard.jsx
|   |   |-- Navbar.jsx
|   |   |-- SearchBar.jsx
|   |   |-- StatusBadge.jsx
|   |   |-- ThemeToggle.jsx
|   |   |-- UserMenu.jsx
|   |   `-- forms/FormComponents.jsx
|   |-- context/
|   |   |-- ApplicationsContext.jsx
|   |   |-- AuthContext.jsx
|   |   |-- JobsContext.jsx
|   |   `-- ThemeContext.jsx
|   |-- data/jobs.js
|   |-- hooks/
|   |   |-- useContextHooks.js
|   |   `-- useLocalStorage.js
|   |-- pages/
|   |   |-- Applications.jsx
|   |   |-- GenerateCV.jsx
|   |   |-- Home.jsx
|   |   |-- JobDetails.jsx
|   |   |-- Jobs.jsx
|   |   |-- Login.jsx
|   |   |-- NotFound.jsx
|   |   |-- Profile.jsx
|   |   `-- RecruiterDashboard.jsx
|   |-- services/jobService.js
|   `-- utils/storage.js
|-- dist/                              # present; generated build output, not source
|-- node_modules/                      # present; installed packages
|-- HustleNest Project.pdf             # pre-existing untracked workspace file
`-- HustleNest Job Portal_20260913_232800_0000.pdf
```

There is **no `tests/` directory** in the project source. `dist/` and `node_modules/` were present during inspection and are generated/dependency directories, not maintained source. The listed `HustleNest Project.pdf` was already untracked before this report was created; it was not changed.

Important file responsibilities:

| File/folder | Responsibility |
| --- | --- |
| [src/main.jsx](src/main.jsx) | React root, `StrictMode`, router, and nested Context providers. |
| [src/App.jsx](src/App.jsx) | App shell, route definitions/guards, navbar/footer, global toast and application modal orchestration. |
| [src/context/](src/context) | Shared auth/profile, jobs/bookmarks, applications, and theme state. |
| [src/hooks/useContextHooks.js](src/hooks/useContextHooks.js) | Typed-by-convention context accessors with provider-presence checks. |
| [src/hooks/useLocalStorage.js](src/hooks/useLocalStorage.js) | Generic JSON localStorage hook with a `storage` event listener; no current imports/usages found. |
| [src/utils/storage.js](src/utils/storage.js) | localStorage keys, hydration, data migration, filtering helpers, and job/application/CV/user persistence. |
| [src/data/jobs.js](src/data/jobs.js) | Eight static sample job records. |
| [src/services/jobService.js](src/services/jobService.js) | Public Arbeitnow API fetch, record validation/mapping, and fallback result. |
| [src/pages/](src/pages) | Routed screens, described in section D. |
| [src/components/](src/components) | Shared navigation, cards, buttons, forms, modal, filters, CV rendering, and status UI. |
| [src/components/forms/FormComponents.jsx](src/components/forms/FormComponents.jsx) | Generic form primitives; no usage/import was found. |
| [src/App.css](src/App.css), [src/index.css](src/index.css) | App components/layout/responsive rules; design tokens, resets, theme, print rules. |
| [vite.config.js](vite.config.js) | Minimal Vite config with React plugin only. |
| [.oxlintrc.json](.oxlintrc.json) | Oxlint React/OXC plugins and two configured rules. |
| [README.md](README.md) | Still contains the generic React/Vite template setup text plus a useful demo-auth/storage warning. |

Assets `src/assets/hero.png`, `react.svg`, and `vite.svg` exist but no source usage was found. The favicon is linked from `index.html`; `public/icons.svg` has no source reference found.

## D. Pages and Routes

Routes are declared in [src/App.jsx](src/App.jsx). `BrowserRouter` is configured in [src/main.jsx](src/main.jsx).

| Route | Purpose and rendered components | Access / behavior |
| --- | --- | --- |
| `/` | Home/landing and featured jobs via `Home`, `SearchBar`, `JobCard`, and candidate dashboard when logged in. | Public. Dashboard content is conditional on the local `isLogged` flag. |
| `/jobs` | Job directory, `SearchBar`, `FilterPanel`, `JobCard`; manual live API fetch, loading and error/retry feedback. | Public. Client-side search and filters. |
| `/jobs/:id` | Job information, saved/applied status, links/actions via `JobDetails`. | Public. Unknown id renders an in-page “Job Opportunity Not Found” state, not the global 404. |
| `/applications` | Candidate's locally stored applications, status filters and withdrawal confirmation via `Applications`. | Requires local login and `student` role. |
| `/generate-cv` | CV form/preview, save/edit/delete, jsPDF download and browser print via `GenerateCV`. | Requires local login and `student` role. |
| `/profile` | Candidate profile and job-search preferences via `Profile`. | Requires local login and `student` role. Recruiters are redirected to `/recruiter`. |
| `/recruiter` | Recruiter-owned job list, applicant list/status controls, create-job modal via `RecruiterDashboard`. | Requires local login and `recruiter` role. |
| `/login` | Login/signup tabs and demo-role quick sign-ins via `Login`. | Public. Does not redirect authenticated users away. |
| `*` | `NotFound` page with home/jobs/CV links. | Handles unknown routes. |

`RequireAuth` redirects guests to `/login`. `RequireRole` redirects wrong-role users to `/recruiter` if their local role is recruiter, otherwise `/jobs`. These checks are frontend navigation controls only; they do not secure data or API operations.

Navbar links to candidate/recruiter routes are rendered without role-aware hiding; guarded routes perform the redirect. Footer links that point to anchors such as `#contact`, `#privacy`, and `#terms` have no matching page sections in the inspected app.

## E. Features Currently Working

- Route navigation, unknown-route 404, and client-side role-specific route redirects.
- Sample job listings from [src/data/jobs.js](src/data/jobs.js), card/detail views, text search over title/company/category/skills, and work mode/country/type/category filtering.
- Manual GET fetch of up to 50 Arbeitnow jobs, schema mapping, error message, retry button, and preservation of existing demo/recruiter/previously loaded jobs on fetch failure.
- Browser-local saved-job toggling; jobs, applications, user profile, theme, and CV data are read/written to `localStorage`.
- Application submission form checks name/email/college, creates a record, blocks duplicates per user/job, and increments the associated job applicant count. Candidate can filter by status and withdraw; recruiter can filter to owned jobs/applications and update candidate status.
- Recruiter can create a job and view applications for their own jobs. Basic required-field validation exists.
- Signup form validates name/email/password presence, matching passwords, and country; login rejects empty email/password. Demo quick-login exists for student and recruiter.
- Theme toggle persists the preference and honors system dark preference when no stored choice exists.
- CV fields can be edited and saved per derived user id; saved CV can be reset. jsPDF is dynamically imported and `doc.save()` is called to create a downloadable PDF; print fallback and print CSS exist.
- Responsive rules exist for the navbar/mobile drawer, grid layouts, tables, cards, and forms. The navbar supports Escape to close the drawer and toggles body scroll while open.

## F. Features Partially Working

- **Authentication and accounts:** signup/login are UI-only demo flows. No credential verification, account registry, server session, password storage, or real authorization. Signup does not persist the account as an account record.
- **Recruiter job management:** create/list jobs works locally, but editing and deleting a posted job are absent. Persistence errors from `addNewJob` are not surfaced to the UI.
- **External job data:** only explicitly fetched by a button. Error fallback metadata is returned by the service; the page keeps previously loaded/context jobs instead of replacing them with fallback `INITIAL_JOBS`. No request timeout, cancellation, pagination, or API key/env config exists.
- **Search/filtering:** immediate client-side filtering works, but search does not match location although the Home placeholder suggests it does. No sorting. A non-empty URL search query synchronizes to state, but clearing/removing the query does not reset an existing term because the effect only handles truthy query values.
- **Application management:** UI and storage cover submit/status/withdraw, but all records are one local browser dataset. Client-side checks are not an authorization boundary. Job applicant counts are denormalized and application/job writes are two localStorage writes with best-effort rollback, not an atomic transaction.
- **CV attachment:** the saved CV data can be marked as attached in an application record, but no PDF/file is uploaded or attached. Recruiter view shows a label, not a document viewer/download. A manually entered resume URL is only a link.
- **CV editor:** save, edit, preview, reset, PDF, and print controls exist. During editing, `CVPreview` receives the saved `userCV` rather than the live `CVForm` state, so the “Live Resume Preview” is stale/blank until save. CV persistence helper errors are logged/swallowed while the page still displays success.
- **PDF output:** source calls jsPDF to create and save an actual PDF, rather than merely renaming HTML/print output. The emitted file was not generated or independently opened/validated during this read-only audit. Built-in Helvetica is used with emoji/special glyphs in contact/bullet text, which may render inconsistently.
- **Loading/error UI:** present for the manual jobs fetch and PDF action, but not a shared request-state pattern. Several localStorage write failures are hidden or reported only in console.
- **Dialogs/dropdowns/accessibility:** dialog visuals and interactions exist, but modal focus trapping, focus restoration, `role="dialog"`/`aria-modal`, and Escape dismissal are not implemented consistently. Dropdowns are mostly native controls; the profile dropdown is click-outside only.
- **Responsive layout:** numerous CSS breakpoints exist; however, inline fixed-column grids in recruiter/profile forms do not use the responsive CV grid classes, so narrow-screen fit has not been verified. No browser/device visual test was run.

## G. Features Missing

- Real backend, account persistence, password authentication, secure sessions, role authorization, database, or server-side ownership checks.
- Recruiter job edit/delete controls; application editing; application document upload/storage.
- Sorting, pagination, infinite scroll, and debounced search.
- Automated test setup/suites and CI workflow.
- Route-level lazy loading/Suspense, React.memo, and a deliberate performance measurement/optimization workflow.
- Environment-variable setup and production API configuration.
- Hosting-specific SPA rewrite/deployment configuration for Vercel/Netlify.
- Recruiter reporting/placement analytics beyond simple counts; footer policy/support destinations.

## H. Bugs and Technical Debt

Severity refers to impact if the app were used beyond a local demo.

| Priority | Finding | Evidence / impact |
| --- | --- | --- |
| **High** | Login and role access are forgeable client-side. | [src/pages/Login.jsx](src/pages/Login.jsx) accepts any non-empty password; demo sign-in and signup set `isLogged`/`role` locally. [src/context/AuthContext.jsx](src/context/AuthContext.jsx) persists this object in localStorage. A user can edit browser storage or call client functions; route guards do not protect real data. Do not use for real accounts. |
| **High** | Sensitive data is stored in browser localStorage with no backend boundary. | [src/utils/storage.js](src/utils/storage.js) stores profiles, CV contents, applications, job records, and saved jobs in the same origin's storage. Browser scripts/extensions and users with device access can read/change it; there is no server authorization or encryption. |
| **Medium** | CV live preview is not live while editing. | [src/pages/GenerateCV.jsx](src/pages/GenerateCV.jsx) passes `userCV` to the preview, while edits remain internal state in [src/components/CVForm.jsx](src/components/CVForm.jsx). Initial editing preview is old/empty until save. |
| **Medium** | Saved CV is not actually attached to a job application. | [src/components/ApplicationModal.jsx](src/components/ApplicationModal.jsx) stores CV object and a marker string; there is no upload/blob/PDF URL. Recruiters see only “HustleNest CV”. |
| **Medium** | Search can retain stale state after query removal and does not search location. | [src/pages/Jobs.jsx](src/pages/Jobs.jsx) only copies a truthy `querySearch` from the URL and search matching excludes location/country. |
| **Medium** | Job/applicant persistence is not transactional; some failures still appear successful. | [src/utils/storage.js](src/utils/storage.js) writes job records then applications and attempts rollback. `addNewJob` ignores the boolean from `saveStoredJobs`; CV save/delete helpers also swallow persistence errors, yet callers show success. Quota/blocked storage can yield UI/data mismatch. |
| **Medium** | Application count consistency depends on every mutation using the same browser helpers. | Submit/withdraw adjust `applicantsCount`; removing/changing records outside those helpers or manual localStorage edits can desynchronize counts. No server invariant or reconciliation exists. Status updates do not validate the status value in storage. |
| **Medium** | No backend ownership enforcement for recruiter or candidate data. | Filtering and route-role checks in [src/App.jsx](src/App.jsx) and [src/utils/storage.js](src/utils/storage.js) are client-side only. `updateApplicationStatus` accepts an id/status without owner/role verification at the storage layer. |
| **Medium** | Modal controls are not fully keyboard/screen-reader accessible. | [src/components/ApplicationModal.jsx](src/components/ApplicationModal.jsx) and dashboard/CV modals lack dialog roles, focus management, and Escape handling. Many labels in login/application/recruiter forms are not explicitly associated with input IDs. |
| **Low** | No event-driven cleanup for several transient timers. | Toast/message `setTimeout` calls in [src/App.jsx](src/App.jsx), [src/pages/GenerateCV.jsx](src/pages/GenerateCV.jsx), [src/pages/Profile.jsx](src/pages/Profile.jsx), and [src/pages/RecruiterDashboard.jsx](src/pages/RecruiterDashboard.jsx) can overlap or outlive the displayed message. |
| **Low** | Unused source utilities/assets and lint warnings. | No usage found for `useLocalStorage`, `FormComponents`, `hero.png`, Vite/React SVGs, `USERS_LIST`, and some local variables. See lint results below. |
| **Low** | CSS has empty rulesets. | Workspace diagnostics report empty `.no-print` and `.brand-logo span:last-child` rules in [src/App.css](src/App.css). The latter is a no-op mobile rule; small-screen hiding is defined separately at 375px. |
| **Low** | Sample/API dates are static and already past relative to the audit date (2026-12-13). | Sample data in [src/data/jobs.js](src/data/jobs.js) has September/October 2026 deadlines, and [src/services/jobService.js](src/services/jobService.js) assigns API jobs a fixed 2026-10-31 deadline. No expiry filtering exists. |

Static checks: `npm run lint` reported **14 warnings** (unused locals/parameters, context/component export Fast Refresh warnings, and setState-in-effect warnings); no lint errors were shown. The editor diagnostics provider reported **2 CSS empty-ruleset errors**. No build was run because it writes generated output under `dist/`; no test command exists to run.

## I. PE-II Syllabus Coverage

| Syllabus item | Classification | Evidence |
| --- | --- | --- |
| Modal | Partially implemented | Application, recruiter job creation, and CV-reset dialogs exist; keyboard/focus/dialog semantics are incomplete. |
| Tabs | Partially implemented | Login/signup switch and application status filters work as buttons; no tab roles/keyboard tab pattern. |
| Dropdowns | Fully implemented | Native country/type/category/work-mode/status selects and user dropdown exist. |
| Toast notifications | Fully implemented | App-level and CV-local transient messages with live-region announcements; no queued notification system. |
| Search | Partially implemented | Client-side title/company/category/skills search; no location matching, URL reset edge, or debounce. |
| Filtering | Fully implemented | Client-side work mode, type, country, category; status filter for candidate applications. |
| Sorting | Not implemented | No sort state/control/operation found. |
| Form validation | Partially implemented | Signup, application, and recruiter create-job validation; CV/profile validation is minimal/incomplete. |
| REST API fetching | Partially implemented | `fetch` GET to Arbeitnow, up to 50 mapped records; manual trigger only and no pagination/timeout/cancellation. |
| Loading states | Partially implemented | Manual jobs fetch and PDF generation only; no consistent loading state across workflows. |
| Retry | Partially implemented | Jobs page has a manual retry button after fetch failure. |
| Error handling | Partially implemented | API errors and selected save/apply errors shown; some localStorage failures are only logged or silently treated as success. |
| Pagination | Not implemented | No page state, page controls, or server paging found. |
| Infinite scrolling | Not implemented | No observer or scroll-based loading found. |
| Debouncing | Not implemented | Search updates on each keystroke. |
| CRUD workflows | Partially implemented | Create jobs, submit/withdraw applications, change application status, and save/delete CV; recruiter job edit/delete absent. |
| Third-party API integration | Partially implemented | One public job-board integration (Arbeitnow); no integration tests, environment config, or secondary provider. |
| Jest | Not implemented | Not declared/configured. |
| React Testing Library | Not implemented | Not declared/configured. |
| Unit testing | Not implemented | No test files or test runner script found. |
| Integration testing | Not implemented | No test setup found. |
| UI testing | Not implemented | No browser/UI test tooling found. |
| React.memo | Not implemented | No usage found. |
| useMemo | Partially implemented | Used for job query parsing/filter results in [src/pages/Jobs.jsx](src/pages/Jobs.jsx). |
| useCallback | Partially implemented | Used for selected context/App callbacks; not a broad component memoization strategy. |
| Lazy loading | Partially implemented | `jspdf` is dynamically imported on download; pages are not lazy-loaded. |
| Suspense | Not implemented | No `Suspense` boundary found. |
| Code splitting | Partially implemented | Dynamic jsPDF import permits a separate chunk; route/page splitting is absent. |
| Performance optimization | Partially implemented | A few `useMemo`/`useCallback` uses; no measurement, React.memo, list virtualization, or large-data strategy. |
| Environment variables | Not implemented | No `.env*`, `import.meta.env`, or process env usage found. |
| Production configuration | Partially implemented | Vite build/preview scripts exist; config is minimal with no production-specific API/base/error settings. |
| Build workflow | Fully implemented | `npm run build` invokes `vite build`; it was not run in this read-only audit. |
| Vercel/Netlify deployment readiness | Partially implemented | Static Vite output can be hosted, but hosting config/SPA fallback rules and production backend/API configuration are absent. |

## J. Recommended Implementation Roadmap

1. **Establish real identity and backend authorization before handling real users.** Add server-side authentication, role/ownership checks, password hashing/provider integration, and server persistence; remove the assumption that local role state is trusted.
2. **Define backend data contracts and persistence invariants.** Move job/application/CV storage server-side, validate status transitions, make application creation/withdrawal and applicant counts transactional, and define ownership rules.
3. **Complete job and application workflows.** Add recruiter job edit/archive/delete, actual applicant CV file/link access with consent, duplicate handling, and clear save/API failure states.
4. **Fix existing front-end correctness gaps.** Connect CV form state to preview, make query search state bidirectional, include location in search if intended, wire the no-CV continuation button, and report persistence errors.
5. **Improve accessibility and responsive verification.** Add semantic dialog/tab/menu patterns, keyboard focus handling, associated labels, visible focus states, and test recruiter/profile forms at narrow widths.
6. **Add automated verification and production workflow.** Introduce unit/integration/UI tests, CI lint/test/build gates, environment configuration, hosting SPA fallback, and runtime monitoring/error reporting.
7. **Add scale and syllabus enhancements where justified.** Sorting, pagination/infinite scroll, debounced search, and route splitting should follow measured dataset/performance needs; keep the current local data approach only for demos.

## K. Important Files to Modify by Feature

| Feature | Likely files |
| --- | --- |
| Real auth, sessions, role authorization | [src/pages/Login.jsx](src/pages/Login.jsx), [src/context/AuthContext.jsx](src/context/AuthContext.jsx), [src/App.jsx](src/App.jsx), [src/utils/storage.js](src/utils/storage.js), plus new API/client and backend files. |
| API-backed jobs and recruiter CRUD | [src/pages/RecruiterDashboard.jsx](src/pages/RecruiterDashboard.jsx), [src/context/JobsContext.jsx](src/context/JobsContext.jsx), [src/services/jobService.js](src/services/jobService.js), [src/utils/storage.js](src/utils/storage.js), [src/App.jsx](src/App.jsx). |
| Search/sort/pagination | [src/pages/Jobs.jsx](src/pages/Jobs.jsx), [src/components/SearchBar.jsx](src/components/SearchBar.jsx), [src/components/FilterPanel.jsx](src/components/FilterPanel.jsx), and potentially [src/services/jobService.js](src/services/jobService.js). |
| Application lifecycle and real CV attachment | [src/components/ApplicationModal.jsx](src/components/ApplicationModal.jsx), [src/pages/Applications.jsx](src/pages/Applications.jsx), [src/pages/RecruiterDashboard.jsx](src/pages/RecruiterDashboard.jsx), [src/context/ApplicationsContext.jsx](src/context/ApplicationsContext.jsx), [src/utils/storage.js](src/utils/storage.js). |
| CV live preview and reliable persistence/PDF | [src/pages/GenerateCV.jsx](src/pages/GenerateCV.jsx), [src/components/CVForm.jsx](src/components/CVForm.jsx), [src/components/CVPreview.jsx](src/components/CVPreview.jsx), [src/utils/storage.js](src/utils/storage.js). |
| Accessibility/responsive behavior | [src/components/ApplicationModal.jsx](src/components/ApplicationModal.jsx), [src/components/Navbar.jsx](src/components/Navbar.jsx), [src/components/UserMenu.jsx](src/components/UserMenu.jsx), [src/pages/RecruiterDashboard.jsx](src/pages/RecruiterDashboard.jsx), [src/pages/Profile.jsx](src/pages/Profile.jsx), [src/App.css](src/App.css), [src/index.css](src/index.css). |
| Tests/CI/deployment | [package.json](package.json), new test/config/workflow files, [vite.config.js](vite.config.js), and deployment provider config. |

## L. Commands

From the project root (dependencies are already present in this workspace):

```bash
npm run dev       # start the Vite development server
npm run lint      # run Oxlint
npm run build     # create production output in dist/
npm run preview   # serve the existing production build locally
```

There is no test command or test runner configured. `npm run preview` requires a prior successful `npm run build`. The audit ran `npm run lint` only; no install or build was run. The project requires a compatible Node runtime for its locked Vite/Oxlint toolchain; the package metadata should be checked for the exact engine constraints when preparing a deployment environment.
