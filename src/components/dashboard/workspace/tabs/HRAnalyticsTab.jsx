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
import OutOfOfficeBand from '../hr/OutOfOfficeBand'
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
 * ## The order, which is the design
 *
 *   1. `HRHeaderBar`      — who you are, how many people are in view, every
 *                            report you may download, where to go
 *   2. `InsightPanel`     — what the figures below mean, and where they head
 *   3. `KpiRail`          — twelve numbers in three groups, every one of them a
 *                            link or a drill-down
 *   4. `AttendanceBand`   — the trend and its projection, the two dials and the
 *                            day mix, then which weekday, which group and which
 *                            person is carrying the shortfall
 *   5. `OutOfOfficeBand`  — who is not in today: on leave, applied for leave
 *                            (approve or reject it here), or marked absent
 *   6. `ActionCenterBand` — the rest of the workforce approvals, and the queues
 *   7. `WorkforceBand`    — headcount over time and who the workforce is
 *   8. `PayrollStrip`, `DataQualityBand`, `HierarchyBoard` — cost, gaps, structure
 *
 * Attendance and "not in today" hold the two positions above the fold because
 * they are what this page is opened for daily; headcount composition and the org
 * chart are what it is opened for monthly, and they are further down accordingly.
 *
 * The insight panel sits ABOVE the numbers deliberately. A reader who opens this
 * page wants the finding, not the dataset; the charts underneath are how they
 * check it.
 *
 * ## Layout
 *
 * Nothing on this page is a full-width chart any more. Every frame is at most
 * eight of twelve columns and most are a third, which is what let the band count
 * grow from six to eight while the page itself got shorter. The two exceptions
 * are strips of tiles rather than charts -- a KPI rail and a payroll summary --
 * where full width is what stops the tiles becoming unreadably narrow.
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
 * through a filter change. An approval taken on this page refreshes the same way
 * (`useInlineApproval`), so clearing a leave request no longer rebuilds the
 * section it was in.
 */
const HRAnalyticsTab = ({ tab, filters, queryParams, tabs, scope, user, approvals }) => {
  const widgets = useWidgetMap(tab)
  const hr = useHRData(widgets, queryParams)
  const comparison = useHRComparison(widgets, queryParams)

  // The button, not the poll: `refresh=true` asks each provider to bypass its
  // own server-side cache and recompute. Dropping the client cache alone would
  // re-fetch the same cached answer and look like nothing happened.
  //
  // This is the one place a hard `invalidateDashboard` is still right: the
  // reader has explicitly asked for every figure to be recomputed, so showing
  // them the stale ones while it happens would answer a different question than
  // the one they pressed the button to ask.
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
        filters={filters}
      />

      <AttendanceBand
        widgets={widgets}
        queryParams={queryParams}
        filters={filters}
        attendance={hr.attendance}
      />

      {widgets['hr.leave_summary'] && (
        <OutOfOfficeBand
          leave={hr.leave}
          filters={filters}
          widget={widgets['hr.leave_summary']}
        />
      )}

      <ActionCenterBand
        approvals={approvals}
        filters={filters}
        leave={hr.leave}
        dataQuality={hr.dataQuality}
      />

      <WorkforceBand
        widgets={widgets}
        queryParams={queryParams}
        filters={filters}
      />

      {/* Cost and gaps side by side. Both are "things to go and fix" rather than
          analysis, and neither is a chart, so they read as one closing band
          instead of two full-width rows at the bottom of a long page. */}
      <Row className="g-3 mb-3">
        <Col xs={12} xl={7}>
          <PayrollStrip tabs={tabs} queryParams={queryParams} filters={filters} />
        </Col>
        {widgets['hr.data_quality'] && (
          <Col xs={12} xl={5}>
            <DataQualityBand
              dataQuality={hr.dataQuality}
              filters={filters}
              widget={widgets['hr.data_quality']}
            />
          </Col>
        )}
      </Row>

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
