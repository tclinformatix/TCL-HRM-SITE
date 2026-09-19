import React, { useState, useMemo } from 'react'
import { Card, CardHeader, CardBody, Form } from 'react-bootstrap'
import TableView from '@/components/table/TableView'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { grnApi } from '../utils/grnApi'
import { useGrnLineItemsTableConfig } from '../hooks/useGrnLineItemsTableConfig'

export const GrnLineItemsSection = ({
  grnId,
  lineItems,
  isDraft,
  can,
  loadDetails,
}) => {
  const [editingLineItemId, setEditingLineItemId] = useState(null)
  const [selectedLine, setSelectedLine] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const deleteLineModal = useModal()
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()

  const [lineFormData, setLineFormData] = useState({
    received_quantity: '',
    challan_quantity: '',
    transport_cost: '0.00',
    load_unload_cost: '0.00',
    remarks: '',
  })

  const handleStartEditLine = (line) => {
    setEditingLineItemId(line.id)
    setSelectedLine(line)
    setLineFormData({
      received_quantity: line.received_quantity || '',
      challan_quantity: line.challan_quantity ?? '',
      transport_cost: line.transport_cost || '0.00',
      load_unload_cost: line.load_unload_cost || '0.00',
      remarks: line.remarks || '',
    })
  }

  const handleSaveLineItem = async (e) => {
    if (e && e.preventDefault) e.preventDefault()
    if (!selectedLine) return
    const qty = Number(lineFormData.received_quantity)
    if (qty <= 0) {
      showToast('Received quantity must be greater than 0.', 'warning')
      return
    }
    const maxQty = Number(selectedLine.po_ordered_quantity || selectedLine.ordered_quantity || 0)
    if (qty > maxQty) {
      showToast(`Received quantity cannot exceed ordered quantity (${maxQty}).`, 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        received_quantity: String(qty.toFixed(3)),
        challan_quantity: lineFormData.challan_quantity === '' || lineFormData.challan_quantity == null
          ? null
          : String(Number(lineFormData.challan_quantity).toFixed(3)),
        transport_cost: String(Number(lineFormData.transport_cost || 0).toFixed(3)),
        load_unload_cost: String(Number(lineFormData.load_unload_cost || 0).toFixed(3)),
        remarks: lineFormData.remarks ? lineFormData.remarks.trim() : null,
      }

      await grnApi.updateLineItem(grnId, selectedLine.id, payload)
      showToast('Line item updated successfully.', 'success')
      setEditingLineItemId(null)
      setSelectedLine(null)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update line item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStartDeleteLine = (line) => {
    setSelectedLine(line)
    deleteLineModal.show()
  }

  const handleDeleteLineConfirm = async () => {
    if (!selectedLine) return
    setSubmitting(true)
    try {
      await grnApi.deleteLineItem(grnId, selectedLine.id)
      showToast('Line item deleted successfully.', 'success')
      deleteLineModal.hide()
      setSelectedLine(null)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to delete line item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStartLineHistory = (line) => {
    setSelectedLine(line)
    lineHistoryModal.show()
  }

  const { columns: lineItemColumns, actions: lineItemActions } = useGrnLineItemsTableConfig({
    isDraft,
    can,
    editingLineItemId,
    lineFormData,
    setLineFormData,
    submitting,
    onStartEditLine: handleStartEditLine,
    onDeleteLine: handleStartDeleteLine,
    onLineHistory: handleStartLineHistory,
  })

  const tableActions = useMemo(() => {
    return lineItemActions.map((action) => {
      if (action.key === 'cancel') {
        return {
          ...action,
          onClick: () => {
            setEditingLineItemId(null)
            setSelectedLine(null)
          },
        }
      }
      if (action.key === 'save') {
        return {
          ...action,
          onClick: () => handleSaveLineItem(),
        }
      }
      return action
    })
  }, [lineItemActions])

  return (
    <>
      <Card>
        <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between">
          <h6 className="mb-0">Line Items</h6>
          <ModelHistoryButton
            show={can?.auditView}
            onClick={lineModelHistoryModal.show}
          />
        </CardHeader>
        <CardBody className="p-0">
          <Form onSubmit={handleSaveLineItem}>
            <TableView
              data={lineItems}
              columns={lineItemColumns}
              actions={tableActions}
              showSerial={false}
              bordered={true}
              emptyText="No line items found."
            />
          </Form>
        </CardBody>
      </Card>

      <ActionConfirmModal
        show={deleteLineModal.open}
        onHide={() => {
          deleteLineModal.hide()
          setSelectedLine(null)
        }}
        onConfirm={handleDeleteLineConfirm}
        actionName="Delete"
        variant="danger"
        message="Are you sure you want to delete this line item from the GRN?"
        submitting={submitting}
      />

      <RecordHistoryModal
        show={lineHistoryModal.open}
        onHide={() => {
          lineHistoryModal.hide()
          setSelectedLine(null)
        }}
        fetchData={() => grnApi.getLineHistory(selectedLine?.id)}
        modelName={`Line Item: ${selectedLine?.item_name || ''}`}
      />

      <HistoryViewModal
        show={lineModelHistoryModal.open}
        onHide={lineModelHistoryModal.hide}
        fetchData={grnApi.getLineModelHistory}
        modelName="GRN Line Items"
      />
    </>
  )
}
