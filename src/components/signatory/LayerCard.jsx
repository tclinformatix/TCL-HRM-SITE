import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EmployeeRow, { getStatus, normalizeEmployeeGroup } from '@/components/signatory/EmployeeRow'

// Proactive import check
export { normalizeEmployeeGroup } from '@/components/signatory/EmployeeRow'

const LayerCard = ({ seq, employees, uiPermissions, onAction, actionLoading, isActive }) => {
  const employeeList = normalizeEmployeeGroup(employees)
  const layerStatus = employeeList[0]?.layer_final_status || employeeList[0]?.status || 'Pending'

  // Determine left border color class
  let statusColorClass = 'secondary'
  if (layerStatus === 'Approved' || layerStatus === 'APPROVED') {
    statusColorClass = 'success'
  } else if (layerStatus === 'Rejected' || layerStatus === 'REJECTED') {
    statusColorClass = 'danger'
  } else if (layerStatus === 'Pending') {
    statusColorClass = isActive ? 'warning' : 'secondary'
  }

  // Dynamic style for the layer badge/circle using CSS variables to respect the theme
  let circleStyle = {
    backgroundColor: 'var(--bs-tertiary-bg, #f8fafc)',
    color: 'var(--bs-secondary-color, #64748b)',
    borderColor: 'var(--bs-border-color, #cbd5e1)'
  }
  if (statusColorClass === 'success') {
    circleStyle = {
      backgroundColor: 'rgba(var(--bs-success-rgb, 25, 135, 84), 0.08)',
      color: 'var(--bs-success, #198754)',
      borderColor: 'rgba(var(--bs-success-rgb, 25, 135, 84), 0.2)'
    }
  } else if (statusColorClass === 'danger') {
    circleStyle = {
      backgroundColor: 'rgba(var(--bs-danger-rgb, 220, 53, 69), 0.08)',
      color: 'var(--bs-danger, #dc3545)',
      borderColor: 'rgba(var(--bs-danger-rgb, 220, 53, 69), 0.2)'
    }
  } else if (statusColorClass === 'warning') {
    circleStyle = {
      backgroundColor: 'rgba(var(--bs-warning-rgb, 240, 147, 78), 0.08)',
      color: 'var(--bs-warning, #f0934e)',
      borderColor: 'rgba(var(--bs-warning-rgb, 240, 147, 78), 0.2)'
    }
  }

  const statusConfig = isActive || layerStatus !== 'Pending'
    ? getStatus(layerStatus)
    : getStatus('default')

  return (
    <>
      <style>{`
        .sig-layer-card {
          border: 1px solid var(--bs-border-color-translucent, rgba(0, 0, 0, 0.08));
          border-left-width: 4px;
          border-radius: 8px;
          background-color: var(--bs-body-bg, #ffffff);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.01);
          transition: all 0.2s ease-in-out;
        }
        .sig-layer-card:hover {
          transform: translateY(-1.2px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.035);
        }
        .sig-layer-card-success { border-left-color: var(--bs-success) !important; }
        .sig-layer-card-danger { border-left-color: var(--bs-danger) !important; }
        .sig-layer-card-warning { border-left-color: var(--bs-warning) !important; }
        .sig-layer-card-secondary { border-left-color: var(--bs-border-color) !important; }

        .sig-layer-pulse {
          animation: sig-card-pulse 2.5s infinite;
        }
        @keyframes sig-card-pulse {
          0% { box-shadow: 0 0 0 0 rgba(var(--bs-warning-rgb, 240, 147, 78), 0.2); }
          70% { box-shadow: 0 0 0 5px rgba(var(--bs-warning-rgb, 240, 147, 78), 0); }
          100% { box-shadow: 0 0 0 0 rgba(var(--bs-warning-rgb, 240, 147, 78), 0); }
        }

        .employee-row-hover {
          transition: background-color 0.15s ease-in-out;
          border-radius: 6px;
        }
        .employee-row-hover:hover {
          background-color: var(--bs-tertiary-bg, rgba(0, 0, 0, 0.02));
        }
        .employee-row-hover:not(:last-child) {
          border-bottom: 1px solid var(--bs-border-color-translucent, rgba(0, 0, 0, 0.05)) !important;
          border-radius: 0;
        }
      `}</style>

      <div className={`sig-layer-card sig-layer-card-${statusColorClass} ${isActive ? 'sig-layer-pulse' : ''} p-3 mb-3`}>
        {/* Layer Header */}
        <div className="d-flex align-items-center justify-content-between pb-2 mb-2 border-bottom border-translucent">
          <div className="d-flex align-items-center gap-2">
            <span 
              className="rounded-circle d-flex align-items-center justify-content-center fw-bold border"
              style={{
                width: 22,
                height: 22,
                fontSize: 11,
                backgroundColor: circleStyle.backgroundColor,
                color: circleStyle.color,
                borderColor: circleStyle.borderColor
              }}
            >
              {seq}
            </span>
            <span className="fw-semibold text-dark fs-13">Layer {seq}</span>
            <span className="text-muted small" style={{ fontSize: 11 }}>
              · {employeeList.length} {employeeList.length === 1 ? 'approver' : 'approvers'}
            </span>
          </div>
          <span
            className="badge d-flex align-items-center gap-1 py-1 px-2"
            style={{
              fontSize: 10,
              fontWeight: 500,
              borderRadius: 6,
              border: '1px solid',
              ...statusConfig.badgeStyle
            }}
          >
            <IconifyIcon icon={statusConfig.icon} className="fs-12" />
            {layerStatus}
          </span>
        </div>

        {/* Layer Employees list */}
        <div className="d-flex flex-column gap-1">
          {employeeList.map((emp) => (
            <EmployeeRow
              key={emp.sequence_approver_informtion?.id ?? emp.pk}
              emp={emp}
              uiPermissions={uiPermissions}
              onAction={onAction}
              actionLoading={actionLoading}
              isMultiApprover={employeeList.length > 1}
              isActive={isActive}
            />
          ))}
          {employeeList[0]?.action_at && (
            <div className="text-muted d-flex align-items-center gap-1 mt-1 pt-2 border-top border-translucent" style={{ fontSize: 11 }}>
              <IconifyIcon icon="solar:calendar-broken" className="fs-12 text-secondary" />
              <span>Processed at: {employeeList[0].action_at}</span>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default LayerCard
