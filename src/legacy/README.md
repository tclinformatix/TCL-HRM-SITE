# Superseded dashboard pages

Kept as `.bak` files, outside `src/app/`, so Next.js does not route them and the
bundler does not compile them. This directory is **not** a second dashboard: it
is a copy of what was replaced, held until the replacement has been signed off,
because this project is not under version control and a delete would be final.

| File | Replaced by | Remove when |
|---|---|---|
| `employee-dashboard-page.jsx.bak` | `/dashboards/analytics` — the My Workspace tab of the analytics workspace | once the workspace has been used for a release |
| `utils-dashboardApi.js.bak` | nothing — it had no importers | once the workspace has been used for a release |
| `hr-dashboard-page.jsx.bak` | the HR Analytics tab; `/dashboards/hr-dashboard` is now a redirect into it | once the workspace has been used for a release |
| `my-attendance-report-page.jsx.bak` | the My Workspace tab's "My attendance report" section; `/dashboards/my-attendance-report` is now a redirect into it | once the workspace has been used for a release |

Nothing imports from here. If something does, that is a bug.

`utils-dashboardApi.js.bak` was `src/utils/dashboardApi.js`. Verified unused:
every `dashboardApi` import in the app resolves to
`src/app/(admin)/planning-forecasting/analytics/utils/dashboardApi.js`, a
different module. It was the last caller of the dashboard's
`employee-hierarchy-tree/` endpoint, whose unbounded per-node recursion the
workspace's org graph replaces.

## Why these four are still here after Phase 12

Phase 12 retired the routes, not the files. The two remaining pages were
replaced tab for tab and their old routes now redirect, but a delete in a
repository with no version control cannot be undone -- so the copies stay until
the workspace has run for a release and somebody says they are not needed.

`hr-dashboard-page.jsx.bak` also carried ~160 lines of commented-out duplicate
fetchers and the four `detailed_url` blocks that read a leaked loop variable
(`_.pk` rather than `approval.pk`). Neither survives into the workspace: the
Approval Center builds relative deep links from the workflow descriptor.
