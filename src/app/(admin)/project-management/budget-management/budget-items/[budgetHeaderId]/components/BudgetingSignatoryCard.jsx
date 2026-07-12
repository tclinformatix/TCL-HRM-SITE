import { useState, useMemo, useCallback } from 'react'
import { Card, CardBody, CardHeader, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { useModal } from '@/hooks/useModalView'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { showToast } from '@/utils/toast'

// ─── Config ───────────────────────────────────────────────────────────────────

const TASK_ID = signatoryApprovalApi.taskTypes.boqbudgetingversion

const SIGNATORY_ACTIONS = [
  {
 key: 'approve',
actionName: 'Approve',
variant: 'success',
label: 'approved' 
},
  {
 key: 'reject',
actionName: 'Reject',
variant: 'danger',
label: 'rejected' 
},
  {
 key: 'overrideApprove',
actionName: 'Override Approve',
variant: 'success',
label: 'override approved' 
},
  {
 key: 'overrideReject',
actionName: 'Override Reject',
variant: 'danger',
label: 'override rejected' 
},
]

const COMMENT_REQUIRED = new Set(['reject', 'overrideReject'])
const SIGNATORY_KEYS = new Set(SIGNATORY_ACTIONS.map((a) => a.key))

const STATUS_MAP = {
  Pending: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    color: '#b45309',
    border: '1px solid rgba(245, 158, 11, 0.2)',
    icon: 'solar:clock-circle-broken',
  },
  Approved: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    color: '#047857',
    border: '1px solid rgba(16, 185, 129, 0.2)',
    icon: 'solar:check-circle-broken',
  },
  Rejected: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    color: '#b91c1c',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    icon: 'solar:close-circle-broken',
  },
  default: {
    backgroundColor: 'rgba(148, 163, 184, 0.08)',
    color: '#64748b',
    border: '1px solid rgba(148, 163, 184, 0.2)',
    icon: 'solar:question-circle-broken',
  },
}
const getStatus = (s, isLayerLevel = false) => {
  const base = STATUS_MAP[s] ?? STATUS_MAP.default
  if (isLayerLevel) {
    return base
  }
  let bg = base.backgroundColor
  if (s === 'Pending') {
    bg = 'rgba(245, 158, 11, 0.06)'
  } else if (s === 'Approved') {
    bg = 'rgba(16, 185, 129, 0.06)'
  } else if (s === 'Rejected') {
    bg = 'rgba(239, 68, 68, 0.06)'
  } else {
    bg = 'rgba(148, 163, 184, 0.06)'
  }
  return {
    ...base,
    backgroundColor: bg,
  }
}

const getBadgeStyle = (status, isLayerLevel = false) => {
  const styleData = getStatus(status, isLayerLevel)
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    borderRadius: '4px',
    padding: '4px 10px',
    fontSize: isLayerLevel ? 11 : 10,
    fontWeight: isLayerLevel ? 600 : 500,
    backgroundColor: styleData.backgroundColor,
    color: styleData.color,
    border: styleData.border,
  }
}

const getInitials = (name) => {
  if (!name) return '—'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0) return '—'
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

// ─── Employee Row ─────────────────────────────────────────────────────────────

