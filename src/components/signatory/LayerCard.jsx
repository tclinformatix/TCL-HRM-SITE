import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EmployeeRow, { getStatus } from '@/components/signatory/EmployeeRow'

export const normalizeEmployeeGroup = (group) => {
  if (Array.isArray(group)) return group.filter(Boolean)
  if (!group || typeof group !== 'object') return []

  return Object.values(group)
    .flatMap((value) => (Array.isArray(value) ? value : value ? [value] : []))
    .filter(Boolean)
}

const LayerCard = ({ seq, employees, uiPermissions, onAction, actionLoading }) => {
  const employeeList = normalizeEmployeeGroup(employees)
  const layerStatus = employeeList[0]?.layer_final_status || employeeList[0]?.status || 'Pending'

  const styleData = getStatus(layerStatus, true)

  const isLayerActive = employeeList.some(
    (emp) => emp.can_approve === true ||
             emp.can_reject === true ||
             emp.can_override_approve === true ||
             emp.can_override_reject === true
  )
  const isInactivePending = layerStatus === 'Pending' && !isLayerActive

  let leftBorderColor = '#e2e8f0' // default / inactive pending
  if (layerStatus === 'Approved') {
    leftBorderColor = '#10b981'
  } else if (layerStatus === 'Rejected') {
    leftBorderColor = '#ef4444'
  } else if (isLayerActive) {
    leftBorderColor = '#f59e0b'
  }

  return (
    <div
      className="overflow-hidden"
      style={{
        borderTop: '1px solid #e2e8f0',
        borderRight: '1px solid #e2e8f0',
        borderBottom: '1px solid #e2e8f0',
        borderLeft: `4px solid ${leftBorderColor}`,
        borderRadius: 8,
        marginBottom: 16,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}>
      <div
        className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom"
        style={{
          backgroundColor: '#ffffff',
        }}>
        <span className="fw-semibold d-flex align-items-center gap-2" style={{ fontSize: 13 }}>
          <span
            className="rounded-circle d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
            style={{
              width: 22,
              height: 22,
              fontSize: 11,
              backgroundColor: '#f1f5f9',
              color: '#64748b',
              border: '1px solid #e2e8f0',
            }}>
            {seq}
          </span>
          Layer {seq}
          <span className="text-muted fw-normal" style={{ fontSize: 11 }}>
            · {employeeList.length} {employeeList.length === 1 ? 'approver' : 'approvers'}
          </span>
        </span>
        <span
          className="d-inline-flex align-items-center gap-1 px-2.5 py-1 rounded fw-semibold"
          style={{
            fontSize: 11,
            fontWeight: 600,
            backgroundColor: styleData.backgroundColor,
            color: styleData.color,
            border: styleData.border,
          }}>
          <IconifyIcon icon={styleData.icon} /> {layerStatus}
        </span>
      </div>

      <div
        className="px-3 py-2 d-flex flex-column gap-1"
        style={{
          opacity: isInactivePending ? 0.55 : 1,
        }}>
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
  )
}

export default LayerCard
