import React, { useState, useEffect } from 'react'
import { Card, CardBody, Col, Table, Badge, Form, Alert, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { usePurchaseOrderLineItems } from '../hooks/usePurchaseOrderLineItems'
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
    actionError,
    setActionError,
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
    e.preventDefault()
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

  return (
    <>
      <Col xs={12}>
        <Card className="border shadow-none">
          <CardBody className="p-4">
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
              <h5 className="card-title text-dark mb-0 fw-semibold d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:checklist-minimalistic-broken" className="text-primary fs-20" />
                Purchase Line Items
                <Badge bg="light" text="dark" className="border ms-1">
                  {items.length}
                </Badge>
              </h5>
              <div className="d-flex gap-2">
                {(lineItemCan.auditViewModel || lineItemCan.auditView) && (
                  <Button
                    variant="soft-secondary"
                    size="sm"
                    className="d-inline-flex align-items-center"
                    onClick={handleViewModelHistory}
                  >
                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                    Model History
                  </Button>
                )}
              </div>
            </div>

            {actionError && (
              <Alert variant="danger" dismissible onClose={() => setActionError('')} className="mb-3">
                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                {actionError}
              </Alert>
            )}

            <div className="table-responsive">
              <Form onSubmit={handleSaveRow}>
                <Table className="table-sm table-bordered table-hover mb-0 align-middle fs-13">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: 50 }} className="text-center">#</th>
                      <th>Item Name</th>
                      <th>SKU / Code</th>
                      <th className="text-end" style={{ width: 100 }}>Ordered Qty</th>
                      <th className="text-end" style={{ width: 110 }}>Unit Price</th>
                      <th className="text-end" style={{ width: 90 }}>VAT %</th>
                      <th className="text-end" style={{ width: 110 }}>VAT Amount</th>
                      <th className="text-end" style={{ width: 90 }}>AIT %</th>
                      <th className="text-end" style={{ width: 110 }}>AIT Amount</th>
                      <th className="text-end" style={{ width: 100 }}>Discount</th>
                      <th className="text-end" style={{ width: 120 }}>Line Total</th>
                      <th style={{ width: 300, minWidth: 300 }}>Remarks</th>
                      {(lineItemCan.update || lineItemCan.auditView || (lineItemCan.delete && record?.status === 'DRAFT')) && (
                        <th style={{ width: 120 }} className="text-center">Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {items.length === 0 && editingLineItemId !== 'new' ? (
                      <tr>
                        <td
                          colSpan={
                            lineItemCan.update || lineItemCan.auditView || (lineItemCan.delete && record?.status === 'DRAFT')
                              ? 13
                              : 12
                          }
                          className="text-center py-5 text-muted"
                        >
                          <IconifyIcon icon="solar:box-broken" className="fs-32 d-block mx-auto mb-2 opacity-50" />
                          No line items for this purchase order.
                        </td>
                      </tr>
                    ) : (
                      items.map((item, index) => {
                        const isEditing = editingLineItemId === item.id
                        const itemName = item.item_name || '—'
                        const itemSku = item.item_sku || '—'
                        const qty = item.ordered_quantity ?? 0
                        const unitSymbol = item.unit_symbol || ''
                        const rate = item.unit_price ?? 0
                        const vatPercent = item.value_added_tax_percentage ?? 0
                        const vatAmount = item.value_added_tax_amount ?? 0
                        const aitPercent = item.advance_income_tax_percentage ?? 0
                        const aitAmount = item.advance_income_tax_amount ?? 0
                        const discount = item.discount_amount ?? 0
                        const lineTotal = item.line_total ?? 0

                        if (isEditing) {
                          return (
                            <tr key={item.id || index}>
                              <td className="text-center text-muted">{index + 1}</td>
                              <td className="fw-medium text-dark">
                                {creationMode === 'direct' ? (
                                  <UniversalSearchableDropdown
                                    options={itemOptions}
                                    value={lineItemIdVal}
                                    onChange={(e) => setLineItemIdVal(e.target.value)}
                                    placeholder="Select item..."
                                    showIcon={false}
                                    required
                                    disabled={submitting}
                                  />
                                ) : (
                                  <div>{itemName}</div>
                                )}
                              </td>
                              <td className="font-monospace text-muted">{itemSku}</td>
                              <td>
                                {creationMode === 'direct' ? (
                                  <>
                                    <Form.Control
                                      type="number"
                                      step="0.001"
                                      min="0.001"
                                      size="sm"
                                      value={lineQty}
                                      onChange={(e) => setLineQty(e.target.value)}
                                      disabled={submitting}
                                      placeholder="Qty"
                                      required
                                    />
                                    <div className="mt-1">
                                      <UniversalSearchableDropdown
                                        options={uomOptions}
                                        value={lineUnitIdVal}
                                        onChange={(e) => setLineUnitIdVal(e.target.value)}
                                        placeholder="Unit"
                                        showIcon={false}
                                        required
                                        compact
                                        disabled={submitting}
                                      />
                                    </div>
                                  </>
                                ) : (
                                  <div>
                                    {qty} {unitSymbol && <span className="text-muted small">({unitSymbol})</span>}
                                  </div>
                                )}
                              </td>
                              <td>
                                {creationMode === 'direct' ? (
                                  <Form.Control
                                    type="number"
                                    step="0.001"
                                    min="0.000"
                                    size="sm"
                                    value={lineUnitPrice}
                                    onChange={(e) => setLineUnitPrice(e.target.value)}
                                    disabled={submitting}
                                    placeholder="Price"
                                    required
                                  />
                                ) : (
                                  <div>{formatCurrency(rate)}</div>
                                )}
                              </td>
                              <td>
                                <Form.Control
                                  type="number"
                                  step="0.001"
                                  min="0.000"
                                  size="sm"
                                  value={lineVatPercent}
                                  onChange={(e) => setLineVatPercent(e.target.value)}
                                  disabled={submitting}
                                  placeholder="VAT%"
                                />
                              </td>
                              <td className="text-end text-muted">
                                {formatCurrency((Number(lineQty || 0) * Number(lineUnitPrice || 0) * Number(lineVatPercent || 0)) / 100)}
                              </td>
                              <td>
                                <Form.Control
                                  type="number"
                                  step="0.001"
                                  min="0.000"
                                  size="sm"
                                  value={lineAitPercent}
                                  onChange={(e) => setLineAitPercent(e.target.value)}
                                  disabled={submitting}
                                  placeholder="AIT%"
                                />
                              </td>
                              <td className="text-end text-muted">
                                {formatCurrency((Number(lineQty || 0) * Number(lineUnitPrice || 0) * Number(lineAitPercent || 0)) / 100)}
                              </td>
                              <td>
                                <Form.Control
                                  type="number"
                                  step="0.001"
                                  min="0.000"
                                  size="sm"
                                  value={lineDiscount}
                                  onChange={(e) => setLineDiscount(e.target.value)}
                                  disabled={submitting}
                                  placeholder="Discount"
                                />
                              </td>
                              <td className="text-end fw-semibold text-dark">
                                {(() => {
                                  const base = Number(lineQty || 0) * Number(lineUnitPrice || 0)
                                  const vat = (base * Number(lineVatPercent || 0)) / 100
                                  const ait = (base * Number(lineAitPercent || 0)) / 100
                                  const disc = Number(lineDiscount || 0)
                                  return formatCurrency(base + vat + ait - disc)
                                })()}
                              </td>
                              <td style={{ width: 300, minWidth: 300 }}>
                                <Form.Control
                                  as="textarea"
                                  rows={2}
                                  style={{ resize: 'vertical' }}
                                  value={lineDesc}
                                  onChange={(e) => setLineDesc(e.target.value)}
                                  placeholder="Remarks..."
                                  disabled={submitting}
                                />
                              </td>
                              <td className="text-center">
                                <div className="d-flex justify-content-center gap-1">
                                  <Button
                                    variant="soft-success"
                                    size="xs"
                                    title="Save Line Item"
                                    type="submit"
                                    disabled={submitting}
                                  >
                                    <IconifyIcon icon="solar:check-read-broken" />
                                  </Button>
                                  <Button
                                    variant="soft-danger"
                                    size="xs"
                                    title="Cancel"
                                    onClick={handleCancelEditRow}
                                    disabled={submitting}
                                  >
                                    <IconifyIcon icon="solar:close-circle-broken" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          )
                        }

                        return (
                          <tr key={item.id || index}>
                            <td className="text-center text-muted">{index + 1}</td>
                            <td className="fw-medium text-dark">
                              <div>{itemName}</div>
                            </td>
                            <td className="font-monospace text-muted">{itemSku}</td>
                            <td className="text-end fw-semibold text-dark">
                              {qty} {unitSymbol && <span className="text-muted small fw-normal">({unitSymbol})</span>}
                            </td>
                            <td className="text-end text-muted">{formatCurrency(rate)}</td>
                            <td className="text-end text-muted">{Number(vatPercent).toFixed(1)}%</td>
                            <td className="text-end text-muted">{formatCurrency(vatAmount)}</td>
                            <td className="text-end text-muted">{Number(aitPercent).toFixed(1)}%</td>
                            <td className="text-end text-muted">{formatCurrency(aitAmount)}</td>
                            <td className="text-end text-muted">{formatCurrency(discount)}</td>
                            <td className="text-end fw-semibold text-dark">{formatCurrency(lineTotal)}</td>
                            <td style={{ width: 300, minWidth: 300 }}>
                              <div style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                                {item.description || '—'}
                              </div>
                            </td>
                            {(lineItemCan.update || lineItemCan.auditView || (lineItemCan.delete && record?.status === 'DRAFT')) && (
                              <td className="text-center">
                                <div className="d-flex justify-content-center gap-1">
                                  {lineItemCan.auditView && (
                                    <Button
                                      variant="soft-secondary"
                                      size="xs"
                                      title="View Line Item History"
                                      onClick={() => handleViewLineItemHistory(item.id)}
                                    >
                                      <IconifyIcon icon="solar:history-broken" />
                                    </Button>
                                  )}
                                  {lineItemCan.update && isEditable && (
                                    <Button
                                      variant="soft-warning"
                                      size="xs"
                                      title="Edit Line Item"
                                      onClick={() => handleStartEditRow(item)}
                                    >
                                      <IconifyIcon icon="solar:pen-2-broken" />
                                    </Button>
                                  )}
                                  {lineItemCan.delete && record?.status === 'DRAFT' && (
                                    <Button
                                      variant="soft-danger"
                                      size="xs"
                                      title={creationMode === 'direct' ? "Delete Line Item" : "Deselect Line Item"}
                                      onClick={() => handleStartDeleteLineItem(item)}
                                    >
                                      <IconifyIcon icon={creationMode === 'direct' ? "solar:trash-bin-minimalistic-broken" : "solar:close-circle-broken"} />
                                    </Button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        )
                      })
                    )}

                    {/* New Item inline row */}
                    {editingLineItemId === 'new' && (
                      <tr>
                        <td className="text-center text-muted">—</td>
                        <td>
                          <UniversalSearchableDropdown
                            options={itemOptions}
                            value={lineItemIdVal}
                            onChange={(e) => setLineItemIdVal(e.target.value)}
                            placeholder="Select item..."
                            showIcon={false}
                            required
                            disabled={submitting}
                          />
                        </td>
                        <td className="font-monospace text-muted">—</td>
                        <td>
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0.001"
                            size="sm"
                            value={lineQty}
                            onChange={(e) => setLineQty(e.target.value)}
                            disabled={submitting}
                            placeholder="Qty"
                            required
                          />
                          <div className="mt-1">
                            <UniversalSearchableDropdown
                              options={uomOptions}
                              value={lineUnitIdVal}
                              onChange={(e) => setLineUnitIdVal(e.target.value)}
                              placeholder="Unit"
                              showIcon={false}
                              required
                              compact
                              disabled={submitting}
                            />
                          </div>
                        </td>
                        <td>
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0.000"
                            size="sm"
                            value={lineUnitPrice}
                            onChange={(e) => setLineUnitPrice(e.target.value)}
                            disabled={submitting}
                            placeholder="Price"
                            required
                          />
                        </td>
                        <td>
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0.000"
                            size="sm"
                            value={lineVatPercent}
                            onChange={(e) => setLineVatPercent(e.target.value)}
                            disabled={submitting}
                            placeholder="VAT%"
                          />
                        </td>
                        <td className="text-end text-muted">
                          {formatCurrency((Number(lineQty || 0) * Number(lineUnitPrice || 0) * Number(lineVatPercent || 0)) / 100)}
                        </td>
                        <td>
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0.000"
                            size="sm"
                            value={lineAitPercent}
                            onChange={(e) => setLineAitPercent(e.target.value)}
                            disabled={submitting}
                            placeholder="AIT%"
                          />
                        </td>
                        <td className="text-end text-muted">
                          {formatCurrency((Number(lineQty || 0) * Number(lineUnitPrice || 0) * Number(lineAitPercent || 0)) / 100)}
                        </td>
                        <td>
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0.000"
                            size="sm"
                            value={lineDiscount}
                            onChange={(e) => setLineDiscount(e.target.value)}
                            disabled={submitting}
                            placeholder="Discount"
                          />
                        </td>
                        <td className="text-end fw-semibold text-dark">
                          {(() => {
                            const base = Number(lineQty || 0) * Number(lineUnitPrice || 0)
                            const vat = (base * Number(lineVatPercent || 0)) / 100
                            const ait = (base * Number(lineAitPercent || 0)) / 100
                            const disc = Number(lineDiscount || 0)
                            return formatCurrency(base + vat + ait - disc)
                          })()}
                        </td>
                        <td style={{ width: 300, minWidth: 300 }}>
                          <Form.Control
                            as="textarea"
                            rows={2}
                            style={{ resize: 'vertical' }}
                            value={lineDesc}
                            onChange={(e) => setLineDesc(e.target.value)}
                            placeholder="Remarks..."
                            disabled={submitting}
                          />
                        </td>
                        <td className="text-center">
                          <div className="d-flex justify-content-center gap-1">
                            <Button
                              variant="soft-success"
                              size="xs"
                              title="Save Line Item"
                              type="submit"
                              disabled={submitting}
                            >
                              <IconifyIcon icon="solar:check-read-broken" />
                            </Button>
                            <Button
                              variant="soft-danger"
                              size="xs"
                              title="Cancel"
                              onClick={() => setEditingLineItemId(null)}
                              disabled={submitting}
                            >
                              <IconifyIcon icon="solar:close-circle-broken" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* Financial Summaries inside table */}
                    {items.length > 0 && (
                      <tr>
                        <td
                          colSpan={11}
                          className="text-end fw-bold align-middle bg-light-subtle py-2 fs-14"
                        >
                          Grand Total:
                        </td>
                        <td className="text-end fw-bold align-middle bg-light-subtle text-primary pr-2 fs-14">
                          {record.purchase_currency_code || 'BDT'} {formatCurrency(record.grand_total)}
                        </td>
                        {(lineItemCan.update || lineItemCan.auditView || (lineItemCan.delete && record?.status === 'DRAFT')) && (
                          <td className="bg-light-subtle" />
                        )}
                      </tr>
                    )}
                  </tbody>
                </Table>
              </Form>
            </div>

            {creationMode === 'direct' && lineItemCan.create && isEditable && editingLineItemId !== 'new' && (
              <div className="mt-3">
                <Button
                  variant="soft-primary"
                  size="sm"
                  className="d-inline-flex align-items-center"
                  onClick={handleStartAddRow}
                >
                  <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                  Add Line Item
                </Button>
              </div>
            )}
          </CardBody>
        </Card>
      </Col>

      {creationMode !== 'direct' && record?.excluded_lines?.length > 0 && (
        <Col xs={12} className="mt-4">
          <Card className="border shadow-none">
            <CardBody className="p-4">
              <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                <h5 className="card-title text-danger mb-0 fw-semibold d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:close-circle-broken" className="text-danger fs-20" />
                  Excluded Requisition Lines
                  <Badge bg="danger" className="bg-opacity-10 text-danger border border-danger-subtle ms-1">
                    {record.excluded_lines.length}
                  </Badge>
                </h5>
                {record?.status === 'DRAFT' && lineItemCan.update && selectedExcludedIds.length > 0 && (
                  <Button
                    variant="soft-success"
                    size="sm"
                    className="d-inline-flex align-items-center"
                    onClick={handleStartIncludeSelected}
                    disabled={actionLoading}
                  >
                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                    Include Selected ({selectedExcludedIds.length})
                  </Button>
                )}
              </div>

              <div className="table-responsive">
                <Table className="table-sm table-bordered table-hover mb-0 align-middle fs-13">
                  <thead className="table-light">
                    <tr>
                      {record?.status === 'DRAFT' && lineItemCan.create && (
                        <th style={{ width: 40 }} className="text-center">
                          <Form.Check
                            type="checkbox"
                            checked={isAllSelected}
                            onChange={handleSelectAllToggle}
                            disabled={actionLoading}
                          />
                        </th>
                      )}
                      <th style={{ width: 50 }} className="text-center">#</th>
                      <th>Item Name</th>
                      <th>SKU / Code</th>
                      <th className="text-end" style={{ width: 100 }}>Ordered Qty</th>
                      <th className="text-end" style={{ width: 110 }}>Unit Price</th>
                      <th className="text-end" style={{ width: 90 }}>VAT %</th>
                      <th className="text-end" style={{ width: 90 }}>AIT %</th>
                      <th className="text-end" style={{ width: 100 }}>Discount</th>
                      <th className="text-end" style={{ width: 120 }}>Line Total</th>
                      <th style={{ width: 300, minWidth: 300 }}>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {record.excluded_lines.map((line, index) => {
                      const itemName = line.item_name || '—'
                      const itemSku = line.item_sku || '—'
                      const unitSymbol = line.unit_symbol || ''

                      const isSelected = selectedExcludedIds.includes(line.id)
                      const edit = excludedRowEdits[line.id]

                      const liveQty = Number(edit?.ordered_quantity !== undefined && edit.ordered_quantity !== '' ? edit.ordered_quantity : (line.ordered_quantity ?? 0))
                      const liveRate = Number(edit?.unit_price !== undefined && edit.unit_price !== '' ? edit.unit_price : (line.unit_price ?? 0))
                      const liveVatPercent = Number(edit?.value_added_tax_percentage !== undefined && edit.value_added_tax_percentage !== '' ? edit.value_added_tax_percentage : (line.value_added_tax_percentage ?? 0))
                      const liveAitPercent = Number(edit?.advance_income_tax_percentage !== undefined && edit.advance_income_tax_percentage !== '' ? edit.advance_income_tax_percentage : (line.advance_income_tax_percentage ?? 0))
                      const liveDiscount = Number(edit?.discount_amount !== undefined && edit.discount_amount !== '' ? edit.discount_amount : (line.discount_amount ?? 0))

                      const baseAmount = liveQty * liveRate
                      const calculatedVat = (baseAmount * liveVatPercent) / 100
                      const calculatedAit = (baseAmount * liveAitPercent) / 100
                      const calculatedLineTotal = baseAmount + calculatedVat + calculatedAit - liveDiscount

                      return (
                        <tr key={line.id || index} className={isSelected ? "" : "text-muted"}>
                          {record?.status === 'DRAFT' && lineItemCan.create && (
                            <td className="text-center">
                              <Form.Check
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleRowSelectToggle(line)}
                                disabled={actionLoading}
                              />
                            </td>
                          )}
                          <td className="text-center">{index + 1}</td>
                          <td>
                            <div>{itemName}</div>
                          </td>
                          <td className="font-monospace">{itemSku}</td>
                          <td>
                            {isSelected ? (
                              <Form.Control
                                type="number"
                                step="0.001"
                                min="0.001"
                                size="sm"
                                value={edit?.ordered_quantity ?? ''}
                                onChange={(e) => handleExcludedRowEdit(line.id, 'ordered_quantity', e.target.value)}
                                disabled={actionLoading}
                                required
                              />
                            ) : (
                              <div className="text-end">
                                {line.ordered_quantity} {unitSymbol && <span>({unitSymbol})</span>}
                              </div>
                            )}
                          </td>
                          <td>
                            {isSelected ? (
                              <Form.Control
                                type="number"
                                step="0.001"
                                min="0.000"
                                size="sm"
                                value={edit?.unit_price ?? ''}
                                onChange={(e) => handleExcludedRowEdit(line.id, 'unit_price', e.target.value)}
                                disabled={actionLoading}
                                required
                              />
                            ) : (
                              <div className="text-end">{formatCurrency(line.unit_price)}</div>
                            )}
                          </td>
                          <td>
                            {isSelected ? (
                              <Form.Control
                                type="number"
                                step="0.001"
                                min="0.000"
                                size="sm"
                                value={edit?.value_added_tax_percentage ?? ''}
                                onChange={(e) => handleExcludedRowEdit(line.id, 'value_added_tax_percentage', e.target.value)}
                                disabled={actionLoading}
                              />
                            ) : (
                              <div className="text-end">{Number(line.value_added_tax_percentage ?? 0).toFixed(1)}%</div>
                            )}
                          </td>
                          <td>
                            {isSelected ? (
                              <Form.Control
                                type="number"
                                step="0.001"
                                min="0.000"
                                size="sm"
                                value={edit?.advance_income_tax_percentage ?? ''}
                                onChange={(e) => handleExcludedRowEdit(line.id, 'advance_income_tax_percentage', e.target.value)}
                                disabled={actionLoading}
                              />
                            ) : (
                              <div className="text-end">{Number(line.advance_income_tax_percentage ?? 0).toFixed(1)}%</div>
                            )}
                          </td>
                          <td>
                            {isSelected ? (
                              <Form.Control
                                type="number"
                                step="0.001"
                                min="0.000"
                                size="sm"
                                value={edit?.discount_amount ?? ''}
                                onChange={(e) => handleExcludedRowEdit(line.id, 'discount_amount', e.target.value)}
                                disabled={actionLoading}
                              />
                            ) : (
                              <div className="text-end">{formatCurrency(line.discount_amount)}</div>
                            )}
                          </td>
                          <td className="text-end fw-semibold">
                            {formatCurrency(calculatedLineTotal)}
                          </td>
                          <td style={{ width: 300, minWidth: 300 }}>
                            {isSelected ? (
                              <Form.Control
                                as="textarea"
                                rows={2}
                                style={{ resize: 'vertical' }}
                                value={edit?.description ?? ''}
                                onChange={(e) => handleExcludedRowEdit(line.id, 'description', e.target.value)}
                                disabled={actionLoading}
                                placeholder="Remarks..."
                              />
                            ) : (
                              <div style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                                {line.description || '—'}
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </Table>
              </div>
            </CardBody>
          </Card>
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
