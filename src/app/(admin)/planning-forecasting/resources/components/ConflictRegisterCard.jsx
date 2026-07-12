import React from 'react'
import { Card, CardBody, CardHeader, Table, Badge, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import formatDate from '@/utils/formatDate'
import formatDateText from '@/utils/formatDateText'
import formatTime from '@/utils/formatTime'

const ConflictRegisterCard = ({
  conflicts,
  confLoading,
  activeCan,
  resolveConflict,
  loadConflicts,
  severityOptions,
  typeOptions,
  statusOptions,
}) => {
  return (
    <Card className="border mb-3">
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex justify-content-between align-items-center">
          <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:shield-warning-broken" className="text-warning" />Resource conflict register
          </span>
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:refresh-broken"
            loading={confLoading}
            onClick={loadConflicts}
          >
            Refresh
          </AppButton>
        </div>
      </CardHeader>
      <CardBody className="p-0">
        {confLoading ? (
          <div className="text-center py-5 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />Loading conflicts…
          </div>
        ) : conflicts.length === 0 ? (
          <div className="p-3">
            <InfoAlert variant="info" className="mb-0">No resource conflicts detected.</InfoAlert>
          </div>
        ) : (
          <Table responsive hover className="align-middle mb-0 text-nowrap table-centered card-table">
            <thead className="table-light">
              <tr>
                <th>Resource</th>
                <th>Type</th>
                <th>Period</th>
                <th>Severity</th>
                <th>Detail & Resolution</th>
                <th className="text-center">Detected At</th>
                <th className="text-center">Status</th>
                {activeCan.update && <th className="text-end">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {conflicts.map((c) => {
                const severityLabel = severityOptions.find((o) => o.value === c.severity)?.label || c.severity || '—'
                const typeLabel = typeOptions.find((o) => o.value === c.conflict_type)?.label || (c.conflict_type || '').replace(/_/g, ' ') || '—'
                const statusLabel = statusOptions.find((o) => o.value === c.status)?.label || c.status || '—'

                const periodText =
                  c.period_start && c.period_end
                    ? `${formatDate(c.period_start)} – ${formatDate(c.period_end)}`
                    : c.period_start
                    ? `From ${formatDate(c.period_start)}`
                    : c.period_end
                    ? `Until ${formatDate(c.period_end)}`
                    : '—'

                return (
                  <tr key={c.id}>
                    <td>
                      <div className="fw-semibold text-dark">{c.resource_name || '—'}</div>
                      <small className="text-muted font-monospace">{c.resource || ''}</small>
                    </td>
                    <td>{typeLabel}</td>
                    <td className="small text-nowrap">{periodText}</td>
                    <td>
                      <Badge
                        bg={c.severity === 'high' || c.severity === 'critical' ? 'danger' : c.severity === 'medium' ? 'warning' : 'secondary'}
                        className="text-capitalize"
                      >
                        {severityLabel}
                      </Badge>
                    </td>
                    <td style={{
 whiteSpace: 'normal',
minWidth: '180px' 
}}>
                      <div className="small text-muted">{c.detail || '—'}</div>
                      {c.resolved_at && (
                        <div className="xsmall text-success mt-1" style={{ fontSize: '0.72rem' }}>
                          Resolved by {c.resolved_by || 'system'} on {formatDateText(c.resolved_at)} {formatTime(c.resolved_at)}
                        </div>
                      )}
                    </td>
                    <td className="text-center small text-nowrap">
                      {c.detected_at ? `${formatDateText(c.detected_at)} ${formatTime(c.detected_at)}` : '—'}
                    </td>
                    <td className="text-capitalize text-center">
                      <Badge bg={c.status === 'resolved' ? 'success' : c.status === 'open' ? 'danger' : 'warning'}>
                        {statusLabel}
                      </Badge>
                    </td>
                    {activeCan.update && (
                      <td className="text-end">
                        {c.status !== 'resolved' && (
                          <AppButton
                            variant="soft-success"
                            size="sm"
                            icon="solar:check-circle-broken"
                            onClick={() => resolveConflict(c)}
                          >
                            Resolve
                          </AppButton>
                        )}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </CardBody>
    </Card>
  )
}

export default ConflictRegisterCard
