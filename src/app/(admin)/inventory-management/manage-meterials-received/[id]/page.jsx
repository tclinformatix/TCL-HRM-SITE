'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Form, Spinner, Badge, Modal } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import BackButton from '@/components/BackButton'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { grnApi } from '../utils/grnApi'
import { showToast } from '@/utils/toast'
import TableView from '@/components/TableView'
import { useGrnLineItemsTableConfig } from '../hooks/useGrnLineItemsTableConfig'

const GrnDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const grnId = params?.id

  const recordHistory = useModal()
  const deleteLineModal = useModal()
  const reverseModal = useModal()
  const editLineModal = useModal()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'manage-meterials-received': ['view', 'update', 'delete', 'audit-view', 'submit'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('manage-meterials-received', 'view'),
      update: hasPermission('manage-meterials-received', 'update'),
      delete: hasPermission('manage-meterials-received', 'delete'),
      auditView: hasPermission('manage-meterials-received', 'audit-view'),
      submit: hasPermission('manage-meterials-received', 'submit'),
    }),
    [hasPermission],
  )

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Options arrays for edit dropdowns
  const [warehouses, setWarehouses] = useState([])
  const [currencies, setCurrencies] = useState([])

  // Edit form states
  const [formData, setFormData] = useState({
    challan_no: '',
    receive_date: '',
    warehouse_id: '',
    transport_cost_currency_id: '',
    transport_cost_exchange_rate: '',
    remarks: '',
  })

  // Line item states
  const [selectedLine, setSelectedLine] = useState(null)
  const [lineFormData, setLineFormData] = useState({
    received_quantity: '',
    transport_cost: '0.00',
    load_unload_cost: '0.00',
    remarks: '',
  })

  // Reversal states
  const [reversalReason, setReversalReason] = useState('')

  const loadDropdownOptions = useCallback(async (companyId) => {
    if (!companyId) return
    try {
      const utils = await grnApi.getUtils(companyId)
      setWarehouses(Array.isArray(utils?.warehouse) ? utils.warehouse : [])
      setCurrencies(Array.isArray(utils?.currency) ? utils.currency : [])
    } catch (err) {
      showToast(err.message || 'Failed to load options.', 'danger')
    }
  }, [])

  const loadDetails = useCallback(async () => {
    if (!grnId) return
    setPageLoading(true)
    try {
      const response = await grnApi.getDetails(grnId)
      const data = response?.data || response
      setDetails(data)

      // Initialize form data
      setFormData({
        challan_no: data?.challan_no || '',
        receive_date: data?.receive_date || '',
        warehouse_id: data?.warehouse || '',
        transport_cost_currency_id: data?.transport_cost_currency_id || data?.transport_cost_currency || '',
        transport_cost_exchange_rate: data?.transport_cost_exchange_rate || '1.000000',
        remarks: data?.remarks || '',
      })

      const compId = searchParams.get('company')
      if (compId) {
        await loadDropdownOptions(compId)
      }
    } catch (err) {
      showToast(err.message || 'Failed to load Materials Received details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [grnId, searchParams, loadDropdownOptions])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = searchParams.get('company') || ''
    router.push(`/inventory-management/manage-meterials-received?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        challan_no: details.challan_no || '',
        receive_date: details.receive_date || '',
        warehouse_id: details.warehouse || '',
        transport_cost_currency_id: details.transport_cost_currency_id || details.transport_cost_currency || '',
        transport_cost_exchange_rate: details.transport_cost_exchange_rate || '1.000000',
        remarks: details.remarks || '',
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (!formData.challan_no.trim() || !formData.receive_date || !formData.warehouse_id) {
      showToast('Challan No, Receive Date and Warehouse are required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const patchData = {
        challan_no: formData.challan_no.trim(),
        receive_date: formData.receive_date,
        warehouse_id: formData.warehouse_id,
        transport_cost_currency_id: formData.transport_cost_currency_id ? Number(formData.transport_cost_currency_id) : null,
        transport_cost_exchange_rate: formData.transport_cost_exchange_rate ? String(Number(formData.transport_cost_exchange_rate).toFixed(6)) : '1.000000',
        remarks: formData.remarks ? formData.remarks.trim() : null,
      }

      await grnApi.update(grnId, patchData)
      showToast('Materials Received record updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Signatory workflows / Submit Approval
  const handleSubmitApproval = async () => {
    setSubmitting(true)
    try {
      await grnApi.submitApproval(grnId)
      showToast('Materials Received record submitted for approval successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to submit approval.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Reversal workflow
  const handleReverseGrn = async () => {
    if (!reversalReason.trim()) {
      showToast('Reversal reason is required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await grnApi.reverse(grnId, reversalReason.trim())
      showToast('Materials Received record reversed successfully.', 'success')
      reverseModal.hide()
      setReversalReason('')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to reverse record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Line item workflows
  const handleStartEditLine = (line) => {
    setSelectedLine(line)
    setLineFormData({
      received_quantity: line.received_quantity || '',
      transport_cost: line.transport_cost || '0.00',
      load_unload_cost: line.load_unload_cost || '0.00',
      remarks: line.remarks || '',
    })
    editLineModal.show()
  }

  const handleSaveLineItem = async (e) => {
    e.preventDefault()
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
        transport_cost: String(Number(lineFormData.transport_cost || 0).toFixed(2)),
        load_unload_cost: String(Number(lineFormData.load_unload_cost || 0).toFixed(2)),
        remarks: lineFormData.remarks ? lineFormData.remarks.trim() : null,
      }

      await grnApi.updateLineItem(grnId, selectedLine.id, payload)
      showToast('Line item updated successfully.', 'success')
      editLineModal.hide()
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

  const warehouseOptions = useMemo(() => {
    return warehouses.map((w) => ({
      value: w.id,
      label: `${w.code || ''} - ${w.name || ''}`,
    }))
  }, [warehouses])

  const currencyOptions = useMemo(() => {
    return currencies.map((cur) => ({
      value: cur.id,
      label: `${cur.code} - ${cur.name}`,
    }))
  }, [currencies])

  const displayCurrency = useMemo(() => {
    if (!details?.transport_cost_currency) return '—'
    if (typeof details.transport_cost_currency === 'object') {
      return details.transport_cost_currency.code || details.transport_cost_currency.name || '—'
    }
    const found = currencies.find((c) => String(c.id) === String(details.transport_cost_currency))
    if (found) return found.code
    return details.transport_cost_currency
  }, [details?.transport_cost_currency, currencies])

  const isDraft = details?.status === 'DRAFT'

  const { columns: lineItemColumns, actions: lineItemActions } = useGrnLineItemsTableConfig({
    isDraft,
    can,
    onEditLine: handleStartEditLine,
    onDeleteLine: handleStartDeleteLine,
  })

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Materials Received Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  const statusLabel = details?.status_display || details?.status
  const showSignatoryCard = details?.signatory_details && Object.keys(details.signatory_details).length > 0

  return (
    <PageAccessGuard featureName="manage-meterials-received" requiredAction="view">
      <PageTitle subName="Inventory Management" title={isEditing ? 'Edit Materials Received' : 'Materials Received Details'} />

      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3 flex-nowrap">
              <BackButton onClick={handleBack} />
              <div>
                <h5 className="mb-0">{isEditing ? `Edit: ${details?.grn_no}` : details?.grn_no || 'Materials Received Details'}</h5>
                <small className="text-muted font-monospace">{details?.challan_no ? `Challan: ${details.challan_no}` : ''}</small>
              </div>
            </div>

            <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
              {!isEditing ? (
                <>
                  {isDraft && can.update && (
                    <AppButton
                      variant="soft-warning"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={() => setIsEditing(true)}>
                      <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                      Edit GRN
                    </AppButton>
                  )}
                  {details?.can_submit && can.submit && (
                    <AppButton
                      variant="success"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
                      onClick={handleSubmitApproval}
                      disabled={submitting}>
                      {submitting && <Spinner animation="border" size="sm" className="me-1" />}
                      <span>Submit for Approval</span>
                    </AppButton>
                  )}
                  {details?.can_reverse && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
                      onClick={reverseModal.show}>
                      <IconifyIcon icon="solar:restart-broken" className="fs-16" />
                      <span>Reverse GRN</span>
                    </AppButton>
                  )}
                  {can.auditView && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={recordHistory.show}>
                      <IconifyIcon icon="solar:history-broken" className="fs-16" />
                      History
                    </AppButton>
                  )}
                </>
              ) : (
                <>
                  <AppButton
                    variant="primary"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap gap-1"
                    onClick={handleSubmitEdit}
                    disabled={submitting}>
                    {submitting ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                    )}
                    <span>Save Changes</span>
                  </AppButton>
                  <AppButton
                    variant="light"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={handleCancelEdit}
                    disabled={submitting}>
                    Cancel
                  </AppButton>
                </>
              )}
            </div>
          </div>
        </Col>
      </Row>

      <Row className="g-3">
        <Col xs={12}>
          <div className="d-flex flex-column gap-3">
            <Card>
              <CardHeader className="py-2 border-bottom">
                <h6 className="mb-0">Materials Received Overview</h6>
              </CardHeader>
              <CardBody className="p-3">
                {!isEditing ? (
                  /* High-Density Overview/Metadata Grid */
                  <Row className="gy-3 gx-3">
                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">GRN Number</span>
                      <span className="text-dark fw-semibold fs-13 font-monospace">{details?.grn_no || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Status</span>
                      <div>
                        <Badge bg={
                          details?.status === 'APPROVED' ? 'success' :
                          details?.status === 'PENDING_APPROVAL' ? 'warning' :
                          details?.status === 'REJECTED' ? 'danger' :
                          details?.status === 'REVERSED' ? 'dark' : 'secondary'
                        } className="fw-semibold">
                          {statusLabel}
                        </Badge>
                      </div>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Purchase Order</span>
                      <span className="text-dark fw-semibold fs-13 font-monospace">{details?.po_no || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Supplier</span>
                      <span className="text-dark fw-semibold fs-13">{details?.supplier_name || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Warehouse</span>
                      <span className="text-dark fw-semibold fs-13">
                        {details?.warehouse_code ? `${details.warehouse_code} - ${details.warehouse_name}` : details?.warehouse_name || '—'}
                      </span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Challan Number</span>
                      <span className="text-dark fw-semibold fs-13">{details?.challan_no || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Receive Date</span>
                      <span className="text-dark fw-semibold fs-13 font-monospace">
                        {details?.receive_date ? new Date(details.receive_date).toLocaleDateString('en-GB') : '—'}
                      </span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Transport Cost Currency</span>
                      <span className="text-dark fw-semibold fs-13">{displayCurrency}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Exchange Rate</span>
                      <span className="text-dark fw-semibold fs-13 font-monospace">{details?.transport_cost_exchange_rate || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Total Transport Cost</span>
                      <span className="text-dark fw-semibold fs-13 font-monospace">{details?.total_transport_cost || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Total Load/Unload Cost</span>
                      <span className="text-dark fw-semibold fs-13 font-monospace">{details?.total_load_unload_cost || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">GRN Value (Base)</span>
                      <span className="text-dark fw-semibold fs-13 font-monospace text-primary">
                        {details?.grn_value_base ? Number(details.grn_value_base).toLocaleString('en-US', { minimumFractionDigits: 2 }) : '—'}
                      </span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Payable Status</span>
                      <span className="text-dark fw-semibold fs-13">{details?.payable_status || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Payable Total</span>
                      <span className="text-dark fw-semibold fs-13 font-monospace">{details?.payable_total || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Received By</span>
                      <span className="text-dark fw-semibold fs-13">{details?.received_by_name || '—'}</span>
                    </Col>

                    <Col xl={12}>
                      <span className="text-muted fs-12 mb-1 d-block">Remarks</span>
                      <span className="text-dark fs-13">{details?.remarks || '—'}</span>
                    </Col>

                    {details?.is_reversed && (
                      <Col xl={12} className="border-top pt-2 mt-2">
                        <span className="text-danger fs-12 mb-1 d-block fw-semibold">Reversal Information</span>
                        <div className="fs-13">
                          Reversed on: <span className="font-monospace text-dark fw-semibold">{details.reversal_of_grn_no || '—'}</span>
                        </div>
                      </Col>
                    )}
                  </Row>
                ) : (
                  /* Editable Form Grid */
                  <Form onSubmit={handleSubmitEdit}>
                    <Row className="g-3">
                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="text-muted fs-12 mb-1">
                            Challan Number <span className="text-danger">*</span>
                          </Form.Label>
                          <Form.Control
                            type="text"
                            value={formData.challan_no}
                            onChange={(e) => handleFormChange('challan_no', e.target.value)}
                            required
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="text-muted fs-12 mb-1">
                            Receive Date <span className="text-danger">*</span>
                          </Form.Label>
                          <Form.Control
                            type="date"
                            value={formData.receive_date}
                            onChange={(e) => handleFormChange('receive_date', e.target.value)}
                            required
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <UniversalSearchableDropdown
                          label="Warehouse"
                          required
                          options={warehouseOptions}
                          value={formData.warehouse_id}
                          onChange={(e) => handleFormChange('warehouse_id', e.target.value)}
                          placeholder="Select Warehouse"
                          showIcon={false}
                        />
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <UniversalSearchableDropdown
                          label="Currency"
                          options={currencyOptions}
                          value={formData.transport_cost_currency_id}
                          onChange={(e) => handleFormChange('transport_cost_currency_id', e.target.value)}
                          placeholder="Select Currency"
                          showIcon={false}
                        />
                      </Col>

                      <Col xl={3} lg={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="text-muted fs-12 mb-1">Exchange Rate</Form.Label>
                          <Form.Control
                            type="number"
                            step="0.000001"
                            value={formData.transport_cost_exchange_rate}
                            onChange={(e) => handleFormChange('transport_cost_exchange_rate', e.target.value)}
                          />
                        </Form.Group>
                      </Col>

                      <Col xl={12}>
                        <Form.Group>
                          <Form.Label className="text-muted fs-12 mb-1">Remarks</Form.Label>
                          <Form.Control
                            as="textarea"
                            rows={2}
                            value={formData.remarks}
                            onChange={(e) => handleFormChange('remarks', e.target.value)}
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                  </Form>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader className="py-2 border-bottom">
                <h6 className="mb-0">Line Items</h6>
              </CardHeader>
              <CardBody className="p-0">
                <TableView
                  data={details?.line_items || []}
                  columns={lineItemColumns}
                  actions={lineItemActions}
                  showSerial={false}
                  bordered={true}
                  emptyText="No line items found."
                />
              </CardBody>
            </Card>
          </div>
        </Col>

        {showSignatoryCard && (
          <Col xs={12}>
            <SignatoryCard
              signatory_details={details.signatory_details ?? {}}
              signatory_history={details.signatory_history ?? {}}
              objectId={details.id}
              modelName="goodsreceiptnote"
              status={details.status}
              uiPermissions={{
                ...can,
                canApprove: true,
                canReject: true,
                canSubmit: true,
              }}
              onActionSuccess={loadDetails}
            />
          </Col>
        )}
      </Row>

      <RecordHistoryModal
        show={recordHistory.open}
        onHide={recordHistory.hide}
        fetchData={() => grnApi.getHistory(grnId)}
        modelName={`Materials Received: ${details?.grn_no || ''}`}
      />

      {/* Edit Line Item Modal */}
      <Modal show={editLineModal.open} onHide={editLineModal.hide} centered size="sm">
        <Modal.Header closeButton className="py-2.5">
          <Modal.Title className="fs-14 fw-semibold text-dark">Edit Line Item</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSaveLineItem}>
          <Modal.Body className="p-3">
            <div className="mb-2">
              <span className="text-muted fs-11 d-block mb-0.5">Item</span>
              <span className="fw-semibold fs-12 text-dark d-block">{selectedLine?.item_name}</span>
              <small className="text-muted font-monospace fs-10">{selectedLine?.item_sku}</small>
            </div>
            <Row className="g-2">
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="fs-11 text-muted mb-1">Received Quantity</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    value={lineFormData.received_quantity}
                    onChange={(e) => setLineFormData((prev) => ({ ...prev, received_quantity: e.target.value }))}
                    min={0.001}
                    max={selectedLine?.po_ordered_quantity || selectedLine?.ordered_quantity}
                    required
                  />
                  <small className="text-muted fs-10">Max: {selectedLine?.po_ordered_quantity || selectedLine?.ordered_quantity} {selectedLine?.order_unit || selectedLine?.unit_symbol}</small>
                </Form.Group>
              </Col>
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="fs-11 text-muted mb-1">Transport Cost</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    value={lineFormData.transport_cost}
                    onChange={(e) => setLineFormData((prev) => ({ ...prev, transport_cost: e.target.value }))}
                    min={0}
                  />
                </Form.Group>
              </Col>
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="fs-11 text-muted mb-1">Load/Unload Cost</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    value={lineFormData.load_unload_cost}
                    onChange={(e) => setLineFormData((prev) => ({ ...prev, load_unload_cost: e.target.value }))}
                    min={0}
                  />
                </Form.Group>
              </Col>
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="fs-11 text-muted mb-1">Remarks</Form.Label>
                  <Form.Control
                    type="text"
                    value={lineFormData.remarks}
                    onChange={(e) => setLineFormData((prev) => ({ ...prev, remarks: e.target.value }))}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="py-2">
            <AppButton variant="light" size="sm" onClick={editLineModal.hide} disabled={submitting}>
              Cancel
            </AppButton>
            <AppButton variant="primary" size="sm" type="submit" disabled={submitting}>
              Save
            </AppButton>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Delete Line Confirm Modal */}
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

      {/* Reverse GRN Modal */}
      <ActionConfirmModal
        show={reverseModal.open}
        onHide={() => {
          reverseModal.hide()
          setReversalReason('')
        }}
        onConfirm={handleReverseGrn}
        actionName="Reverse"
        variant="danger"
        message="Are you sure you want to reverse this Materials Received (GRN) record?"
        submitting={submitting}>
        <Form.Control
          as="textarea"
          rows={3}
          placeholder="Enter reversal reason *"
          value={reversalReason}
          onChange={(e) => {
            setReversalReason(e.target.value)
          }}
          required
          isInvalid={reverseModal.open && !reversalReason.trim()}
        />
        <Form.Control.Feedback type="invalid">
          A reversal reason is required.
        </Form.Control.Feedback>
      </ActionConfirmModal>
    </PageAccessGuard>
  )
}

export default GrnDetailsPage