const EmployeeRow = ({ emp, layerStatus, canAct, actionMessage, canOverride, uiPermissions, onAction, actionLoading }) => {
  const approver = emp.sequence_approver_informtion ?? {}
  const empStatus = emp.status
  const isLayerPending = layerStatus === 'Pending'

  const isTimeLimitRevert = canAct && actionMessage?.includes('change decision within time limit')

  const showRealStatus = isLayerPending || empStatus === 'Approved' || empStatus === 'Rejected'
  const displayStatus = showRealStatus ? empStatus : null
  const styleData = getStatus(displayStatus)

  const showApproveBtn = canAct && uiPermissions.canApprove && (isTimeLimitRevert ? empStatus === 'Rejected' : displayStatus !== 'Approved')
  const showRejectBtn = canAct && uiPermissions.canReject && (isTimeLimitRevert ? empStatus === 'Approved' : displayStatus !== 'Rejected')

  const hasOverrideActions = !(showApproveBtn || showRejectBtn) && canOverride && uiPermissions.canOverride
  const hasActions = showApproveBtn || showRejectBtn || hasOverrideActions
  const shouldShowBadge = displayStatus && !hasActions

  const recordHistoryModal = useModal()

  return (
    <>
      <div className="d-flex align-items-center justify-content-between gap-2 py-1">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <div
            className="rounded-circle border d-flex align-items-center justify-content-center fw-semibold flex-shrink-0"
            style={{
              width: 36,
              height: 36,
              fontSize: 13,
              backgroundColor: '#f1f5f9',
              color: '#64748b',
              border: '1px solid #e2e8f0',
            }}>
            {getInitials(approver.full_name)}
          </div>
          <div className="min-w-0">
            <div
              className="lh-sm text-truncate"
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: '#1e293b',
              }}>
              {approver.full_name || '—'}
            </div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 400,
                color: '#94a3b8',
              }}>
              ID: {approver.id}
            </div>
            {approver.comments && <div className="text-muted small">Comment: {approver.comments}</div>}
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          {showApproveBtn && (
            <AppButton
              size="sm"
              variant="success"
              disabled={actionLoading}
              onClick={() => onAction('approve', emp.pk)}
              style={{
                fontSize: 10,
                padding: '2px 6px',
                lineHeight: 1.5,
              }}>
              <IconifyIcon icon="solar:check-circle-broken" className="" />
              Approve
            </AppButton>
          )}

          {showRejectBtn && (
            <AppButton
              size="sm"
              variant="danger"
              disabled={actionLoading}
              onClick={() => onAction('reject', emp.pk)}
              style={{
                fontSize: 10,
                padding: '2px 6px',
                lineHeight: 1.5,
              }}>
              <IconifyIcon icon="solar:close-circle-broken" className="" />
              Reject
            </AppButton>
          )}

          {/* Last-layer override */}
          {!(showApproveBtn || showRejectBtn) && canOverride && uiPermissions.canOverride && (
            <>
              {layerStatus !== 'Approved' && (
                <AppButton
                  size="sm"
                  variant="success"
                  disabled={actionLoading}
                  onClick={() => onAction('overrideApprove', null)}
                  style={{
                    fontSize: 10,
                    padding: '2px 6px',
                    lineHeight: 1.5,
                  }}>
                  <IconifyIcon icon="solar:check-circle-broken" className="" />
                  Override Approve
                </AppButton>
              )}
              {layerStatus !== 'Rejected' && (
                <AppButton
                  size="sm"
                  variant="danger"
                  disabled={actionLoading}
                  onClick={() => onAction('overrideReject', null)}
                  style={{
                    fontSize: 10,
                    padding: '2px 6px',
                    lineHeight: 1.5,
                  }}>
                  <IconifyIcon icon="solar:close-circle-broken" className="" />
                  Override Reject
                </AppButton>
              )}
            </>
          )}

          {shouldShowBadge ? (
            <span
              style={getBadgeStyle(displayStatus, false)}>
              <IconifyIcon icon={styleData.icon} /> {displayStatus}
            </span>
          ) : !hasActions ? (
            <span
              className="text-secondary"
              style={{
                fontSize: 11,
              }}>
              —
            </span>
          ) : null}

          {uiPermissions.canAuditView && (
            <AppButton
              size="sm"
              disabled={actionLoading}
              onClick={recordHistoryModal.show}
              title="View History"
              className="rounded-pill"
              style={{
                fontSize: 10,
                padding: '2px 4px',
                lineHeight: 1.5,
                backgroundColor: '#C0C0C0',
                borderColor: '#C0C0C0',
                color: '#fff',
              }}>
              <IconifyIcon icon="solar:info-circle-broken" style={{ color: '#000' }} />
            </AppButton>
          )}
        </div>
      </div>

      <RecordHistoryModal
        show={recordHistoryModal.open}
        title={`Action History for ${approver.full_name || 'this approver'}`}
        fetchData={() => signatoryApprovalApi.getHistory(emp.pk)}
        onHide={recordHistoryModal.hide}
      />
    </>
  )
}

// ─── Layer Card ───────────────────────────────────────────────────────────────

