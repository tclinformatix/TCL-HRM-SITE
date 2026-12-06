import React, { useState, useEffect } from 'react'
import { Col, Form, OverlayTrigger, Popover } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import { guideAnchor } from '@/core'
import { usePurchaseOrderLineItems } from '../hooks/usePurchaseOrderLineItems'
import { usePurchaseOrderLineItemsTableConfig } from '../hooks/usePurchaseOrderLineItemsTableConfig'
import { purchaseOrderApi } from '../utils/purchaseOrderApi'
import { computeApiLine, formatPct, round3, sumLines } from '../utils/poCalculations'
import { formatAmount } from '@/utils/numberFormatter'

const FooterAmount = ({ sign, value, strong }) => (
  <span className={`font-monospace ${strong ? 'fw-bold text-primary fs-14' : 'fw-semibold'} ${value < 0 ? 'text-danger' : ''}`}>
    {sign && value ? `${sign} ` : ''}{formatAmount(value)}
  </span>
)

const HowTotalsWork = ({ record }) => (
  <OverlayTrigger
    trigger={['hover', 'focus']}
    placement="bottom-end"
    overlay={
      <Popover style={{ maxWidth: 380 }}>
        <Popover.Header as="div" className="fs-12 fw-semibold py-2">How purchase order totals work</Popover.Header>
        <Popover.Body className="py-2 fs-12">
          <ol className="ps-3 mb-2">
            <li className="mb-1"><b>Gross</b> = quantity × unit price.</li>
            <li className="mb-1">The <b>line discount</b> is subtracted → the taxable value.</li>
            <li className="mb-1">
              <b>VAT</b> is <span className="text-success">added</span> and <b>AIT</b> is{' '}
              <span className="text-danger">withheld</span> — both at <i>that line&apos;s own rate</i>, on the
              discounted value → <b>Line Total</b>.
            </li>
            <li className="mb-1">
              In the Financial Summary, each PO-level <b>adjustment</b> is added or deducted once →{' '}
              <b>Net Payable</b> (after the subtotal after VAT and AIT). Those marked <i>part of item cost</i> are also spread over the lines by
              value, so they land in the stock cost when goods are received.
            </li>
          </ol>
          <div className="text-muted border-top pt-2">
            The PO&apos;s VAT {formatPct(record?.default_value_added_tax_percentage)} / AIT {formatPct(record?.default_advance_income_tax_percentage)}{' '}
            are <b>defaults</b> that pre-fill new lines. They are not applied on top of the lines. Rates that differ
            from the default are highlighted in amber.
          </div>
        </Popover.Body>
      </Popover>
    }
  >
    <button type="button" className="btn btn-sm btn-soft-info d-inline-flex align-items-center" style={{ cursor: 'help' }}>
      <IconifyIcon icon="solar:calculator-minimalistic-broken" className="me-1" />
      How totals work
    </button>
  </OverlayTrigger>
)

const PurchaseOrderLineItemsSection = ({
  id,
  companyId,
  record,
  items,
  creationMode,
  lineItemCan,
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
    lineChallanId,
    setLineChallanId,
    shopBills,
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

  // Line add / edit / delete is DRAFT-only on the backend (header edits also allow REJECTED).
  const linesEditable = record?.status === 'DRAFT'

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

  const { columns, actions, excludedColumns, liveCalc } = usePurchaseOrderLineItemsTableConfig({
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
    lineChallanId,
    setLineChallanId,
    shopBills,
    lineDesc,
    setLineDesc,
    submitting,
    linesEditable,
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

  // Column totals under the table. While a row is being edited (or added) the footer uses the
  // live figures, so the user sees the effect on the PO before saving.
  const isPreview = editingLineItemId !== null
  const columnTotals = React.useMemo(() => {
    const lines = items.map((item) => (
      item.id === editingLineItemId
        ? liveCalc
        : {
            ...computeApiLine(item),
            vat: round3(item.value_added_tax_amount),
            ait: round3(item.advance_income_tax_amount),
            total: round3(item.line_total),
          }
    ))
    if (editingLineItemId === 'new') lines.push(liveCalc)
    return sumLines(lines)
  }, [items, editingLineItemId, liveCalc])

  const stockCostTotal = React.useMemo(() => {
    const allocation = record?.cost_allocation
    if (!allocation) return null
    return round3(Object.values(allocation).reduce((sum, line) => sum + Number(line.item_cost || 0), 0))
  }, [record?.cost_allocation])

  const footerCells = React.useMemo(() => {
    const cell = (content, extra = {}) => ({
      content,
      colSpan: 1,
      align: 'end',
      className: 'bg-light-subtle align-middle',
      ...extra,
    })
    return [
      cell(
        <span className="fw-bold fs-13">
          {isPreview && <span className="badge bg-primary-subtle text-primary me-2 fw-medium">Preview incl. unsaved row</span>}
          Totals{record.purchase_currency_code ? ` (${record.purchase_currency_code})` : ''}
        </span>,
        { colSpan: record?.settlement_mode === 'EMPLOYEE' ? 5 : 4 } // serial, [shop bill], item, qty, unit price
      ),
      cell(<FooterAmount value={columnTotals.gross} />),
      cell(<FooterAmount sign="+" value={columnTotals.vat} />),
      cell(<FooterAmount sign="−" value={columnTotals.ait} />),
      cell(<FooterAmount sign="−" value={columnTotals.discount} />),
      cell(<FooterAmount value={columnTotals.total} strong />),
      cell(
        stockCostTotal != null
          ? <span className="font-monospace text-muted fs-12" title="Σ item cost: the value these lines add to stock when fully received">{formatAmount(stockCostTotal)}</span>
          : null
      ),
      cell(null, { colSpan: 2, className: 'bg-light-subtle' }), // remarks, actions
    ]
  }, [record.purchase_currency_code, record?.settlement_mode, columnTotals, isPreview, stockCostTotal])

  return (
    <>
      <Col xs={12} {...guideAnchor('purchase-order/detail.lines')}>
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
              <>
                {items.length > 0 && <HowTotalsWork record={record} />}
                {(lineItemCan.auditViewModel || lineItemCan.auditView) && (
                  <ModelHistoryButton
                    size="sm"
                    className="d-inline-flex align-items-center"
                    onClick={handleViewModelHistory}
                  >
                    Model History
                  </ModelHistoryButton>
                )}
                {creationMode === 'direct' && lineItemCan.create && linesEditable && editingLineItemId !== 'new' && (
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
            )}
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
            headerActions={linesEditable && lineItemCan.update && selectedExcludedIds.length > 0 ? (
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
