'use client'

import { Card, CardBody, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import formatDate from '@/utils/formatDate'

/**
 * Progress against the calendar, not progress on its own.
 *
 * "47% complete" is only meaningful next to how much of the planned window has
 * gone: the tick marks today's position between planning start and end, so a
 * fill short of the tick reads as behind at a glance, and past it as ahead.
 */
function ProgressVsElapsed({ schedule }) {
  const pct = Math.max(0, Math.min(100, Number(schedule.overall_progress) || 0))
  const start = schedule.planning_start_date ? new Date(schedule.planning_start_date) : null
  const end = schedule.planning_end_date ? new Date(schedule.planning_end_date) : null
  const span = start && end ? end - start : 0
  const elapsed = span > 0
    ? Math.max(0, Math.min(100, ((Date.now() - start) / span) * 100))
    : null
  const behind = elapsed !== null && pct < elapsed - 2

  return (
    <span className="d-inline-flex align-items-center gap-2" style={{ minWidth: '180px' }}>
      <span className="position-relative flex-grow-1" style={{ minWidth: '90px' }}>
        {/* `.progress` is display:flex and the bar takes its height from that
            stretch, so the bar needs its own height here. */}
        <span className="progress" style={{ height: 6 }}>
          <span className={`progress-bar bg-${behind ? 'warning' : 'info'}`}
            style={{ width: `${pct}%`, height: '6px' }} />
        </span>
        {elapsed !== null && (
          <span
            className="position-absolute top-0 bg-dark"
            title={`${Math.round(elapsed)}% of the planned window has elapsed`}
            style={{ left: `${elapsed}%`, width: '2px', height: '6px', opacity: 0.55 }}
          />
        )}
      </span>
      <span className="text-muted small text-nowrap">
        {pct}% done{elapsed !== null && ` · ${Math.round(elapsed)}% elapsed`}
      </span>
    </span>
  )
}

export default function ScheduleHeader({
  loading,
  schedules = [],
  scheduleOptions = [],
  selectedId,
  onChangeSelectedId,
  can = {},
  acting,
  schedule,
  isLocked,
  onNewScheduleClick,
  onModelHistoryClick,
  onScheduleHistoryClick,
  onInstantiateTemplateClick,
  onBaselineClick,
  onCreateRevisionClick,
}) {
  return (
    <>
      {/* Version switcher / filter bar */}
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="text-muted small me-2">Schedule:</span>
        {loading ? (
          <Spinner size="sm" animation="border" />
        ) : schedules.length === 0 ? (
          <span className="text-muted small">None yet.</span>
        ) : (
          <div style={{ minWidth: '250px' }}>
            <UniversalSearchableDropdown
              options={scheduleOptions}
              value={selectedId}
              onChange={onChangeSelectedId}
              placeholder="Select schedule"
              showIcon={false}
              compact
            />
          </div>
        )}
        {can.create && (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:calendar-add-broken"
            className="ms-auto me-1"
            onClick={onNewScheduleClick}
          >
            New Schedule
          </AppButton>
        )}
        <ModelHistoryButton
          show={can.auditViewModel}
          className={can.create ? '' : 'ms-auto'}
          onClick={onModelHistoryClick}
        />
      </div>

      {!schedule ? null : (
        <Card className="border mb-3">
          <CardBody className="py-2">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <h6 className="mb-0 fw-semibold">
                  {schedule.title} · v{schedule.version}
                </h6>
                {can.auditView && (
                  <AppButton
                    variant="link"
                    size="sm"
                    className="p-0 text-muted d-inline-flex align-items-center"
                    title="View Schedule History"
                    onClick={onScheduleHistoryClick}
                  >
                    <IconifyIcon icon="solar:history-broken" style={{ fontSize: '1.1rem' }} />
                  </AppButton>
                )}
                <StatusBadge value={schedule.status} />
                {schedule.calendar_name && (
                  <span className="text-muted small d-inline-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:calendar-broken" />
                    {schedule.calendar_name}
                  </span>
                )}
                {schedule.planning_start_date && (
                  <span className="text-muted small">
                    {formatDate(schedule.planning_start_date)} →{' '}
                    {schedule.planning_end_date ? formatDate(schedule.planning_end_date) : '—'}
                  </span>
                )}
                <ProgressVsElapsed schedule={schedule} />
              </div>
              <div className="d-flex gap-1">
                {!isLocked && can.update && (
                  <AppButton
                    variant="soft-info"
                    size="sm"
                    icon="solar:copy-broken"
                    loading={acting}
                    onClick={onInstantiateTemplateClick}
                  >
                    Instantiate Template
                  </AppButton>
                )}
                {!isLocked && can.baseline && (
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    icon="solar:lock-broken"
                    loading={acting}
                    onClick={onBaselineClick}
                  >
                    Baseline
                  </AppButton>
                )}
                {isLocked && can.revise && (
                  <AppButton
                    variant="soft-warning"
                    size="sm"
                    icon="solar:copy-broken"
                    loading={acting}
                    onClick={onCreateRevisionClick}
                  >
                    Create Revision
                  </AppButton>
                )}
              </div>
            </div>
            {isLocked && (
              <InfoAlert variant="warning" className="mb-0 mt-2">
                Schedule is baselined &amp; locked — create a revision to edit tasks.
              </InfoAlert>
            )}
          </CardBody>
        </Card>
      )}
    </>
  )
}
