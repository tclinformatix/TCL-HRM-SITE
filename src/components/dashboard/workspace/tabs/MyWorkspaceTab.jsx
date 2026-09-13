'use client'

import { useCallback, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Col, Row } from 'react-bootstrap'
import useDashboardQuery, { revalidateDashboard } from '@/hooks/useDashboardQuery'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import CreateLeaveRequestModal
  from '@/app/(admin)/leave-management/my-leave-requests/modals/CreateLeaveRequestModal'
import myLeaveRequestApi
  from '@/app/(admin)/leave-management/my-leave-requests/utils/myLeaveRequestApi'
import CreateMyRegularizationRequestModal
  from '@/app/(admin)/attendance/my-regularization-request/modals/CreateMyRegularizationRequestModal'
import { myRegularizationRequestApi }
  from '@/app/(admin)/attendance/my-regularization-request/utils/myRegularizationRequestApi'
import ApprovalCenterPanel from '../ApprovalCenterPanel'
import WidgetBoundary from '../WidgetBoundary'
import AttendanceSection from '../me/AttendanceSection'
import CompactCalendar from '../me/CompactCalendar'
import LeaveSection from '../me/LeaveSection'
import MyRequestsSection from '../me/MyRequestsSection'
import PaySection from '../me/PaySection'
import ReportingLineCard from '../me/ReportingLineCard'
import WelcomeCard from '../me/WelcomeCard'
import useRangeFilter from '../useRangeFilter'

/**
 * My Workspace — the employee's own page.
 *
 * An orchestrator and nothing else: it resolves which widgets the manifest
 * granted, owns the two forms that can be opened from anywhere on the tab, and
 * lays the sections out. **Every section fetches its own data**, which is the
 * important structural difference from the version this replaces — that one put
 * four numbers behind a single `me.summary` call and a boundary around the whole
 * strip, so a slow payroll query blanked the attendance tiles beside it.
 *
 * ## Which sections appear
 *
 * The manifest decides, not this file. A widget the caller is not entitled to is
 * not named in the response at all, so a section whose widget is absent simply
 * does not render — there is no permission check here that could disagree with
 * the one the backend already made. `useModulePermissions` is used only for the
 * two *actions* (apply for leave, request a regularization), because those post
 * to another module's endpoint and are gated by that module's own feature.
 *
 * ## Refreshing
 *
 * Nothing here polls; each section asks `useDashboardQuery` to, using the
 * interval the manifest supplies for its widget. A background refresh swaps
 * values in place and shows a small spinner in the section header — it never
 * blanks content, because `isLoading` is only true on the very first paint.
 * After a form is submitted the affected caches are REVALIDATED rather than
 * dropped, so the calendar and the requests list correct themselves in place:
 * they keep their current content, show the refresh hint, and swap in the new
 * answer when it lands. Dropping them -- which is what this used to do -- blanked
 * every section sharing the prefix and rebuilt it from a spinner, which is why
 * submitting one form felt like reloading the page.
 */

const LEAVE_FEATURE = 'my-leave-requests'
const REGULARIZATION_FEATURE = 'attendance-regularization-request'
const ATTENDANCE_REPORT_FEATURE = 'my-attendance-report'
const CREATE_ONLY = ['create']
const VIEW_ONLY = ['view']

