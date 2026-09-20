import React, { useState, useEffect } from 'react'
import { Col, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import { usePurchaseOrderLineItems } from '../hooks/usePurchaseOrderLineItems'
import { usePurchaseOrderLineItemsTableConfig } from '../hooks/usePurchaseOrderLineItemsTableConfig'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'

const PurchaseOrderLineItemsSection = ({
  id,
  companyId,
  record,
  items,
  isEditable,
  creationMode,
  lineItemCan,
  formatCurrency,
  fetchDetails,
}) => {
  const [selectedExcludedIds, setSelectedExcludedIds] = useState([])
  const [showIncludeConfirm, setShowIncludeConfirm] = useState(false)
  const [linesToInclude, setLinesToInclude] = useState([])
  const [editingLineItemId, setEditingLineItemId] = useState(null)
  const [excludedRowEdits, setExcludedRowEdits] = useState({})

  const {
    deleteLineItemModal,
    lineItemHistoryModal,
    lineItemModelHistoryModal,
    lineItemIdVal,
    setLineItemIdVal,
    lineUnitIdVal,
    setLineUnitIdVal,
    lineQty,
    setLineQty,
    lineUnitPrice,
    setLineUnitPrice,
    lineDesc,
    setLineDesc,
    lineVatPercent,
    setLineVatPercent,
    lineAitPercent,
    setLineAitPercent,
    lineDiscount,
    setLineDiscount,
    itemOptions,
    uomOptions,
    submitting,
    actionLoading,
    handleStartAddLineItem,
    handleStartEditLineItem,
    handleSaveLineItem,
    handleStartDeleteLineItem,
    handleDeleteLineItemConfirm,
    handleViewLineItemHistory,
    handleViewModelHistory,
    handleIncludeExcludedLines,
    historyLineItemId,
  } = usePurchaseOrderLineItems(id, companyId, record, fetchDetails)

  useEffect(() => {
    setSelectedExcludedIds([])
    setExcludedRowEdits({})
  }, [record?.excluded_lines])

  useEffect(() => {
    setEditingLineItemId(null)
  }, [items])

  const allExcludedIds = record?.excluded_lines?.map((l) => l.id) || []
  const isAllSelected = allExcludedIds.length > 0 && selectedExcludedIds.length === allExcludedIds.length

  const handleSelectAllToggle = () => {
    if (isAllSelected) {
      setSelectedExcludedIds([])
      setExcludedRowEdits({})
    } else {
      const allIds = record.excluded_lines.map((l) => l.id)
      setSelectedExcludedIds(allIds)
      const newEdits = {}
      record.excluded_lines.forEach((line) => {
        newEdits[line.id] = {
          ordered_quantity: line.ordered_quantity ?? '',
          unit_price: line.unit_price ?? '',
          value_added_tax_percentage: line.value_added_tax_percentage ?? '0.000',
          advance_income_tax_percentage: line.advance_income_tax_percentage ?? '0.000',
          discount_amount: line.discount_amount ?? '0.000',
          description: line.description || '',
        }
      })
      setExcludedRowEdits(newEdits)
    }
  }

  const handleRowSelectToggle = (line) => {
    const isSelected = selectedExcludedIds.includes(line.id)
    if (isSelected) {
      setSelectedExcludedIds((prev) => prev.filter((x) => x !== line.id))
      setExcludedRowEdits((prev) => {
        const copy = { ...prev }
        delete copy[line.id]
        return copy
      })
    } else {
      setSelectedExcludedIds((prev) => [...prev, line.id])
      setExcludedRowEdits((prev) => ({
        ...prev,
        [line.id]: {
          ordered_quantity: line.ordered_quantity ?? '',
          unit_price: line.unit_price ?? '',
          value_added_tax_percentage: line.value_added_tax_percentage ?? '0.000',
          advance_income_tax_percentage: line.advance_income_tax_percentage ?? '0.000',
          discount_amount: line.discount_amount ?? '0.000',
          description: line.description || '',
        },
      }))
    }
  }

  const handleExcludedRowEdit = (lineId, field, value) => {
    setExcludedRowEdits((prev) => ({
      ...prev,
      [lineId]: {
        ...prev[lineId],
        [field]: value,
      },
    }))
  }

  const handleStartIncludeSelected = () => {
    const selectedLines = record.excluded_lines.filter((l) => selectedExcludedIds.includes(l.id))
    setLinesToInclude(selectedLines)
    setShowIncludeConfirm(true)
  }

  const handleConfirmInclude = async () => {
    setShowIncludeConfirm(false)
    const linesToSubmit = linesToInclude.map((line) => {
      const edit = excludedRowEdits[line.id] || {}
      return {
        ...line,
        ordered_quantity: edit.ordered_quantity !== undefined && edit.ordered_quantity !== '' ? edit.ordered_quantity : line.ordered_quantity,
        unit_price: edit.unit_price !== undefined && edit.unit_price !== '' ? edit.unit_price : line.unit_price,
        value_added_tax_percentage: edit.value_added_tax_percentage !== undefined && edit.value_added_tax_percentage !== '' ? edit.value_added_tax_percentage : line.value_added_tax_percentage,
        advance_income_tax_percentage: edit.advance_income_tax_percentage !== undefined && edit.advance_income_tax_percentage !== '' ? edit.advance_income_tax_percentage : line.advance_income_tax_percentage,
        discount_amount: edit.discount_amount !== undefined && edit.discount_amount !== '' ? edit.discount_amount : line.discount_amount,
        description: edit.description !== undefined ? edit.description : line.description,
      }
    })
    await handleIncludeExcludedLines(linesToSubmit)
    setSelectedExcludedIds([])
    setExcludedRowEdits({})
  }

  const handleStartEditRow = (item) => {
    setEditingLineItemId(item.id)
    handleStartEditLineItem(item)
  }

  const handleCancelEditRow = () => {
    setEditingLineItemId(null)
  }

  const handleSaveRow = async (e) => {
    if (e && e.preventDefault) e.preventDefault()
    try {
      await handleSaveLineItem(e)
    } catch (err) {
      // hook handles it
    }
  }

  const handleStartAddRow = () => {
    setEditingLineItemId('new')
    handleStartAddLineItem()
  }

  const tableData = React.useMemo(() => {
    if (editingLineItemId === 'new') {
      return [...items, { id: 'new' }]
    }
    return items
  }, [items, editingLineItemId])

  const { columns, actions, excludedColumns } = usePurchaseOrderLineItemsTableConfig({
    editingLineItemId,
    lineItemIdVal,
    setLineItemIdVal,
    itemOptions,
    lineQty,
    setLineQty,
    uomOptions,
    lineUnitIdVal,
    setLineUnitIdVal,
    lineUnitPrice,
    setLineUnitPrice,
    lineVatPercent,
    setLineVatPercent,
    lineAitPercent,
    setLineAitPercent,
    lineDiscount,
    setLineDiscount,
    lineDesc,
    setLineDesc,
    formatCurrency,
    submitting,
    isEditable,
    creationMode,
    lineItemCan,
    record,
    handleStartEditRow,
    handleStartDeleteLineItem,
    handleViewLineItemHistory,
    isAllSelected,
    handleSelectAllToggle,
    actionLoading,
    selectedExcludedIds,
    handleRowSelectToggle,
    excludedRowEdits,
    handleExcludedRowEdit,
  })

  // Cancel callback in table config actions calls setEditingLineItemId(null)
  // Let's hook the cancel action click to handleCancelEditRow
  const tableActions = React.useMemo(() => {
    return actions.map(action => {
      if (action.key === 'cancel') {
        return {
          ...action,
          onClick: () => {
            handleCancelEditRow()
            action.onClick()
          }
        }
      }
      if (action.key === 'save') {
        return {
          ...action,
          onClick: () => handleSaveRow()
        }
      }
      return action
    })
  }, [actions])

  // Footer sums the rows above it. Header-level adjustments (additional discount,
  // other charges) are shown in the Financial Summary on top of this figure.
  const linesTotal = React.useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.line_total) || 0), 0),
    [items]
  )

  const footerCells = React.useMemo(() => {
    return [
      {
        content: <span className="fw-bold fs-14">Lines Total:</span>,
        colSpan: 10,
        align: 'end',
        className: 'bg-light-subtle py-2 align-middle',
      },
      {
        content: (
          <span className="fw-bold text-primary fs-14">
            {record.purchase_currency_code || 'BDT'} {formatCurrency(linesTotal)}
          </span>
        ),
        colSpan: 1,
        align: 'end',
        className: 'bg-light-subtle align-middle pr-2',
      },
      {
        content: null,
        colSpan: 2,
        className: 'bg-light-subtle',
      }
    ]
  }, [record.purchase_currency_code, linesTotal, formatCurrency])

  return (
    <>
      <Col xs={12}>
        <Form onSubmit={handleSaveRow}>
          <SmartTableSection
            data={tableData}
            columns={columns}
            actions={tableActions}
            company={companyId || record?.company || 'purchase-order'}
            label="Purchase Line Items"
            titleIcon="solar:checklist-minimalistic-broken"
            recordCount={items.length}
            showSerial
            bordered
            emptyText="No line items for this purchase order."
            footerCells={items.length > 0 ? footerCells : null}
            searchActions={(
              lineItemCan.auditViewModel ||
              lineItemCan.auditView ||
              (creationMode === 'direct' && lineItemCan.create && isEditable && editingLineItemId !== 'new')
            ) ? (
              <>
                {(lineItemCan.auditViewModel || lineItemCan.auditView) && (
                  <ModelHistoryButton
                    size="sm"
                    className="d-inline-flex align-items-center"
                    onClick={handleViewModelHistory}
                  >
                    Model History
                  </ModelHistoryButton>
                )}
                {creationMode === 'direct' && lineItemCan.create && isEditable && editingLineItemId !== 'new' && (
                <AppButton
                  type="button"
                  variant="soft-primary"
                  size="sm"
                  className="d-inline-flex align-items-center"
                  onClick={handleStartAddRow}
                >
                  <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                  Add Line Item
                </AppButton>
                )}
              </>
            ) : null}
          />
        </Form>
      </Col>

      {creationMode !== 'direct' && record?.excluded_lines?.length > 0 && (
        <Col xs={12} className="mt-4">
          <SmartTableSection
            data={record.excluded_lines}
            columns={excludedColumns}
            actions={[]}
            company={companyId || record?.company || 'purchase-order'}
            label="Excluded Requisition Lines"
            titleIcon="solar:close-circle-broken"
            recordCount={record.excluded_lines.length}
            showSerial
            bordered
            emptyText="No excluded requisition lines found."
            headerActions={record?.status === 'DRAFT' && lineItemCan.update && selectedExcludedIds.length > 0 ? (
              <AppButton
                type="button"
                variant="soft-success"
                size="sm"
                className="d-inline-flex align-items-center"
                onClick={handleStartIncludeSelected}
                disabled={actionLoading}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                Include Selected ({selectedExcludedIds.length})
              </AppButton>
            ) : null}
          />
        </Col>
      )}

      {/* Line Item Specific History Modal */}
      <RecordHistoryModal
        show={lineItemHistoryModal.open}
        fetchData={() => purchaseOrderApi.getLineItemHistory(historyLineItemId)}
        onHide={lineItemHistoryModal.hide}
        modelName="Line Item"
      />

      {/* Line Items Model History Modal */}
      <RecordHistoryModal
        show={lineItemModelHistoryModal.open}
        fetchData={() => purchaseOrderApi.getLineItemModelHistory()}
        onHide={lineItemModelHistoryModal.hide}
        modelName="Line Items Audit Log"
      />

      {/* Delete Line Item Confirmation Modal */}
      <ActionConfirmModal
        show={deleteLineItemModal.open}
        onHide={deleteLineItemModal.hide}
        actionName={creationMode === 'direct' ? "Delete" : "Deselect"}
        variant="danger"
        message={
          creationMode === 'direct'
            ? "Are you sure you want to delete this line item?"
            : "Are you sure you want to deselect/exclude this line item?"
        }
        onConfirm={handleDeleteLineItemConfirm}
        submitting={actionLoading}
      />

      {/* Include Excluded Line Item(s) Confirmation Modal */}
      <ActionConfirmModal
        show={showIncludeConfirm}
        onHide={() => setShowIncludeConfirm(false)}
        actionName="Include"
        variant="success"
        message={
          linesToInclude.length === 1
            ? "Are you sure you want to include this requisition line item in the Purchase Order?"
            : `Are you sure you want to include the ${linesToInclude.length} selected requisition line items in the Purchase Order?`
        }
        onConfirm={handleConfirmInclude}
        submitting={actionLoading}
      />
    </>
  )
}

export default PurchaseOrderLineItemsSection
