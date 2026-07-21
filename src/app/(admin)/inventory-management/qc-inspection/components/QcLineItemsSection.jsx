import React, { useState } from 'react'
import { Spinner } from 'react-bootstrap'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { useQcLineItemsTableConfig } from '../hooks/useQcLineItemsTableConfig'
import { qcApi } from '../utils/qcApi'

export const QcLineItemsSection = ({
  isEditing = false,
  setIsEditing = () => {},
  setLineItemsData = () => {},
  filteredLineItems = [],
  dispositionOptions = [],
  submitting = false,
  searchText = '',
  setSearchText = () => {},
  canUpdate = false,
  canAuditView = false,
  canAuditViewModel = false,
  status = '',
  handleSubmitEdit = () => {},
  handleCancelEdit = () => {},
}) => {
  const [selectedLine, setSelectedLine] = useState(null)
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()

  const handleStartLineHistory = (line) => {
    setSelectedLine(line)
    lineHistoryModal.show()
  }

  const { columns: lineItemColumns, actions: lineItemActions } = useQcLineItemsTableConfig({
    isEditing,
    setLineItemsData,
    dispositionOptions,
    submitting,
    canAuditView,
    onLineHistory: handleStartLineHistory,
  })

  const isDraft = status === 'DRAFT'

  const searchActions = (
    <>
      <ModelHistoryButton
        show={canAuditViewModel && !isEditing}
        onClick={lineModelHistoryModal.show}
      />

      {!isEditing ? (
        isDraft && canUpdate && (
          <AppButton
            variant="soft-warning"
            size="sm"
            className="d-inline-flex align-items-center text-nowrap gap-1"
            onClick={() => setIsEditing(true)}
          >
            <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
            <span>Record Result</span>
          </AppButton>
        )
      ) : (
        <>
          <AppButton
            variant="primary"
            size="sm"
            className="d-inline-flex align-items-center text-nowrap gap-1"
            onClick={handleSubmitEdit}
            disabled={submitting}
          >
            {submitting ? (
              <Spinner animation="border" size="sm" />
            ) : (
              <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
            )}
            <span>Record Result</span>
          </AppButton>
          <AppButton
            variant="light"
            size="sm"
            className="d-inline-flex align-items-center text-nowrap"
            onClick={handleCancelEdit}
            disabled={submitting}
          >
            Cancel
          </AppButton>
        </>
      )}
    </>
  )

  return (
    <>
      <SmartTableSection
        data={filteredLineItems}
        columns={lineItemColumns}
        actions={lineItemActions}
        company="details"
        label="Line Items"
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search by SKU, quantity, remarks..."
        searchWidth={280}
        searchActions={searchActions}
        showSerial
        bordered
        emptyText="No line items found."
      />

      <RecordHistoryModal
        show={lineHistoryModal.open}
        onHide={() => {
          lineHistoryModal.hide()
          setSelectedLine(null)
        }}
        fetchData={() => qcApi.getLineHistory(selectedLine?.id)}
        modelName={selectedLine ? `Line Item: ${selectedLine.item_name || ''}` : ''}
      />

      <HistoryViewModal
        show={lineModelHistoryModal.open}
        onHide={lineModelHistoryModal.hide}
        fetchData={qcApi.getLineModelHistory}
        modelName="QC Inspection Line Items"
      />
    </>
  )
}
