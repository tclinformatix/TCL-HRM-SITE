import { useState, useCallback, useEffect } from 'react'
import { Card, CardBody, CardHeader, Form, Button, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { showToast } from '@/utils/toast'

// ─── Config ───────────────────────────────────────────────────────────────────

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

import LayerCard, { normalizeEmployeeGroup } from '@/components/signatory/LayerCard'
import SignatoryHistoryModal from '@/components/signatory/SignatoryHistoryModal'

// ─── Main Panel ───────────────────────────────────────────────────────────────

const SignatoryCard = ({ 
  signatory_details = {}, 
  signatory_history = {},
  objectId, 
  taskId, 
  modelName, 
  status, 
  uiPermissions = {}, 
  onActionSuccess 
}) => {
  const [activeTaskId, setActiveTaskId] = useState(taskId || null)
  const [historyModalOpen, setHistoryModalOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [isHeaderHovered, setIsHeaderHovered] = useState(false)

  useEffect(() => {
    if (taskId) {
      setActiveTaskId(taskId)
      return
    }

    if (modelName) {
      modelName = modelName.toLowerCase()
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
      const errMsg = 'A comment is required for this action.'
      setModalError(errMsg)
      showToast(errMsg, 'danger')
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
      const errMsg = err.message || `Failed to ${label} record`
      setModalError(errMsg)
      showToast(errMsg, 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [comment, activeModal, selectedPk, objectId, activeTaskId, onActionSuccess])

  const isFinalized = status === 'POSTED' || status === 'Approved' || status === 'APPROVED'
  const layers = Object.entries(signatory_details).sort(([a], [b]) => Number(a) - Number(b))

  // Guard: If there are no signatories defined, we don't render the card at all
  if (layers.length === 0 || !signatory_details?.['1']) {
    return null
  }
  const totalLayers = layers.length
  const resolvedLayers = isFinalized
    ? totalLayers
    : layers.filter(([, emps]) => normalizeEmployeeGroup(emps).some((e) => e.status === 'Approved' || e.status === 'Rejected')).length
  const activeSignCfg = activeModal && SIGNATORY_KEYS.has(activeModal) ? SIGNATORY_ACTIONS.find((a) => a.key === activeModal) : null

  const historyResults = signatory_history?.results || []

  // Calculate active layer sequence
  let activeSeq = null
  for (const [seq, employees] of layers) {
    const empList = normalizeEmployeeGroup(employees)
    const layerStatus = empList[0]?.layer_final_status || empList[0]?.status || 'Pending'
    if (layerStatus === 'Pending') {
      activeSeq = seq
      break
    }
  }

  return (
    <>
      <Card 
        className={`border ${expanded ? 'h-100' : ''}`}
        style={{ 
          borderRadius: '12px', 
          border: '1px solid rgba(0, 0, 0, 0.08)', 
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.02)',
          overflow: 'hidden'
        }}
      >
        <CardHeader 
          className={`py-2.5 px-3 user-select-none ${expanded ? 'border-bottom' : ''}`}
          style={{
            cursor: 'pointer',
            backgroundColor: isHeaderHovered ? 'rgba(13, 110, 253, 0.03)' : '#fcfcfc',
            transition: 'background-color 0.15s ease-in-out'
          }}
          onClick={() => setExpanded(prev => !prev)}
          onMouseEnter={() => setIsHeaderHovered(true)}
          onMouseLeave={() => setIsHeaderHovered(false)}
        >
          <div className="d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-2">
              <span className="fw-semibold d-flex align-items-center gap-2 text-dark fs-14">
                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-18 text-primary" />
                Signatories
              </span>
              <Button 
                variant="soft-secondary" 
                size="sm" 
                className="rounded-pill px-2.5 py-0 border-0 d-inline-flex align-items-center" 
                style={{
 fontSize: 10.5,
height: 22,
backgroundColor: 'rgba(108, 117, 125, 0.08)',
color: '#495057' 
}}
                onClick={(e) => {
                  e.stopPropagation()
                  setHistoryModalOpen(true)
                }}
              >
                <IconifyIcon icon="solar:history-broken" className="fs-12 me-1" />
                History
              </Button>
            </div>
            <div className="d-flex align-items-center gap-2">
              {totalLayers > 0 && (
                <span className="badge bg-primary-subtle text-primary-emphasis border border-primary-subtle px-2.5 py-1" style={{
 fontSize: 10,
fontWeight: 500,
borderRadius: 6 
}}>
                  {resolvedLayers} of {totalLayers} layers completed
                </span>
              )}
              <IconifyIcon 
                icon="solar:alt-arrow-down-broken" 
                className="text-muted fs-16" 
                style={{ 
                  transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease-in-out'
                }}
              />
            </div>
          </div>
        </CardHeader>
        <Collapse in={expanded}>
          <div>
            <CardBody className="py-3 px-4">
              {layers.length === 0 ? (
                <span className="text-muted small">No signatories assigned.</span>
              ) : (
                <div className="sig-timeline">
                  {layers.map(([seq, employees]) => (
                    <LayerCard
                      key={seq}
                      seq={seq}
                      employees={employees}
                      uiPermissions={uiPermissions}
                      onAction={handleOpenModal}
                      actionLoading={actionLoading}
                      isActive={seq === activeSeq}
                    />
                  ))}
                </div>
              )}
            </CardBody>
          </div>
        </Collapse>
      </Card>

      <SignatoryHistoryModal 
        show={historyModalOpen} 
        onHide={() => setHistoryModalOpen(false)} 
        history={historyResults} 
      />

      {activeSignCfg && (
        <ActionConfirmModal
          show
          onHide={closeModal}
          actionName={activeSignCfg.actionName}
          variant={activeSignCfg.variant}
          message={`${activeSignCfg.actionName} this signatory record?`}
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
              A comment is required to {activeModal === 'reject' ? 'reject' : 'override reject'} this record.
            </Form.Control.Feedback>
          )}
        </ActionConfirmModal>
      )}
    </>
  )
}

export default SignatoryCard
