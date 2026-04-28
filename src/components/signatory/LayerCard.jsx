import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EmployeeRow, { getStatus } from '@/components/signatory/EmployeeRow'

export const normalizeEmployeeGroup = (group) => {
  if (Array.isArray(group)) return group.filter(Boolean)
  if (!group || typeof group !== 'object') return []

  return Object.values(group)
    .flatMap((value) => (Array.isArray(value) ? value : value ? [value] : []))
    .filter(Boolean)
}

const LayerCard = ({ seq, employees, actionablePkMap, canOverride, isTaskRejected, uiPermissions, onAction, actionLoading, allowReversion, status }) => {
  const employeeList = normalizeEmployeeGroup(employees)
  const isFinalized = status === 'POSTED' || status === 'Approved' || status === 'APPROVED'
  const isRejected = status === 'REJECTED' || status === 'Rejected'

  // Determine the display status for the layer
  let layerStatus = 'Pending'
  if (isFinalized) {
    layerStatus = status === 'POSTED' ? 'Approved' : status
  } else if (isRejected) {
    // If the whole document is rejected, any layer that hasn't been approved yet is considered Rejected
    const currentStatus = employeeList.find((emp) => emp.layer_final_status === emp.status)?.status
    layerStatus = currentStatus === 'Approved' ? 'Approved' : 'Rejected'
  } else {
    layerStatus = employeeList.find((emp) => emp.layer_final_status === emp.status)?.status ?? 'Pending'
  }

  const { bg, text, icon } = getStatus(layerStatus)

  return (
    <div className="border rounded-3 overflow-auto">
      <div className={`d-flex align-items-center justify-content-between px-3 py-2 bg-${bg} bg-opacity-10 border-bottom`}>
        <span className="fw-semibold d-flex align-items-center gap-2" style={{ fontSize: 13 }}>
          <span
            className={`rounded-circle bg-${bg} text-${text} d-flex align-items-center justify-content-center fw-bold flex-shrink-0`}
            style={{ width: 22, height: 22, fontSize: 11 }}>
            {seq}
          </span>
          Layer {seq}
          <span className="text-muted fw-normal" style={{ fontSize: 11 }}>
            · {employeeList.length} {employeeList.length === 1 ? 'approver' : 'approvers'}
          </span>
        </span>
        <Badge bg={bg} text={text} className="d-flex align-items-center gap-1" style={{ fontSize: 10 }}>
          <IconifyIcon icon={icon} /> {layerStatus}
        </Badge>
      </div>

      <div className="px-3 py-2 d-flex flex-column gap-1">
        {employeeList.map((emp) => (
          <EmployeeRow
            key={emp.sequence_approver_informtion?.id ?? emp.pk}
            emp={emp}
            layerStatus={layerStatus}
            canAct={actionablePkMap.has(emp.pk)}
            actionMessage={actionablePkMap.get(emp.pk) ?? ''}
            canOverride={canOverride.has(emp.pk)}
            isTaskRejected={isTaskRejected}
            uiPermissions={uiPermissions}
            onAction={onAction}
            actionLoading={actionLoading}
            allowReversion={allowReversion}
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
  )
}

export default LayerCard
