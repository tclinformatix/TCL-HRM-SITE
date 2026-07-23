'use client'

import { useState, useCallback, useMemo } from 'react'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import TypeAssignModal from '../modals/TypeAssignModal'
import { useVendorTypeAssignmentTableConfig } from '../hooks/useVendorTypeAssignmentTableConfig'
import { vendorApi } from '../utils/vendorApi'

const VendorTypesTab = ({ vendorId, companyId, assignments, can, onChanged }) => {
  const [selected, setSelected] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const assignModal = useModal()
  const removeConfirm = useModal()

  const onEdit = useCallback((record) => {
    setSelected(record)
    assignModal.show()
  }, [assignModal])

  const onDelete = useCallback((record) => {
    setSelected(record)
    removeConfirm.show()
  }, [removeConfirm])

  const onRemoveConfirm = async () => {
    setSubmitting(true)
    try {
      await vendorApi.vendors.removeType(vendorId, companyId, selected.id)
      showToast('Vendor type unassigned', 'success')
      removeConfirm.hide()
      onChanged?.()
    } catch (err) {
      showToast(err.message || 'Remove failed', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions } = useVendorTypeAssignmentTableConfig({ can, onEdit, onDelete })

  const searchActions = useMemo(
    () => (
      <AppButton
        variant="soft-primary"
        icon="solar:add-circle-broken"
        disabled={!can.canUpdate}
        onClick={() => { setSelected(null); assignModal.show() }}
      >
        Assign Type
      </AppButton>
    ),
    [can.canUpdate, assignModal],
  )

  return (
    <>
      <SmartTableSection
        data={assignments}
        columns={columns}
        actions={actions}
        company={companyId || vendorId}
        label="Vendor Types"
        titleIcon="solar:tag-broken"
        recordCount={assignments.length}
        showSerial={false}
        bordered
        searchActions={searchActions}
        emptyText="No vendor types assigned."
      />

      <TypeAssignModal
        show={assignModal.open}
        onHide={assignModal.hide}
        vendorId={vendorId}
        companyId={companyId}
        assignment={selected}
        onSaved={() => { assignModal.hide(); onChanged?.() }}
      />

      <ActionConfirmModal
        show={removeConfirm.open}
        onHide={removeConfirm.hide}
        onConfirm={onRemoveConfirm}
        actionName="Unassign"
        variant="danger"
        icon="solar:close-circle-broken"
        message="Remove this vendor type from the vendor?"
        itemName={selected?.vendor_type_name}
        submitting={submitting}
      />
    </>
  )
}

export default VendorTypesTab