const MyWorkspaceTab = ({ tab, filters, approvals }) => {
  const router = useRouter()
  const range = useRangeFilter('month')

  const widgets = useMemo(
    () => Object.fromEntries((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )

  // Only the two write actions need a client-side check. Everything readable is
  // already decided by the manifest.
  const { can: leaveCan } = useModulePermissions(LEAVE_FEATURE, CREATE_ONLY)
  const { can: regularizationCan } = useModulePermissions(REGULARIZATION_FEATURE, CREATE_ONLY)
  // The report download carries its own feature, and `view` is what the endpoint
  // itself checks -- so the button appears exactly when the download would work.
  const { can: reportCan } = useModulePermissions(ATTENDANCE_REPORT_FEATURE, VIEW_ONLY)

  const summary = useDashboardQuery({
    endpoint: widgets['me.summary']?.endpoint || '/api/dashboard/me/summary/',
    params: { date_from: range.from, date_to: range.to },
    enabled: Boolean(widgets['me.summary']),
    refreshSeconds: widgets['me.summary']?.refresh_seconds || 120,
    refreshOnFocus: true,
  })

  const leaveModal = useModal()
  const regularizationModal = useModal()
  const [seedDate, setSeedDate] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formErrors, setFormErrors] = useState({})

  const companyId = filters?.company || ''
  // `me.summary` already knows the caller's company, so the modals' company
  // selector is seeded from it rather than from a second lookup.
  const companies = useMemo(() => {
    const name = summary.data?.employee?.company
    return name && companyId ? [{ id: companyId, name }] : []
  }, [summary.data, companyId])

  const openLeave = useCallback((date = '') => {
    setSeedDate(date || '')
    setFormErrors({})
    leaveModal.show()
  }, [leaveModal])

  const openRegularization = useCallback((date = '') => {
    setSeedDate(date || '')
    regularizationModal.show()
  }, [regularizationModal])

  const submitLeave = useCallback(async (payload) => {
    setSubmitting(true)
    setFormErrors({})
    try {
      const response = await myLeaveRequestApi.create(payload)
      showToast('Leave request submitted.', 'success')
      leaveModal.hide()
      // The new request changes three things on this page at once: the balance
      // section, the calendar's month and the outstanding-requests list.
      // REVALIDATE rather than invalidate: dropping the entries made all three
      // lose their data in the same tick and fall back to spinners, so
      // submitting one leave request rebuilt most of the page. This refetches
      // them in the background with their current content still on screen.
      revalidateDashboard('/api/dashboard/me/')
      const id = response?.id || response?.data?.id || response?.leave_request_id || response?.pk
      if (id) router.push(`/leave-management/my-leave-requests/${id}`)
    } catch (error) {
      showToast(error?.message || 'The leave request could not be submitted.', 'danger')
      // `handleApiError` re-throws a 400 validation map as a JSON string, which
      // is the convention the module pages read too.
      try {
        const parsed = JSON.parse(error.message)
        if (parsed && typeof parsed === 'object') setFormErrors(parsed)
      } catch {
        /* not a validation map */
      }
    } finally {
      setSubmitting(false)
    }
  }, [leaveModal, router])

  const submitRegularization = useCallback(async (payload) => {
    setSubmitting(true)
    try {
      const response = await myRegularizationRequestApi.create(payload)
      showToast('Regularization request submitted.', 'success')
      regularizationModal.hide()
      revalidateDashboard('/api/dashboard/me/')
      if (response?.id) router.push(`/attendance/my-regularization-request/${response.id}`)
    } catch (error) {
      showToast(error?.message || 'The request could not be submitted.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }, [regularizationModal, router])

  const canApplyLeave = Boolean(leaveCan?.create)
  const canRegularize = Boolean(regularizationCan?.create)
  const canDownloadReport = Boolean(reportCan?.view)

  return (
    <>
      {/* The fold. Who you are on the left, your month on the right -- both
          visible before any scrolling, because the calendar is the control
          people come to this page to use and it was previously two screens
          down, under every chart. */}
      <Row className="g-3">
        <Col xs={12} xl={7}>
          {widgets['me.summary'] && (
            <WidgetBoundary
              status={summary.status}
              error={summary.error}
              minHeight={150}
              onRetry={summary.refetch}>
              {/* No quick-action buttons here any more. Apply-leave and
                  Regularize live where the date is already known -- a calendar
                  day, a table row -- so the form opens filled in instead of
                  asking for a date the reader had already picked. */}
              <WelcomeCard
                employee={summary.data?.employee}
                today={summary.data?.today}
              />
            </WidgetBoundary>
          )}
        </Col>
        <Col xs={12} xl={5}>
          {/* Calendar first, then what you are waiting on. Both belong in this
              column rather than one of them under the identity card: a Bootstrap
              row stretches its columns to match, so a short right column beside
              a tall left one is a screen of white space, and the calendar is
              only as tall as a month grid needs. */}
          {widgets['me.calendar'] && (
            <CompactCalendar
              widget={widgets['me.calendar']}
              canApplyLeave={canApplyLeave}
              canRegularize={canRegularize}
              onApplyLeave={openLeave}
              onRegularize={openRegularization}
            />
          )}
        </Col>
      </Row>

      {/* Attendance next, full width and undivided. It is the reason most people
          open this page, it is the section with six charts to lay out, and it
          was previously pushed under two queue panels that each wanted a screen
          of their own. */}
      {widgets['me.attendance'] && (
        <AttendanceSection
          widget={widgets['me.attendance']}
          range={range}
          canRegularize={canRegularize}
          onRegularize={openRegularization}
          canDownloadReport={canDownloadReport}
        />
      )}

      {/* The two queues, side by side. Both are lists of pending things and
          neither needs full width; together they read as one "outstanding work"
          band, and paginated they cost a fixed amount of page rather than
          growing until they bury everything under them. */}
      <Row className="g-3">
        {approvals && (
          <Col xs={12} xl={6}>
            <ApprovalCenterPanel approvals={approvals} filters={filters} allowActions />
          </Col>
        )}
        {widgets['me.requests'] && (
          <Col xs={12} xl={approvals ? 6 : 12}>
            <MyRequestsSection widget={widgets['me.requests']} filters={filters} />
          </Col>
        )}
      </Row>

      {widgets['me.pay_forecast'] && (
        <PaySection
          widget={widgets['me.pay_forecast']}
          exportWidget={widgets['me.payroll_export']}
          lastPay={summary.data?.pay}
        />
      )}

      {widgets['me.leave'] && (
        <LeaveSection
          widget={widgets['me.leave']}
          canApply={canApplyLeave}
          onApply={() => openLeave()}
        />
      )}

      {widgets['me.org_graph'] && (
        <ReportingLineCard
          widget={widgets['me.org_graph']}
          lineManager={summary.data?.employee?.line_manager}
        />
      )}

      <CreateLeaveRequestModal
        show={leaveModal.open}
        onHide={leaveModal.hide}
        onSubmit={submitLeave}
        companies={companies}
        preselectedCompany={companyId}
        preselectedDate={seedDate}
        submitting={submitting}
        formErrors={formErrors}
      />

      <CreateMyRegularizationRequestModal
        show={regularizationModal.open}
        onHide={regularizationModal.hide}
        onSubmit={submitRegularization}
        companies={companies}
        preselectedCompany={companyId}
        preselectedDate={seedDate}
        submitting={submitting}
      />
    </>
  )
}

export default MyWorkspaceTab
