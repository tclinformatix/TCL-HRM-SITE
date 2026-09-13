import { useState } from 'react'
import { Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EmployeeRow, { getStatus } from '@/components/signatory/EmployeeRow'
import StatusBadge from '@/components/ui/StatusBadge'

export const normalizeEmployeeGroup = (group) => {
  if (Array.isArray(group)) return group.filter(Boolean)
  if (!group || typeof group !== 'object') return []

  return Object.values(group)
    .flatMap((value) => (Array.isArray(value) ? value : value ? [value] : []))
    .filter(Boolean)
}

const getApprover = (emp) => emp.sequence_approver_informtion ?? emp.sequence_approver_information ?? {}

const summarizeApprovers = (employeeList) => {
  const names = employeeList.map((emp) => {
    const approver = getApprover(emp)
    return `${approver.full_name || '—'} (${approver.id ?? '—'})`
  })
  if (names.length <= 2) return names.join(', ')
  return `${names.slice(0, 2).join(', ')}... +${names.length - 2} more`
}

const LayerCard = ({ seq, employees, uiPermissions, onAction, actionLoading }) => {
  const [expanded, setExpanded] = useState(false)
  const employeeList = normalizeEmployeeGroup(employees)
  const layerStatus = employeeList[0]?.layer_final_status || employeeList[0]?.status || 'Pending'

  const { bg } = getStatus(layerStatus)
  const variant = bg === 'success' ? 'success' : bg === 'danger' ? 'danger' : bg === 'warning' ? 'warning' : 'secondary'

  return (
    <div className="border border-secondary-subtle rounded-3 overflow-hidden">
      <div
        className={`d-flex align-items-center justify-content-between gap-2 px-3 py-2 bg-body-secondary bg-opacity-50 user-select-none ${expanded ? 'border-bottom border-secondary-subtle' : ''}`}
        style={{ cursor: 'pointer' }}
        onClick={() => setExpanded((prev) => !prev)}>
        <span className="fw-semibold d-flex align-items-center gap-2" style={{ fontSize: 13, minWidth: 0 }}>
          <span
            className={`rounded-circle badge-soft-${variant} text-${variant} border border-${variant} border-opacity-25 d-flex align-items-center justify-content-center fw-bold flex-shrink-0`}
            style={{ 
              width: 22, 
              height: 22, 
              fontSize: 11
            }}>
            {seq}
          </span>
          <span className="flex-shrink-0">Layer {seq}</span>
          <span className="text-muted fw-normal text-truncate" style={{ fontSize: 11, minWidth: 0 }}>
            · {summarizeApprovers(employeeList)}
          </span>
        </span>
        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          <StatusBadge value={layerStatus} style={{ fontSize: 10, padding: '2px 6px' }} />
          <IconifyIcon
            icon="solar:alt-arrow-down-broken"
            className="text-muted fs-16"
            style={{
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease-in-out',
            }}
          />
        </div>
      </div>

      <Collapse in={expanded}>
        <div>
          <div className="px-3 py-2 d-flex flex-column gap-1">
            {employeeList.map((emp) => (
              <EmployeeRow
                key={emp.sequence_approver_informtion?.id ?? emp.pk}
                emp={emp}
                uiPermissions={uiPermissions}
                onAction={onAction}
                actionLoading={actionLoading}
                isMultiApprover={employeeList.length > 1}
              />
            ))}
            {employeeList[0]?.action_at && (
              <div className="text-muted d-flex align-items-center gap-1 mt-1 pt-1 border-top" style={{ fontSize: 11 }}>
                <IconifyIcon icon="solar:calendar-broken" />
                {employeeList[0].action_at}
              </div>
            )}
          </div>
        </div>
      </Collapse>
    </div>
  )
}

export default LayerCard
