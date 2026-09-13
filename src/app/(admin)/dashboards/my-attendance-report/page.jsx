import { redirect } from 'next/navigation'

/**
 * `/dashboards/my-attendance-report` -> the My Workspace tab.
 *
 * The 1,615-line page that lived here is now the "My attendance report" section
 * of `?tab=workspace`, over the same self-scoped
 * `attendance-records/my-monthly-report/` endpoint it always called. Kept as a
 * route so bookmarks and the `my-attendance-report` permission feature keep
 * working.
 *
 * A copy of the old page is at `src/legacy/my-attendance-report-page.jsx.bak`.
 */
const MyAttendanceReportRedirect = () => {
  redirect('/dashboards/analytics?tab=workspace')
}

export default MyAttendanceReportRedirect
