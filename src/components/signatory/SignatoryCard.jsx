import { useState, useCallback, useEffect } from 'react'
import { Card, CardBody, CardHeader, Form, Button, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { showToast } from '@/utils/toast'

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
import SignatoryHistoryModal from '@/components/signatory/SignatoryHistoryModal'
import { getStatus } from '@/components/signatory/EmployeeRow'
import StatusBadge from '@/components/ui/StatusBadge'

// Shared "does this record actually have signatories to show" check, used by
// SignatoryCard itself and by SignatoryApprovalButton to decide whether to render.
export const hasSignatoryData = (signatory_details = {}) => {
  if (!signatory_details) return false
  const isWrapped = signatory_details && signatory_details.success === true && signatory_details.data
  const actualDetails = isWrapped ? signatory_details.data : signatory_details
  return !!(actualDetails && actualDetails['1'])
}

const MODEL_NAME_ALIAS_MAP = {
  'raisedrequisition': 'requisitionraisedforpo',
  'requisitionraisedforpo': 'requisitionraisedforpo',
  'ncr': 'nonconformancereport',
  'nonconformancereport': 'nonconformancereport',
  'risk': 'riskassessment',
  'riskresponse': 'riskresponse',
  'decision': 'decisionlog',
  'decisionlog': 'decisionlog',
  'boqheader': 'boqbudgetingheader',
  'boqbudgetingheader': 'boqbudgetingheader',
  'budget': 'boqbudgetversion',
  'boqbudgetversion': 'boqbudgetversion',
  'boqbudgetingversion': 'boqbudgetversion',
  'voucher': 'journalentry',
  'journal': 'journalentry',
  'journalentry': 'journalentry',
  'vendorbill': 'vendorbill',
  'purchaseorder': 'purchaseorder',
  'requisition': 'requisition',
  'stocktransfer': 'stocktransfer',
  'stockadjustment': 'stockadjustment',
  'materialissue': 'materialissue',
  'goodsreceiptnote': 'goodsreceiptnote',
  'materialsreceived': 'goodsreceiptnote',
  'managematerialsreceived': 'goodsreceiptnote',
  'managemeterialsreceived': 'goodsreceiptnote',
  'receivedmaterial': 'goodsreceiptnote',
  'receivedmaterials': 'goodsreceiptnote',
  'materialreceived': 'goodsreceiptnote',
  'grn': 'goodsreceiptnote',
  'openingstock': 'openingstock',
  'debitnote': 'debitnote',
  'qcinspection': 'qcinspection',
  'comparativestatement': 'comparativestatement',
  'supplierquotation': 'supplierquotation',
  'requestforquotation': 'requestforquotation',
  'rfq': 'requestforquotation',
  'scopebaseline': 'scopebaseline',
  'scopechangerequest': 'scopechangerequest',
  'budgetversion': 'budgetversion',
  'auditfinding': 'auditfinding',
  'contract': 'contract',
  'interimpaymentcertificate': 'interimpaymentcertificate',
  'subcontractorrabill': 'subcontractorrabill',
  'wipreliefdocument': 'wipreliefdocument',
  'variationorder': 'variationorder',
  'assetreturnrequest': 'assetreturnrequest',
  'salaryadvance': 'salaryadvance',
  'earlypayoutrequest': 'earlypayoutrequest',
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

const SignatoryCard = ({ 
  signatory_details: rawSignatoryDetails, 
  signatory_history = {},
  signatoryData,
  objectId, 
  taskId, 
  modelName, 
  status, 
  uiPermissions = {}, 
  api = null,
  onActionSuccess,
  isHrm = false,
  taskType: propTaskType,
  asModal = false,
  onModalClose,
  onChildModalToggle,
}) => {
  const signatory_details = rawSignatoryDetails || signatoryData || {}
  const isWrapped = Boolean((isHrm || signatory_details?.success === true) && signatory_details?.success === true && signatory_details?.data)
  const actualDetails = isWrapped ? signatory_details.data : signatory_details
  const taskType = (isWrapped && signatory_details.task_type) ? signatory_details.task_type : propTaskType

  const sanitizedModel = modelName ? String(modelName).trim().toLowerCase().replace(/[\s_-]+/g, '') : ''
  const cleanModelName = MODEL_NAME_ALIAS_MAP[sanitizedModel] || sanitizedModel
  const staticTaskId = cleanModelName ? (signatoryApprovalApi.taskTypes?.[cleanModelName] || null) : null

  const resolvedTaskId = taskId || staticTaskId || (isWrapped ? signatory_details.task_content_type_id : (signatory_details?.task_content_type_id || signatory_details?.task_type_id || null))
  const resolvedObjectId = (isWrapped && signatory_details.task_object_id) ? signatory_details.task_object_id : (objectId || signatory_details?.task_object_id)

  const [activeTaskId, setActiveTaskId] = useState(resolvedTaskId || null)
  const [historyModalOpen, setHistoryModalOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [isHeaderHovered, setIsHeaderHovered] = useState(false)

  useEffect(() => {
    if (resolvedTaskId) {
      setActiveTaskId(resolvedTaskId)
      return
    }

    if (cleanModelName) {
      signatoryApprovalApi
        .getContentType(cleanModelName)
        .then((data) => {
          if (data && Array.isArray(data) && data.length > 0) {
            setActiveTaskId(data[0].id)
          }
        })
        .catch((err) => console.error('Failed to fetch contentType id for model:', cleanModelName, err))
    }
  }, [resolvedTaskId, cleanModelName])

  const [activeModal, setActiveModal] = useState(null)
  const [selectedPk, setSelectedPk] = useState(null)
  const [comment, setComment] = useState('')
  const [modalError, setModalError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    const isChildOpen = historyModalOpen || !!activeModal;
    onChildModalToggle?.(isChildOpen);
  }, [historyModalOpen, activeModal, onChildModalToggle]);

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

    const taskObjectId = resolvedObjectId || objectId
    const approvalRecordId = selectedPk

    let actionFn;
    if (isHrm && api) {
      // HRM custom API handler
      const hrmApiMap = {
        approve: () => (api.approve ? api.approve(approvalRecordId, c) : signatoryApprovalApi.approve(approvalRecordId, c, true)),
        reject: () => (api.reject ? api.reject(approvalRecordId, c) : signatoryApprovalApi.reject(approvalRecordId, c, true)),
        overrideApprove: () => {
          if (api.overrideApprove) return api.overrideApprove(taskObjectId, c)
          if (!activeTaskId) throw new Error('Task ID is not defined')
          return signatoryApprovalApi.overrideApprove(activeTaskId, taskObjectId, c, true, taskType)
        },
        overrideReject: () => {
          if (api.overrideReject) return api.overrideReject(taskObjectId, c)
          if (!activeTaskId) throw new Error('Task ID is not defined')
          return signatoryApprovalApi.overrideReject(activeTaskId, taskObjectId, c, true, taskType)
        },
      }
      actionFn = hrmApiMap[activeModal]
    } else {
      // Standard ERP Signatory Flow
      const erpApiMap = {
        approve: () => signatoryApprovalApi.approve(approvalRecordId, c, false),
        reject: () => signatoryApprovalApi.reject(approvalRecordId, c, false),
        overrideApprove: () => {
          if (!activeTaskId) throw new Error('Task ID is not defined for model approval override')
          return signatoryApprovalApi.overrideApprove(activeTaskId, taskObjectId, c, false)
        },
        overrideReject: () => {
          if (!activeTaskId) throw new Error('Task ID is not defined for model approval override')
          return signatoryApprovalApi.overrideReject(activeTaskId, taskObjectId, c, false)
        },
      }
      actionFn = erpApiMap[activeModal]
    }

    const { label } = SIGNATORY_ACTIONS.find((a) => a.key === activeModal) || { label: 'update' }
    setActionLoading(true)
    try {
      if (!actionFn) throw new Error(`Unknown action: ${activeModal}`)
      const res = await actionFn()
      closeModal()
      if (typeof onActionSuccess === 'function') {
        await onActionSuccess(res)
      }
    } catch (err) {
      const errMsg = err.message || `Failed to ${label} record`
      showToast(errMsg, 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [comment, activeModal, selectedPk, resolvedObjectId, objectId, activeTaskId, onActionSuccess, isHrm, taskType, api])

  const isFinalized = status === 'POSTED' || status === 'Approved' || status === 'APPROVED'
  const layers = Object.entries(actualDetails || {}).sort(([a], [b]) => Number(a) - Number(b))

  // Guard: If there are no signatories defined, we don't render the card at all
  if (layers.length === 0 || !actualDetails || !actualDetails['1']) {
    return null
  }
  const totalLayers = layers.length
  const resolvedLayers = isFinalized
    ? totalLayers
    : layers.filter(([, emps]) => normalizeEmployeeGroup(emps).some((e) => e.status === 'Approved' || e.status === 'Rejected')).length
  const activeSignCfg = activeModal && SIGNATORY_KEYS.has(activeModal) ? SIGNATORY_ACTIONS.find((a) => a.key === activeModal) : null

  const lastLayerEmployees = normalizeEmployeeGroup(layers[layers.length - 1]?.[1])
  const lastLayerStatus = lastLayerEmployees[0]?.layer_final_status || lastLayerEmployees[0]?.status || 'Pending'
  const { bg: lastLayerBg, text: lastLayerText, icon: lastLayerIcon } = getStatus(lastLayerStatus)

  const historyResults = signatory_history?.results || []

  const layersContent = (
    <div className="d-flex flex-column gap-1">
      {layers.length === 0 ? (
        <span className="text-muted small">No signatories assigned.</span>
      ) : (
        layers.map(([seq, employees]) => (
          <LayerCard
            key={seq}
            seq={seq}
            employees={employees}
            uiPermissions={uiPermissions}
            onAction={handleOpenModal}
            actionLoading={actionLoading}
          />
        ))
      )}
    </div>
  )

  const headerRow = (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 w-100">
      <div className="d-flex align-items-center gap-2 flex-wrap min-w-0">
        <span className="fw-medium d-flex align-items-center gap-2 text-nowrap">
          <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-16 text-primary" />
          Signatory Approval
        </span>
        <Button
          variant="soft-secondary"
          size="sm"
          className="rounded-pill px-2 py-0 border-0 d-inline-flex align-items-center text-nowrap"
          style={{ fontSize: 10, height: 20 }}
          onClick={(e) => {
            e.stopPropagation()
            setHistoryModalOpen(true)
          }}
        >
          <IconifyIcon icon="solar:history-broken" className="" style={{ marginRight: '2px', marginTop: '1px' }}/>
          History
        </Button>
      </div>
      <div className="d-flex align-items-center gap-2 flex-wrap ms-auto ms-sm-0">
        {totalLayers > 0 && (
          <>
            <StatusBadge value={lastLayerStatus} style={{ fontSize: 10, padding: '2px 6px' }} />
            <span className="text-muted small text-nowrap">
              {resolvedLayers}/{totalLayers} layers
            </span>
          </>
        )}
        {!asModal && (
          <IconifyIcon
            icon="solar:alt-arrow-down-broken"
            className="text-muted fs-16"
            style={{
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease-in-out'
            }}
          />
        )}
        {asModal && (
          <button
            type="button"
            className="btn-close ms-1"
            aria-label="Close"
            onClick={onModalClose}
          />
        )}
      </div>
    </div>
  )

  return (
    <>
      {asModal ? (
        <div className="d-flex flex-column gap-2">
          {headerRow}
          <hr className="my-1" />
          {layersContent}
        </div>
      ) : (
        <Card className={`border border-secondary-subtle ${expanded ? 'h-100' : ''}`}>
          <CardHeader
            className={`py-2 user-select-none bg-body-secondary bg-opacity-25 ${expanded ? 'border-bottom border-secondary-subtle' : ''}`}
            style={{
              cursor: 'pointer',
              backgroundColor: isHeaderHovered ? 'var(--bs-tertiary-bg)' : undefined,
              transition: 'background-color 0.15s ease-in-out'
            }}
            onClick={() => setExpanded(prev => !prev)}
            onMouseEnter={() => setIsHeaderHovered(true)}
            onMouseLeave={() => setIsHeaderHovered(false)}
          >
            {headerRow}
          </CardHeader>
          <Collapse in={expanded}>
            <div>
              <CardBody className="d-flex flex-column gap-1">
                {layersContent}
              </CardBody>
            </div>
          </Collapse>
        </Card>
      )}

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
