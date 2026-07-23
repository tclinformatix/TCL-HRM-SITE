'use client'

import { useState, useCallback } from 'react'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import CapabilityMetaModal from '../modals/CapabilityMetaModal'
import { useVendorCapabilityTableConfig } from '../hooks/useVendorCapabilityTableConfig'
import { vendorApi } from '../utils/vendorApi'

/**
 * Capabilities are *tagged* from the vendor form; this tab is where their
 * sourcing metadata (price / lead time / preferred / notes) is maintained.
 */
const VendorCapabilitiesTab = ({ vendorId, companyId, capabilities, can, onChanged, onEditTags }) => {
  const [selected, setSelected] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const metaModal = useModal()
  const removeConfirm = useModal()

  const onEdit = useCallback((record) => {
    setSelected(record)
    metaModal.show()
  }, [metaModal])

  const onDelete = useCallback((record) => {
    setSelected(record)
    removeConfirm.show()
  }, [removeConfirm])

  const onTogglePreferred = useCallback(async (record) => {
    try {
      await vendorApi.vendors.updateCapability(vendorId, companyId, {
        capability_id: record.id,
        capability_type: record.capability_type,
        is_preferred: !record.is_preferred,
      })
      onChanged?.()
    } catch (err) {
      showToast(err.message || 'Update failed', 'danger')
    }
  }, [vendorId, companyId, onChanged])

  const onRemoveConfirm = async () => {
    setSubmitting(true)
    try {
      await vendorApi.vendors.removeCapability(vendorId, companyId, selected.id)
      showToast('Capability removed', 'success')
      removeConfirm.hide()
      onChanged?.()
    } catch (err) {
      showToast(err.message || 'Remove failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions } = useVendorCapabilityTableConfig({
    can, onEdit, onDelete, onTogglePreferred,
  })

  return (
    <>
      <div className="d-flex align-items-center gap-1 px-3 pt-2 text-muted fs-12">
        <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
        Add or remove what this vendor delivers from
        <span
          role="button"
          className="text-primary fw-semibold text-decoration-underline"
          onClick={onEditTags}
        >
          Edit Vendor
        </span>
        . Set price and lead time here.
      </div>

      <SmartTableSection
        data={capabilities}
        columns={columns}
        actions={actions}
        company={companyId || vendorId}
        label="Vendor Capabilities"
        titleIcon="solar:box-broken"
        recordCount={capabilities.length}
        showSerial={false}
        bordered
        searchActions={
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:pen-2-broken"
            disabled={!can.canUpdate}
            onClick={onEditTags}
          >
            Edit Capabilities
          </AppButton>
        }
        emptyText="Nothing tagged yet — tag items from Edit Vendor."
      />

      <CapabilityMetaModal
        show={metaModal.open}
        onHide={metaModal.hide}
        vendorId={vendorId}
        companyId={companyId}
        capability={selected}
        onSaved={() => { metaModal.hide(); onChanged?.() }}
      />

      <ActionConfirmModal
        show={removeConfirm.open}
        onHide={removeConfirm.hide}
        onConfirm={onRemoveConfirm}
        actionName="Remove"
        variant="danger"
        icon="solar:close-circle-broken"
        message="Remove this capability from the vendor?"
        itemName={selected?.target_label || selected?.custom_label}
        submitting={submitting}
      />
    </>
  )
}

export default VendorCapabilitiesTab
