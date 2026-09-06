'use client'

import { useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import CollapsibleDashboardSection from '@/components/dashboard/CollapsibleDashboardSection'
import { invalidateDashboard } from '@/hooks/useDashboardQuery'
import ActionCenterBand from '../hr/ActionCenterBand'
import AttendanceBand from '../hr/AttendanceBand'
import DataQualityBand from '../hr/DataQualityBand'
import HRHeaderBar from '../hr/HRHeaderBar'
import InsightPanel from '../hr/InsightPanel'
import KpiRail from '../hr/KpiRail'
import LeaveBand from '../hr/LeaveBand'
import PayrollStrip from '../hr/PayrollStrip'
import WorkforceBand from '../hr/WorkforceBand'
import { useHRComparison, useHRData, useWidgetMap } from '../hr/useHRData'
import HierarchyBoard from './HierarchyBoard'

/**
 * HR Analytics — the workforce command centre.
 *
 * An orchestrator and nothing else. It resolves which widgets the manifest
 * granted, fetches the shared bundle, and lays the bands out; every figure,
 * chart and projection is built inside the band that shows it.
 *
 * ## What changed, and why the page needed rebuilding rather than restyling
 *
 * The version this replaces drew nine panels and answered only "what is it now":
 * no period control at all (every figure was silently "this month", with no way
 * to change it and nothing on screen saying so), no trend chart despite
 * `hr.attendance_series` being permitted and provider-backed since the workspace
 * was built, and three payload sections — `headcount.by_status`,
 * `leave.by_type`, `leave.by_department` — arriving on the wire and being thrown
 * away. Nothing compared anything to anything.
 *
 * ## The order, which is the design
 *
 *   1. `HRHeaderBar`      — greeting, every report you may download, where to go
 *   2. `InsightPanel`     — what the figures below mean, and where they head
 *   3. `KpiRail`          — the numbers, each against the same number last period
 *   4. `AttendanceBand`   — attendance stats: trend, projection, composition, worst groups
 *   5. `ActionCenterBand` — leave and people approvals, cleared in place
 *   6. `LeaveBand`        — who is off, what they are taking, where the gaps are
 *   7. `WorkforceBand`    — headcount over time and who the workforce is
 *   8. `PayrollStrip`, `DataQualityBand`, `HierarchyBoard` — cost, gaps, structure
 *
 * Attendance and leave hold the two positions above the fold because they are
 * what this page is opened for daily; headcount composition and the org chart
 * are what it is opened for monthly, and they are further down accordingly.
 *
 * The insight panel sits ABOVE the numbers deliberately. A reader who opens this
 * page wants the finding, not the dataset; the charts underneath are how they
 * check it.
 *
 * ## Permissions
 *
 * Every band renders only if the manifest named its widget. There is no
 * permission check in this file, or in any band, that could disagree with the
 * one the server already made — a widget the caller may not see is not in
 * `tab.widgets` at all, so its query never runs and its band never mounts. The
 * two exceptions are documented where they are: `HRQuickLinks` checks other
 * modules' menu features, which the manifest knows nothing about, and
 * `PayrollStrip` reads the presence of the payroll TAB, which is itself the
 * server's answer.
 *
 * ## Refreshing
 *
 * Nothing here polls. Each query asks `useDashboardQuery` to, at the interval the
 * manifest supplies for its widget, and a background refresh swaps values in
 * place rather than blanking a band — every band holds its last good answer
 * through a filter change.
 */
const HRAnalyticsTab = ({ tab, filters, queryParams, tabs, scope, user, approvals }) => {
  const widgets = useWidgetMap(tab)
  const hr = useHRData(widgets, queryParams)
  const comparison = useHRComparison(widgets, queryParams)

  // The button, not the poll: `refresh=true` asks each provider to bypass its
  // own server-side cache and recompute. Dropping the client cache alone would
  // re-fetch the same cached answer and look like nothing happened.
  const refreshAll = useCallback(() => {
    invalidateDashboard('/api/dashboard/hr/')
    Object.values(hr).forEach((query) => query.refresh?.())
  }, [hr])

  const anyRefreshing = Object.values(hr).some((query) => query.isRefreshing)

  return (
    <>
      <HRHeaderBar
        tab={tab}
        filters={filters}
        user={user}
        headcount={hr.workforce.data?.headcount?.employed}
        refreshing={anyRefreshing}
        onRefresh={refreshAll}
      />

      <InsightPanel hr={hr} comparison={comparison} />

      <KpiRail
        workforce={hr.workforce}
        attendance={hr.attendance}
        leave={hr.leave}
        comparison={comparison}
      />

      <AttendanceBand
        widgets={widgets}
        queryParams={queryParams}
        filters={filters}
        attendance={hr.attendance}
      />

      <ActionCenterBand
        approvals={approvals}
        filters={filters}
        leave={hr.leave}
        dataQuality={hr.dataQuality}
      />

      {widgets['hr.leave_summary'] && (
        <LeaveBand
          leave={hr.leave}
          filters={filters}
          widget={widgets['hr.leave_summary']}
        />
      )}

      <WorkforceBand
        widgets={widgets}
        queryParams={queryParams}
        filters={filters}
      />

      <PayrollStrip tabs={tabs} queryParams={queryParams} filters={filters} />

      {widgets['hr.data_quality'] && (
        <Row className="g-3 mb-3">
          <Col xs={12}>
            <DataQualityBand
              dataQuality={hr.dataQuality}
              filters={filters}
              widget={widgets['hr.data_quality']}
            />
          </Col>
        </Row>
      )}

      {/* Collapsed by default, and remembered. The org chart is the single
          tallest thing on this page and the least often the reason somebody
          opened it — it took a screen of its own before anybody had scrolled
          to it deliberately. */}
      {widgets['hr.hierarchy'] && (
        <CollapsibleDashboardSection
          title="Reporting structure"
          subtitle="Who reports to whom, across the selected scope"
          icon="solar:hierarchy-square-broken"
          iconVariant="primary"
          storageKey="hr-analytics-hierarchy"
          defaultOpen={false}>
          <HierarchyBoard
            filters={filters}
            queryParams={queryParams}
            scope={scope}
            widget={widgets['hr.hierarchy']}
          />
        </CollapsibleDashboardSection>
      )}
    </>
  )
}

export default HRAnalyticsTab
