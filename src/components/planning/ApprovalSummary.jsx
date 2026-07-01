'use client'

import { useEffect, useState } from 'react'
import { Badge } from 'react-bootstrap'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'

/**
 * ApprovalSummary — compact signatory approval status line for a record (frontend doc `00 §5`).
 * The planning detail endpoints don't embed `signatory_details`, so (as with Scope/Budget) we
 * resolve the content type via `getContentType(modelName)` and read the layer SUMMARY via
 * `getTaskStatus(ctId, objId)` — {status, total_layers, approved_count, pending_count, rejected_count}.
 * Renders nothing for draft/empty records. Full layer-level approve/reject lives in the approval inbox.
 *
 * @param {string} modelName - backend model (e.g. "Contract", "InterimPaymentCertificate")
 * @param {string} objectId  - record UUID
 * @param {string} status    - record status (only fetches once submitted/non-draft)
 * @param {number} [refreshKey] - bump to re-fetch after an action
 */
const ACTIVE = ['submitted', 'under_review', 'certified', 'approved', 'active', 'posted_to_ap', 'invoiced', 'frozen', 'implemented']

const ApprovalSummary = ({ modelName, objectId, status, refreshKey }) => {
  const [ctId, setCtId] = useState(null)
  const [taskStatus, setTaskStatus] = useState(null)

  useEffect(() => {
    signatoryApprovalApi.getContentType(modelName).then((d) => {
      if (Array.isArray(d) && d.length) setCtId(d[0].id)
    }).catch(() => {})
  }, [modelName])

  useEffect(() => {
    if (!ctId || !objectId || !ACTIVE.includes(status)) { setTaskStatus(null); return }
    signatoryApprovalApi.getTaskStatus(ctId, objectId).then(setTaskStatus).catch(() => setTaskStatus(null))
  }, [ctId, objectId, status, refreshKey])

  if (!taskStatus) return null
  return (
    <div className="d-flex flex-wrap align-items-center gap-2">
      <span className="text-muted small">Approval:</span>
      <Badge bg="light" className="text-dark border text-capitalize">{taskStatus.status || '—'}</Badge>
      <span className="text-muted small">{taskStatus.approved_count ?? 0}/{taskStatus.total_layers ?? 0} layers approved</span>
      {taskStatus.pending_count ? <Badge bg="warning">{taskStatus.pending_count} pending</Badge> : null}
      {taskStatus.rejected_count ? <Badge bg="danger">{taskStatus.rejected_count} rejected</Badge> : null}
    </div>
  )
}

export default ApprovalSummary
