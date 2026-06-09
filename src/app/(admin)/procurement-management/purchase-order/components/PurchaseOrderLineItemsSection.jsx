import { useState, useEffect } from 'react'
import { Card, CardBody, Col, Row, Table, Badge, Spinner, Form, Alert, Modal, Button } from 'react-bootstrap'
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

  const {
    lineItemModal,
    deleteLineItemModal,
    lineItemHistoryModal,
    lineItemModelHistoryModal,
    lineItemModalMode,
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
  }, [record?.excluded_lines])

  const allExcludedIds = record?.excluded_lines?.map((l) => l.id) || []
  const isAllSelected = allExcludedIds.length > 0 && selectedExcludedIds.length === allExcludedIds.length

  const handleSelectAllToggle = () => {
    if (isAllSelected) {
      setSelectedExcludedIds([])
    } else {
      setSelectedExcludedIds(allExcludedIds)
    }
  }

  const handleRowSelectToggle = (lineId) => {
    setSelectedExcludedIds((prev) =>
      prev.includes(lineId) ? prev.filter((x) => x !== lineId) : [...prev, lineId]
    )
  }

  const handleStartIncludeSelected = () => {
    const selectedLines = record.excluded_lines.filter((l) => selectedExcludedIds.includes(l.id))
    setLinesToInclude(selectedLines)
    setShowIncludeConfirm(true)
  }

  const handleConfirmInclude = async () => {
    setShowIncludeConfirm(false)
    await handleIncludeExcludedLines(linesToInclude)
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

            <div className="table-responsive">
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
                    {(lineItemCan.delete && record?.status === 'DRAFT') && (
                      <th style={{ width: 120 }} className="text-center">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={
                          lineItemCan.update || lineItemCan.auditView || (lineItemCan.delete && record?.status === 'DRAFT')
                            ? 12
                            : 11
                        }
                        className="text-center py-5 text-muted"
                      >
                        <IconifyIcon icon="solar:box-broken" className="fs-32 d-block mx-auto mb-2 opacity-50" />
                        No line items for this purchase order.
                      </td>
                    </tr>
                  ) : (
                    items.map((item, index) => {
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

                      return (
                        <tr key={item.id || index}>
                          <td className="text-center text-muted">{index + 1}</td>
                          <td className="fw-medium text-dark">
                            <div>{itemName}</div>
                            {item.description && (
                              <div className="text-muted small mt-1" style={{ fontSize: '11px' }}>
                                {item.description}
                              </div>
                            )}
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
                                    onClick={() => handleStartEditLineItem(item)}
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
                  {/* Financial Summaries inside table */}
                  {items.length > 0 && (
                    <tr>
                      <td
                        colSpan={10}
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
            </div>

            {creationMode === 'direct' && lineItemCan.create && isEditable && (
              <div className="mt-3">
                <Button
                  variant="soft-primary"
                  size="sm"
                  className="d-inline-flex align-items-center"
                  onClick={handleStartAddLineItem}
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
                    </tr>
                  </thead>
                  <tbody>
                    {record.excluded_lines.map((line, index) => {
                      const itemName = line.item_name || '—'
                      const itemSku = line.item_sku || '—'
                      const qty = line.ordered_quantity ?? 0
                      const unitSymbol = line.unit_symbol || ''
                      const rate = line.unit_price ?? 0
                      const vatPercent = line.value_added_tax_percentage ?? 0
                      const aitPercent = line.advance_income_tax_percentage ?? 0
                      const discount = line.discount_amount ?? 0
                      const lineTotal = line.line_total ?? 0

                      return (
                        <tr key={line.id || index} className="text-muted">
                          {record?.status === 'DRAFT' && lineItemCan.create && (
                            <td className="text-center">
                              <Form.Check
                                type="checkbox"
                                checked={selectedExcludedIds.includes(line.id)}
                                onChange={() => handleRowSelectToggle(line.id)}
                                disabled={actionLoading}
                              />
                            </td>
                          )}
                          <td className="text-center">{index + 1}</td>
                          <td>
                            <div>{itemName}</div>
                            {line.description && (
                              <div className="text-muted small mt-1" style={{ fontSize: '11px' }}>
                                {line.description}
                              </div>
                            )}
                          </td>
                          <td className="font-monospace">{itemSku}</td>
                          <td className="text-end">
                            {qty} {unitSymbol && <span>({unitSymbol})</span>}
                          </td>
                          <td className="text-end">{formatCurrency(rate)}</td>
                          <td className="text-end">{Number(vatPercent).toFixed(1)}%</td>
                          <td className="text-end">{Number(aitPercent).toFixed(1)}%</td>
                          <td className="text-end">{formatCurrency(discount)}</td>
                          <td className="text-end">{formatCurrency(lineTotal)}</td>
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

      {/* Add/Edit Line Item Modal */}
      <Modal show={lineItemModal.open} onHide={lineItemModal.hide} size="lg" centered backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title className="fs-16 fw-semibold text-dark d-flex align-items-center gap-2">
            <IconifyIcon
              icon={lineItemModalMode === 'add' ? 'solar:add-circle-broken' : 'solar:pen-2-broken'}
              className="text-primary fs-20"
            />
            {lineItemModalMode === 'add' ? 'Add Line Item' : 'Edit Line Item'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSaveLineItem}>
          <Modal.Body className="p-4">
            {actionError && (
              <Alert variant="danger" dismissible onClose={() => setActionError('')}>
                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                {actionError}
              </Alert>
            )}

            <Row className="g-3">
              <Col md={6}>
                <Form.Group>
                  <UniversalSearchableDropdown
                    options={itemOptions}
                    value={lineItemIdVal}
                    onChange={(e) => setLineItemIdVal(e.target.value)}
                    label="Item"
                    placeholder="Select item..."
                    showIcon={false}
                    required
                    disabled={submitting || lineItemModalMode === 'edit' || creationMode !== 'direct'}
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <UniversalSearchableDropdown
                    options={uomOptions}
                    value={lineUnitIdVal}
                    onChange={(e) => setLineUnitIdVal(e.target.value)}
                    label="Order Unit"
                    placeholder="Select unit..."
                    showIcon={false}
                    required
                    disabled={submitting || creationMode !== 'direct'}
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">
                    Ordered Quantity <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    min="0.001"
                    required
                    value={lineQty}
                    onChange={(e) => setLineQty(e.target.value)}
                    disabled={submitting || creationMode !== 'direct'}
                    placeholder="Enter quantity..."
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">
                    Unit Price <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    min="0.000"
                    required
                    value={lineUnitPrice}
                    onChange={(e) => setLineUnitPrice(e.target.value)}
                    disabled={submitting || creationMode !== 'direct'}
                    placeholder="Enter unit price..."
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">VAT %</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    min="0.000"
                    value={lineVatPercent}
                    onChange={(e) => setLineVatPercent(e.target.value)}
                    disabled={submitting}
                    placeholder="Enter VAT %..."
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">AIT %</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    min="0.000"
                    value={lineAitPercent}
                    onChange={(e) => setLineAitPercent(e.target.value)}
                    disabled={submitting}
                    placeholder="Enter AIT %..."
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label className="fw-semibold small">Discount Amount</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    min="0.000"
                    value={lineDiscount}
                    onChange={(e) => setLineDiscount(e.target.value)}
                    disabled={submitting}
                    placeholder="Enter discount..."
                  />
                </Form.Group>
              </Col>

              <Col md={12}>
                <Form.Group className="mb-0">
                  <Form.Label className="fw-semibold small">Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    value={lineDesc}
                    onChange={(e) => setLineDesc(e.target.value)}
                    placeholder="Enter description..."
                    disabled={submitting}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="soft-danger" onClick={lineItemModal.hide} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner size="sm" className="me-1" />
                  Saving...
                </>
              ) : (
                'Save'
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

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