const LayerCard = ({ seq, firstPendingSeq, employees, actionablePkMap, canOverride, uiPermissions, onAction, actionLoading }) => {
  const layerStatus = employees.find((emp) => emp.layer_final_status === emp.status)?.status ?? 'Pending'
  const styleData = getStatus(layerStatus, true)

  const isLayerActive = seq === firstPendingSeq || employees.some(
    (emp) => actionablePkMap.has(emp.pk) || canOverride.has(emp.pk)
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
            · {employees.length} {employees.length === 1 ? 'approver' : 'approvers'}
          </span>
        </span>
        <span
          style={getBadgeStyle(layerStatus, true)}>
          <IconifyIcon icon={styleData.icon} /> {layerStatus}
        </span>
      </div>

      <div
        className="px-3 py-2 d-flex flex-column gap-1"
        style={{
          opacity: isInactivePending ? 0.55 : 1,
        }}>
        {employees.map((emp) => (
          <EmployeeRow
            key={emp.sequence_approver_informtion?.id ?? emp.pk}
            emp={emp}
            layerStatus={layerStatus}
            canAct={actionablePkMap.has(emp.pk)}
            actionMessage={actionablePkMap.get(emp.pk) ?? ''}
            canOverride={canOverride.has(emp.pk)}
            uiPermissions={uiPermissions}
            onAction={onAction}
            actionLoading={actionLoading}
          />
        ))}
        {employees[0]?.action_at && (
          <div className="text-muted d-flex align-items-center gap-1 mt-1 pt-1 border-top" style={{ fontSize: 11 }}>
            <IconifyIcon icon="solar:calendar-broken" />
            {employees[0].action_at}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

const BudgetingSignatoryCard = ({ signatoryDetails = {}, latestVersionId, uiPermissions = {}, onActionSuccess }) => {
  const actionablePkMap = useMemo(() => {
    const map = new Map()
    Object.values(signatoryDetails)
      .flat()
      .forEach((emp) => {
        if (emp.can_approve?.can_action) {
          map.set(emp.pk, emp.can_approve.message ?? '')
        }
      })
    return map
  }, [signatoryDetails])

  const canOverride = useMemo(() => {
    const set = new Set()
    Object.values(signatoryDetails)
      .flat()
      .forEach((emp) => {
        if (emp.can_override?.can_override) set.add(emp.pk)
      })
    return set
  }, [signatoryDetails])

  const [activeModal, setActiveModal] = useState(null)
  const [selectedPk, setSelectedPk] = useState(null)
  const [comment, setComment] = useState('')
  const [modalError, setModalError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  const closeModal = () => {
    setActiveModal(null)
    setModalError('')
    setComment('')
    setSelectedPk(null)
  }

  const handleOpenModal = useCallback((action, pk) => {
    setSelectedPk(pk)
    setActiveModal(action)
  }, [])

  const handleConfirm = useCallback(async () => {
    const c = comment.trim()
    if (COMMENT_REQUIRED.has(activeModal) && !c) {
      const errMsg = 'A comment is required for this action.'
      setModalError(errMsg)
      showToast(errMsg, 'danger')
      return
    }

    const apiMap = {
      approve: () => signatoryApprovalApi.approve(selectedPk, c),
      reject: () => signatoryApprovalApi.reject(selectedPk, c),
      overrideApprove: () => signatoryApprovalApi.overrideApprove(TASK_ID, latestVersionId, c),
      overrideReject: () => signatoryApprovalApi.overrideReject(TASK_ID, latestVersionId, c),
    }

    const { label } = SIGNATORY_ACTIONS.find((a) => a.key === activeModal)
    setActionLoading(true)
    try {
      await apiMap[activeModal]()
      closeModal()
      onActionSuccess?.()
    } catch (err) {
      const errMsg = err.message || `Failed to ${label} entry`
      setModalError(errMsg)
      showToast(errMsg, 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [comment, activeModal, selectedPk, latestVersionId, onActionSuccess]) // eslint-disable-line react-hooks/exhaustive-deps

  const layers = Object.entries(signatoryDetails)
  const firstPendingSeq = useMemo(() => {
    const sortedLayers = Object.entries(signatoryDetails).sort(([a], [b]) => Number(a) - Number(b))
    return sortedLayers.find(([, emps]) => {
      const status = emps.find((emp) => emp.layer_final_status === emp.status)?.status ?? 'Pending'
      return status === 'Pending'
    })?.[0]
  }, [signatoryDetails])
  const totalLayers = layers.length
  const resolvedLayers = layers.filter(([, emps]) => emps?.some((e) => e.status === 'Approved' || e.status === 'Rejected')).length
  const activeSignCfg = activeModal && SIGNATORY_KEYS.has(activeModal) ? SIGNATORY_ACTIONS.find((a) => a.key === activeModal) : null

  return (
    <>
      <Card className="border h-100">
        <CardHeader className="py-2 border-bottom">
          <div className="d-flex align-items-center justify-content-between">
            <span className="fw-medium d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-16 text-primary" />
              Signatories
            </span>
            {totalLayers > 0 && (
              <span className="text-muted small">
                {resolvedLayers}/{totalLayers} layers
              </span>
            )}
          </div>
        </CardHeader>
        <CardBody className="d-flex flex-column gap-1">
          {layers.length === 0 ? (
            <span className="text-muted small">No signatories assigned.</span>
          ) : (
            layers.map(([seq, employees]) => (
              <LayerCard
                key={seq}
                seq={seq}
                firstPendingSeq={firstPendingSeq}
                employees={employees}
                actionablePkMap={actionablePkMap}
                canOverride={canOverride}
                uiPermissions={uiPermissions}
                onAction={handleOpenModal}
                actionLoading={actionLoading}
              />
            ))
          )}
        </CardBody>
      </Card>

      {activeSignCfg && (
        <ActionConfirmModal
          show
          onHide={closeModal}
          actionName={activeSignCfg.actionName}
          variant={activeSignCfg.variant}
          message={`${activeSignCfg.actionName} this signatory entry?`}
          onConfirm={handleConfirm}
          submitting={actionLoading}>
          <Form.Control
            type="text"
            placeholder={COMMENT_REQUIRED.has(activeModal) ? 'Comment is required *' : 'Write comment (optional)'}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value)
              setModalError('')
            }}
            isInvalid={!!modalError && COMMENT_REQUIRED.has(activeModal) && !comment.trim()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirm()
            }}
          />
          {COMMENT_REQUIRED.has(activeModal) && (
            <Form.Control.Feedback type="invalid">
              A comment is required to {activeModal === 'reject' ? 'reject' : 'override reject'} this entry.
            </Form.Control.Feedback>
          )}
        </ActionConfirmModal>
      )}
    </>
  )
}

export default BudgetingSignatoryCard
