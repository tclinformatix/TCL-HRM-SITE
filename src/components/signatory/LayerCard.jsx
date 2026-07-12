import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EmployeeRow, { getPremiumStatus, normalizeEmployeeGroup } from '@/components/signatory/EmployeeRow'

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
    statusColorClass = isActive ? 'primary' : 'secondary'
  }

  // Dynamic style for the layer badge/circle
  let circleStyle = {
    backgroundColor: '#f1f5f9',
    color: '#475569',
    borderColor: '#cbd5e1'
  }
  if (statusColorClass === 'success') {
    circleStyle = {
      backgroundColor: '#f0fdf4',
      color: '#166534',
      borderColor: '#bbf7d0'
    }
  } else if (statusColorClass === 'danger') {
    circleStyle = {
      backgroundColor: '#fef2f2',
      color: '#991b1b',
      borderColor: '#fecaca'
    }
  } else if (statusColorClass === 'primary') {
    circleStyle = {
      backgroundColor: '#eff6ff',
      color: '#1e40af',
      borderColor: '#bfdbfe'
    }
  }

  const badgeConfig = getPremiumStatus(layerStatus)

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
        .sig-layer-card-success { border-left-color: #10b981 !important; }
        .sig-layer-card-danger { border-left-color: #ef4444 !important; }
        .sig-layer-card-primary { border-left-color: #3b82f6 !important; }
        .sig-layer-card-secondary { border-left-color: #cbd5e1 !important; }

        .sig-layer-pulse {
          animation: sig-card-pulse 2.5s infinite;
        }
        @keyframes sig-card-pulse {
          0% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.2); }
          70% { box-shadow: 0 0 0 5px rgba(59, 130, 246, 0); }
          100% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0); }
        }

        .employee-row-hover {
          transition: background-color 0.15s ease-in-out;
          border-radius: 8px;
        }
        .employee-row-hover:hover {
          background-color: var(--bs-tertiary-bg, rgba(0, 0, 0, 0.015));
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
          <span className={`badge ${badgeConfig.bgClass} border d-flex align-items-center gap-1 py-1 px-2`} style={{
 fontSize: 10,
fontWeight: 500,
borderRadius: 6 
}}>
            <IconifyIcon icon={badgeConfig.icon} className="fs-12" />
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
