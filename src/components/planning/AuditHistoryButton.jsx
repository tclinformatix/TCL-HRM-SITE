'use client'

import { useState } from 'react'
import AppButton from '@/components/ui/AppButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'

/**
 * AuditHistoryButton — drop-in button that opens RecordHistoryModal for any record, wired to its
 * `get-<x>-history` endpoint (frontend doc `00 §7`). Self-contained: owns the modal state so a
 * screen just renders <AuditHistoryButton fetchData={...} modelName="Portfolio" />.
 *
 * @param {function} fetchData - async () => history records (per-object or model history)
 * @param {string} modelName   - label shown in the modal header
 * @param {string} [label]
 * @param {string} [icon]
 * @param {string} [variant]
 * @param {boolean}[show]       - permission gate; renders nothing when false
 */
const AuditHistoryButton = ({
  fetchData,
  modelName = 'Record',
  label = 'Record Audit History',
  icon = 'solar:history-broken',
  variant = 'soft-secondary',
  show = true,
  iconOnly = false,
}) => {
  const [open, setOpen] = useState(false)
  if (!show) return null

  return (
    <>
      <AppButton variant={variant} size="sm" icon={icon} onClick={() => setOpen(true)} title={`${modelName} History`}>
        {iconOnly ? '' : label}
      </AppButton>
      <RecordHistoryModal show={open} fetchData={fetchData} onHide={() => setOpen(false)} modelName={modelName} />
    </>
  )
}

export default AuditHistoryButton
