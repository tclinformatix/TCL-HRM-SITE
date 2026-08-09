'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useState, useEffect, useCallback, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import { showToast } from '@/utils/toast'
import { rfqApi } from '../utils/rfqApi'
import { buildSupplierItems, buildPlainSupplierItems } from '../utils/vendorMatch'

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

  // Capability matching: which vendors can deliver the items of the chosen source?
  const [matchedSuppliers, setMatchedSuppliers] = useState(null) // null = not matched yet
  const [matchedItems, setMatchedItems] = useState([])
  const [matchLoading, setMatchLoading] = useState(false)
  const [onlyCapable, setOnlyCapable] = useState(false)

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

  // Once an RFQ source is chosen we know exactly which items are being quoted, so
  // ask the backend which vendors can actually deliver them (matched on exact
  // item / sub-category / category) and rank the picker by that.
  const sourceId = creationMode === 'requisition' ? raisedForPoId : creationMode === 'po' ? poId : ''

  useEffect(() => {
    if (!show || !companyId || !sourceId) {
      setMatchedSuppliers(null)
      setMatchedItems([])
      return
    }
    let cancelled = false

    ;(async () => {
      setMatchLoading(true)
      try {
        const data = await rfqApi.getCapableVendors({
          companyId,
          raisedForPoId: creationMode === 'requisition' ? sourceId : undefined,
          poId: creationMode === 'po' ? sourceId : undefined,
        })
        if (cancelled) return
        setMatchedSuppliers(data?.suppliers || [])
        setMatchedItems(data?.items || [])
      } catch (err) {
        if (cancelled) return
        // Non-fatal: fall back to the plain (unranked) supplier list.
        setMatchedSuppliers(null)
        setMatchedItems([])
        showToast(err.message || 'Could not match vendor capabilities', 'warning')
      } finally {
        if (!cancelled) setMatchLoading(false)
      }
    })()

    return () => { cancelled = true }
  }, [show, companyId, sourceId, creationMode])

  // Map suppliers to the shape SearchableCheckboxList expects. With match data we
  // add coverage badges + capability pills (already ranked by the backend);
  // without it (no source picked yet) we fall back to plain names.
  const supplierItems = useMemo(() => {
    if (!matchedSuppliers) return buildPlainSupplierItems(suppliers)

    const items = buildSupplierItems(matchedSuppliers)
    if (!onlyCapable) return items
    return items.filter((i) => i.matchedCount > 0)
  }, [matchedSuppliers, suppliers, onlyCapable])

  const capableCount = useMemo(
    () => (matchedSuppliers || []).filter((s) => (s.matched_count || 0) > 0).length,
    [matchedSuppliers],
  )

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
                        { label: 'Request from Raised Requisitions for PO', value: 'requisition' },
                        { label: 'Request from Purchase Orders', value: 'po' }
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

                  {/* Suppliers — ranked by what they can actually deliver for this RFQ */}
                  <Col md={12}>
                    {matchedSuppliers && (
                      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                        <div className="text-muted fs-12 d-flex align-items-center gap-1">
                          <IconifyIcon
                            icon={matchLoading ? 'solar:refresh-broken' : 'solar:magic-stick-3-broken'}
                            className="fs-14"
                          />
                          {matchLoading ? (
                            'Matching vendor capabilities…'
                          ) : (
                            <>
                              <strong className="text-dark">{capableCount}</strong> of{' '}
                              {matchedSuppliers.length} vendors can deliver{' '}
                              {matchedItems.length > 0 && (
                                <>
                                  part of the <strong className="text-dark">{matchedItems.length}</strong>{' '}
                                  item{matchedItems.length !== 1 ? 's' : ''} in this RFQ
                                </>
                              )}
                              . Best matches first.
                            </>
                          )}
                        </div>
                        <Form.Check
                          type="switch"
                          id="rfq-only-capable"
                          className="fs-12"
                          label="Only vendors who can deliver these items"
                          checked={onlyCapable}
                          onChange={(e) => setOnlyCapable(e.target.checked)}
                          disabled={submitting || matchLoading}
                        />
                      </div>
                    )}

                    <SearchableCheckboxList
                      items={supplierItems}
                      selectedIds={selectedSupplierIds}
                      onToggle={toggleSupplier}
                      onSelectAll={handleSelectAllSuppliers}
                      placeholder="Search suppliers by name, or by what they deliver…"
                      disabled={submitting}
                      label="Selected Suppliers"
                      required
                      emptyText={
                        onlyCapable
                          ? 'No vendor is tagged with these items. Turn off the filter, or tag capabilities in Vendor Management.'
                          : 'No suppliers available'
                      }
                      labelText={`Selected: ${selectedSupplierIds.length} supplier${selectedSupplierIds.length !== 1 ? 's' : ''}`}
                      showIdBadge={false}
                      gridMinWidth={matchedSuppliers ? '340px' : '260px'}
                    />
                  </Col>

                  {/* Deadline & Delivery Location */}
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="fw-semibold">Deadline <span className="text-danger">*</span></Form.Label>
                      <UniversalDatePicker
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
                        <UniversalDatePicker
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
