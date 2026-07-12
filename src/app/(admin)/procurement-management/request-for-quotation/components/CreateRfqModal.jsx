'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import { showToast } from '@/utils/toast'
import { rfqApi } from '../utils/rfqApi'

const CreateRfqModal = ({
  show = false,
  onHide = () => {},
  companyId = '',
  onSuccess = () => {},
  prefilledRequisitionId = null,
  prefilledPoId = null,
}) => {
  const [submitting, setSubmitting] = useState(false)
  const [loadingOptions, setLoadingOptions] = useState(false)

  // Creation Mode: 'requisition' or 'po'
  const [creationMode, setCreationMode] = useState('')

  // Dropdown Options
  const [suppliers, setSuppliers] = useState([])
  const [requisitionOptions, setRequisitionOptions] = useState([])
  const [purchaseOrderOptions, setPurchaseOrderOptions] = useState([])
  const [termsOptions, setTermsOptions] = useState([])

  // Form Fields
  const [raisedForPoId, setRaisedForPoId] = useState('')
  const [poId, setPoId] = useState('')
  const [selectedSupplierIds, setSelectedSupplierIds] = useState([])
  const [deadline, setDeadline] = useState('')
  const [deliveryLocation, setDeliveryLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [itemRequiredDeliveryDate, setItemRequiredDeliveryDate] = useState('')
  const [termsAndConditionsId, setTermsAndConditionsId] = useState('')
  const [autoPopulateLines, setAutoPopulateLines] = useState(true)

  // Load dropdown options based on selected mode and company
  const loadOptions = useCallback(async (mode) => {
    if (!companyId || !mode) return
    setLoadingOptions(true)
    try {
      const data = await rfqApi.getUtils({ company_id: companyId })

      // Set suppliers list
      setSuppliers(data?.suppliers || [])

      // Map requisitions
      const rawRequisitions = data?.raised_requisitions_for_po || []
      setRequisitionOptions(
        rawRequisitions.map((r) => ({
          value: String(r.id),
          label: r.requisition_no,
        }))
      )

      // Map purchase orders
      const rawPOs = data?.purchase_orders || []
      setPurchaseOrderOptions(
        rawPOs.map((p) => ({
          value: String(p.id),
          label: p.po_no || p.po_number || String(p.id),
        }))
      )

      // Map terms and conditions
      const rawTerms = data?.terms_and_conditions || []
      setTermsOptions(
        rawTerms.map((t) => ({
          value: String(t.id),
          label: t.title || t.name || String(t.id),
        }))
      )
    } catch (err) {
      showToast(err.message || 'Failed to load options for company.', 'danger')
    } finally {
      setLoadingOptions(false)
    }
  }, [companyId])

  // Reset form states when modal opens/closes
  useEffect(() => {
    if (show) {
      if (prefilledRequisitionId) {
        setCreationMode('requisition')
        setRaisedForPoId(String(prefilledRequisitionId))
        loadOptions('requisition')
      } else if (prefilledPoId) {
        setCreationMode('po')
        setPoId(String(prefilledPoId))
        loadOptions('po')
      } else {
        setCreationMode('')
        setRaisedForPoId('')
        setPoId('')
      }
      setSelectedSupplierIds([])
      setDeadline('')
      setDeliveryLocation('')
      setNotes('')
      setItemRequiredDeliveryDate('')
      setTermsAndConditionsId('')
      setAutoPopulateLines(true)
      setSuppliers([])
      setRequisitionOptions([])
      setPurchaseOrderOptions([])
      setTermsOptions([])
    }
  }, [show, prefilledRequisitionId, prefilledPoId, loadOptions])

  // Handle mode changes
  const handleModeChange = (mode) => {
    setCreationMode(mode)
    setRaisedForPoId('')
    setPoId('')
    setSelectedSupplierIds([])
    setDeadline('')
    setDeliveryLocation('')
    setNotes('')
    setItemRequiredDeliveryDate('')
    setTermsAndConditionsId('')
    setAutoPopulateLines(true)

    if (mode) {
      loadOptions(mode)
    }
  }

  // Toggle supplier checkbox state
  const toggleSupplier = (supplierId) => {
    setSelectedSupplierIds((prev) => {
      const sId = String(supplierId)
      if (prev.includes(sId)) {
        return prev.filter((id) => id !== sId)
      } else {
        return [...prev, sId]
      }
    })
  }

  // Handle select all / deselect all suppliers
  const handleSelectAllSuppliers = useCallback((supplierIds, select) => {
    setSelectedSupplierIds((prev) => {
      if (select) {
        const unique = new Set([...prev, ...supplierIds])
        return Array.from(unique)
      } else {
        return prev.filter((id) => !supplierIds.includes(id))
      }
    })
  }, [])

  // Filtered suppliers search
  // Map suppliers to format expected by SearchableCheckboxList
  const supplierItems = useMemo(() => {
    return suppliers.map((sup) => ({
      id: String(sup.id),
      name: sup.supplier_name,
      subtitle: sup.supplier_code ? `Code: ${sup.supplier_code}` : 'Supplier',
    }))
  }, [suppliers])

  // Handle Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault()

    // Validation
    if (!companyId) {
      showToast('Company selection is required.', 'danger')
      return
    }
    if (!creationMode) {
      showToast('RFQ Creation Mode is required.', 'danger')
      return
    }
    if (creationMode === 'requisition' && !raisedForPoId) {
      showToast('Requisition selection is required.', 'danger')
      return
    }
    if (creationMode === 'po' && !poId) {
      showToast('Purchase Order selection is required.', 'danger')
      return
    }
    if (!selectedSupplierIds || selectedSupplierIds.length === 0) {
      showToast('Please select at least one supplier.', 'danger')
      return
    }
    if (!deadline) {
      showToast('Deadline is required.', 'danger')
      return
    }
    if (!deliveryLocation || !deliveryLocation.trim()) {
      showToast('Delivery Location is required.', 'danger')
      return
    }

    const today = new Date().toISOString().split('T')[0]
    if (deadline < today) {
      showToast('Deadline date cannot be in the past.', 'danger')
      return
    }

    if (creationMode === 'po') {
      if (!termsAndConditionsId) {
        showToast('Terms and conditions template is required.', 'danger')
        return
      }
      if (!itemRequiredDeliveryDate) {
        showToast('Item Required Delivery Date is required.', 'danger')
        return
      }
      if (itemRequiredDeliveryDate < today) {
        showToast('Item Required Delivery Date cannot be in the past.', 'danger')
        return
      }
    }

    setSubmitting(true)
    try {
      let payload = {}
      let response = null

      if (creationMode === 'requisition') {
        payload = {
          raised_for_po_id: Number(raisedForPoId),
          selected_supplier_ids: selectedSupplierIds,
          deadline: deadline,
          delivery_location: deliveryLocation,
          notes: notes || null,
          auto_populate_lines: autoPopulateLines,
        }
        response = await rfqApi.raiseFromRequisition(payload)
      } else {
        payload = {
          po_id: poId,
          selected_supplier_ids: selectedSupplierIds,
          deadline: deadline,
          delivery_location: deliveryLocation,
          notes: notes || null,
          item_required_delivery_date: itemRequiredDeliveryDate,
          terms_and_conditions_id: Number(termsAndConditionsId),
          auto_populate_lines: autoPopulateLines,
        }
        response = await rfqApi.raiseFromPo(payload)
      }

      showToast(response?.message || 'RFQ created successfully!', 'success')
      onSuccess(response?.data || response)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to raise RFQ.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-add-broken" />
          Create Request For Quotation (RFQ)
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {/* RFQ Creation Mode Dropdown */}
          {!prefilledRequisitionId && !prefilledPoId && (
            <div className="bg-light-subtle p-3 rounded border mb-3">
              <Row className="g-3">
                <Col md={12}>
                  <Form.Group className="mb-0">
                    <UniversalSearchableDropdown
                      options={[
                        {
 label: 'Request from Raised Requisitions for PO',
value: 'requisition' 
},
                        {
 label: 'Request from Purchase Orders',
value: 'po' 
}
                      ]}
                      value={creationMode}
                      onChange={(e) => handleModeChange(e.target.value)}
                      label="RFQ Creation Mode"
                      placeholder="Select RFQ Creation Mode..."
                      showIcon={false}
                      required
                      disabled={submitting}
                    />
                  </Form.Group>
                </Col>
              </Row>
            </div>
          )}

          {!creationMode && (
            <div className="text-center py-5 border border-dashed rounded bg-light">
              <IconifyIcon icon="solar:document-add-broken" className="fs-36 text-muted mb-2 d-block mx-auto" />
              <div className="text-muted fw-semibold fs-14">Choose a creation mode above to create your RFQ</div>
            </div>
          )}

          {creationMode && (
            <>
              {loadingOptions ? (
                <div className="text-center py-5">
                  <Spinner size="md" className="text-primary mb-2" />
                  <div className="text-muted fs-13">Loading options...</div>
                </div>
              ) : (
                <Row className="g-3">
                  {/* Mode-specific source selection */}
                  {creationMode === 'requisition' && !prefilledRequisitionId && (
                    <Col md={12}>
                      <Form.Group>
                        <UniversalSearchableDropdown
                          options={requisitionOptions}
                          value={raisedForPoId}
                          onChange={(e) => setRaisedForPoId(e.target.value)}
                          label="Select Requisition"
                          placeholder="Select Raised Requisition for PO..."
                          showIcon={false}
                          required
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>
                  )}
                  {creationMode === 'po' && !prefilledPoId && (
                    <Col md={6}>
                      <Form.Group>
                        <UniversalSearchableDropdown
                          options={purchaseOrderOptions}
                          value={poId}
                          onChange={(e) => setPoId(e.target.value)}
                          label="Select Purchase Order"
                          placeholder="Select Purchase Order..."
                          showIcon={false}
                          required
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>
                  )}

                  {/* Terms and Conditions Template - PO mode only */}
                  {creationMode === 'po' && (
                    <Col md={6}>
                      <Form.Group>
                        <UniversalSearchableDropdown
                          options={termsOptions}
                          value={termsAndConditionsId}
                          onChange={(e) => setTermsAndConditionsId(e.target.value)}
                          label="Terms & Conditions Template"
                          placeholder="Select Template..."
                          showIcon={false}
                          required
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>
                  )}

                  {/* Selected Suppliers Checklist using SearchableCheckboxList */}
                  <Col md={12}>
                    <SearchableCheckboxList
                      items={supplierItems}
                      selectedIds={selectedSupplierIds}
                      onToggle={toggleSupplier}
                      onSelectAll={handleSelectAllSuppliers}
                      placeholder="Search suppliers by name or code..."
                      disabled={submitting}
                      label="Selected Suppliers"
                      required
                      emptyText="No suppliers available"
                      labelText={`Selected: ${selectedSupplierIds.length} supplier${selectedSupplierIds.length !== 1 ? 's' : ''}`}
                    />
                  </Col>

                  {/* Deadline & Delivery Location */}
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="fw-semibold">Deadline <span className="text-danger">*</span></Form.Label>
                      <Form.Control
                        type="date"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        required
                        min={new Date().toISOString().split('T')[0]}
                        disabled={submitting}
                      />
                    </Form.Group>
                  </Col>

                  {creationMode === 'po' ? (
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="fw-semibold">Item Required Delivery Date <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                          type="date"
                          value={itemRequiredDeliveryDate}
                          onChange={(e) => setItemRequiredDeliveryDate(e.target.value)}
                          required
                          min={new Date().toISOString().split('T')[0]}
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>
                  ) : null}

                  <Col md={creationMode === 'requisition' ? 6 : 12}>
                    <Form.Group>
                      <Form.Label className="fw-semibold">Delivery Location <span className="text-danger">*</span></Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="Enter delivery location..."
                        value={deliveryLocation}
                        onChange={(e) => setDeliveryLocation(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </Form.Group>
                  </Col>

                  {/* Notes */}
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label className="fw-semibold">Notes</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={2}
                        placeholder="Enter notes..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        disabled={submitting}
                      />
                    </Form.Group>
                  </Col>

                  {/* Auto populate lines checkbox */}
                  <Col md={12}>
                    <Form.Group className="mb-0">
                      <Form.Check
                        type="checkbox"
                        id="auto-populate-checkbox"
                        label="Auto-populate line items from source"
                        checked={autoPopulateLines}
                        onChange={(e) => setAutoPopulateLines(e.target.checked)}
                        disabled={submitting}
                        className="fw-semibold text-dark"
                      />
                    </Form.Group>
                  </Col>
                </Row>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" size="sm" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          {creationMode && (
            <Button variant="primary" size="sm" type="submit" disabled={submitting || loadingOptions}>
              {submitting ? (
                <>
                  <Spinner size="sm" className="me-1" /> Submitting...
                </>
              ) : (
                'Raise RFQ'
              )}
            </Button>
          )}
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateRfqModal
