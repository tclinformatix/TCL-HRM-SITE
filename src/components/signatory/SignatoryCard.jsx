import { useState, useMemo, useCallback, useEffect } from 'react'
import { Card, CardBody, CardHeader, Badge, Button, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { useModal } from '@/hooks/useModalView'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'

// ─── Config ───────────────────────────────────────────────────────────────────

const SIGNATORY_ACTIONS = [
  { key: 'approve', actionName: 'Approve', variant: 'success', label: 'approved' },
  { key: 'reject', actionName: 'Reject', variant: 'danger', label: 'rejected' },
  { key: 'overrideApprove', actionName: 'Override Approve', variant: 'success', label: 'override approved' },
  { key: 'overrideReject', actionName: 'Override Reject', variant: 'danger', label: 'override rejected' },
]

const COMMENT_REQUIRED = new Set(['reject', 'overrideReject'])
const SIGNATORY_KEYS = new Set(SIGNATORY_ACTIONS.map((a) => a.key))

import LayerCard, { normalizeEmployeeGroup } from '@/components/signatory/LayerCard'

// ─── Main Panel ───────────────────────────────────────────────────────────────

const SignatoryCard = ({
  signatory_details = {},
  objectId,
  taskId,
  modelName,
  status,
  uiPermissions = {},
  onActionSuccess,
  allowReversion = true,
}) => {
  const [activeTaskId, setActiveTaskId] = useState(taskId || null)

  useEffect(() => {
    if (taskId) {
      setActiveTaskId(taskId)
      return
    }

    if (modelName) {
      signatoryApprovalApi
        .getContentType(modelName)
        .then((data) => {
          if (data && data.length > 0) {
            setActiveTaskId(data[0].id)
          }
        })
        .catch((err) => console.error('Failed to fetch contentType id:', err))
    }
  }, [taskId, modelName])

  // Actionable / override permissions Derived directly from the signatory_details payload
  const actionablePkMap = useMemo(() => {
    // Map<pk, message> — message drives button label + behavior in EmployeeRow
    const map = new Map()
    Object.values(signatory_details)
      .flat()
      .forEach((emp) => {
        if (emp.can_approve?.can_action) {
          map.set(emp.pk, emp.can_approve.message ?? '')
        }
      })
    return map
  }, [signatory_details])

  const canOverride = useMemo(() => {
    const set = new Set()
    Object.values(signatory_details)
      .flat()
      .forEach((emp) => {
        if (emp.can_override?.can_override) set.add(emp.pk)
      })
    return set
  }, [signatory_details])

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

  // ── Open confirmation modal ────────────────────────────────────────────
  const handleOpenModal = useCallback((action, pk) => {
    setSelectedPk(pk)
    setActiveModal(action)
  }, [])

  // ── Confirm action ─────────────────────────────────────────────────────
  const handleConfirm = useCallback(async () => {
    const c = comment.trim()
    if (COMMENT_REQUIRED.has(activeModal) && !c) {
      setModalError('A comment is required for this action.')
      return
    }

    const apiMap = {
      approve: () => signatoryApprovalApi.approve(selectedPk, c),
      reject: () => signatoryApprovalApi.reject(selectedPk, c),
      overrideApprove: () => {
        if (!activeTaskId) throw new Error('Task ID is not defined')
        return signatoryApprovalApi.overrideApprove(activeTaskId, objectId, c)
      },
      overrideReject: () => {
        if (!activeTaskId) throw new Error('Task ID is not defined')
        return signatoryApprovalApi.overrideReject(activeTaskId, objectId, c)
      },
    }

    const { label } = SIGNATORY_ACTIONS.find((a) => a.key === activeModal)
    setActionLoading(true)
    try {
      await apiMap[activeModal]()
      closeModal()
      onActionSuccess?.()
    } catch (err) {
      setModalError(err.message || `Failed to ${label} record`)
    } finally {
      setActionLoading(false)
    }
  }, [comment, activeModal, selectedPk, objectId, activeTaskId, onActionSuccess])

  const isFinalized = status === 'POSTED' || status === 'Approved' || status === 'APPROVED'
  const isDraft = status === 'DRAFT' || status === 'Draft'
  const isTaskRejected = status === 'REJECTED' || status === 'Rejected'
  const layers = Object.entries(signatory_details)
  const canShowSignatoryLayers = Boolean(uiPermissions?.canResubmit)

  const effectivePermissions = useMemo(
    () => ({
      ...uiPermissions,
      canApprove: uiPermissions.canApprove && !isFinalized,
      canReject: uiPermissions.canReject && !isFinalized,
      canOverride: uiPermissions.canOverride && !isFinalized,
    }),
    [uiPermissions, isFinalized],
  )

  // Guard: If it's a draft or there are no signatories defined, we don't render the card at all
  if (isDraft || layers.length === 0 || !signatory_details?.['1']) {
    return null
  }
  const totalLayers = layers.length
  const resolvedLayers = isFinalized
    ? totalLayers
    : layers.filter(([, emps]) => normalizeEmployeeGroup(emps).some((e) => e.status === 'Approved' || e.status === 'Rejected')).length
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
            {canShowSignatoryLayers && totalLayers > 0 && (
              <span className="text-muted small">
                {resolvedLayers}/{totalLayers} layers
              </span>
            )}
          </div>
        </CardHeader>
        <CardBody className="d-flex flex-column gap-1">
          {!canShowSignatoryLayers ? (
            <span className="text-muted small">Signatory layers are available only when resubmission is enabled.</span>
          ) : layers.length === 0 ? (
            <span className="text-muted small">No signatories assigned.</span>
          ) : (
            layers.map(([seq, employees], index) => (
              <LayerCard
                key={seq}
                seq={seq}
                employees={employees}
                actionablePkMap={actionablePkMap}
                canOverride={canOverride}
                isTaskRejected={isTaskRejected}
                uiPermissions={effectivePermissions}
                onAction={handleOpenModal}
                actionLoading={actionLoading}
                allowReversion={allowReversion}
                status={status}
                isLastLayer={index === layers.length - 1}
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
          message={`${activeSignCfg.actionName} this signatory record?`}
          onConfirm={handleConfirm}
          submitting={actionLoading}
          error={modalError}>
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
              A comment is required to {activeModal === 'reject' ? 'reject' : 'override reject'} this record.
            </Form.Control.Feedback>
          )}
        </ActionConfirmModal>
      )}
    </>
  )
}

export default SignatoryCard
