'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import { showToast } from '@/utils/toast'
import { comparativeStatementApi } from '../utils/comparativeStatementApi'

const CreateComparativeStatementModal = ({ show = false, onHide = () => {}, companyId = '', onSuccess = () => {} }) => {
  const [submitting, setSubmitting] = useState(false)
  const [loadingOptions, setLoadingOptions] = useState(false)
  const [loadingQuotations, setLoadingQuotations] = useState(false)

  // Options from API
  const [rfqs, setRfqs] = useState([])
  const [supplierQuotations, setSupplierQuotations] = useState([])

  // Form Fields
  const [rfqId, setRfqId] = useState('')
  const [selectedQuotationIds, setSelectedQuotationIds] = useState([])
  const [recommendationNotes, setRecommendationNotes] = useState('')

  // Load options for company
  const loadOptions = useCallback(async () => {
    if (!companyId) return
    setLoadingOptions(true)
    try {
      const data = await comparativeStatementApi.getUtils({ company_id: companyId })
      setRfqs(data?.request_for_quotations || [])
      setSupplierQuotations([])
    } catch (err) {
      showToast(err.message || 'Failed to load options for company.', 'danger')
    } finally {
      setLoadingOptions(false)
    }
  }, [companyId])

  // Reset form when modal opens/closes
  useEffect(() => {
    if (show) {
      setRfqId('')
      setSelectedQuotationIds([])
      setRecommendationNotes('')
      setRfqs([])
      setSupplierQuotations([])
      if (companyId) {
        loadOptions()
      }
    }
  }, [show, companyId, loadOptions])

  // Format RFQs for dropdown
  const rfqOptions = useMemo(() => {
    return rfqs.map((r) => ({
      value: String(r.id),
      label: r.rfq_no,
    }))
  }, [rfqs])

  // Fetch quotations for the selected RFQ
  const fetchQuotationsForRfq = useCallback(
    async (selectedRfqId) => {
      if (!companyId || !selectedRfqId) {
        setSupplierQuotations([])
        return
      }
      setLoadingQuotations(true)
      try {
        const data = await comparativeStatementApi.getUtils({
          company_id: companyId,
          rfq_id: selectedRfqId,
        })
        setSupplierQuotations(data?.supplier_quotations || [])
      } catch (err) {
        showToast(err.message || 'Failed to load supplier quotations for selected RFQ.', 'danger')
        setSupplierQuotations([])
      } finally {
        setLoadingQuotations(false)
      }
    },
    [companyId],
  )

  // Map to SearchableCheckboxList format
  const quotationItems = useMemo(() => {
    return supplierQuotations.map((sq) => ({
      id: String(sq.id),
      name: sq.supplier_name || '—',
      subtitle: '',
      badgeText: sq.quotation_no,
      badgeTitle: sq.quotation_no,
    }))
  }, [supplierQuotations])

  // Reset selected quotations and fetch quotations when RFQ changes
  const handleRfqChange = (val) => {
    setRfqId(val)
    setSelectedQuotationIds([])
    fetchQuotationsForRfq(val)
  }

  // Toggle quotation selection
  const toggleQuotation = (quotationId) => {
    setSelectedQuotationIds((prev) => {
      const qId = String(quotationId)
      if (prev.includes(qId)) {
        return prev.filter((id) => id !== qId)
      } else {
        return [...prev, qId]
      }
    })
  }

  // Handle select all / deselect all quotations
  const handleSelectAllQuotations = useCallback((ids, select) => {
    setSelectedQuotationIds((prev) => {
      if (select) {
        const unique = new Set([...prev, ...ids])
        return Array.from(unique)
      } else {
        return prev.filter((id) => !ids.includes(id))
      }
    })
  }, [])

  // Handle Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!companyId) {
      showToast('Company selection is required.', 'danger')
      return
    }
    if (!rfqId) {
      showToast('RFQ selection is required.', 'danger')
      return
    }
    if (!selectedQuotationIds || selectedQuotationIds.length === 0) {
      showToast('Please select at least one supplier quotation to compare.', 'danger')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        rfq_id: rfqId,
        compared_quotation_ids: selectedQuotationIds,
        recommendation_notes: recommendationNotes || '',
      }

      const response = await comparativeStatementApi.create(payload)
      showToast(response?.message || 'Comparative Statement created successfully!', 'success')
      onSuccess(response?.data || response)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create Comparative Statement.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-add-broken" />
          Create Comparative Statement (CS)
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {loadingOptions ? (
            <div className="text-center py-5">
              <Spinner size="md" className="text-primary mb-2" />
              <div className="text-muted fs-13">Loading options...</div>
            </div>
          ) : (
            <Row className="g-3">
              {/* RFQ Selection */}
              <Col md={12}>
                <Form.Group>
                  <UniversalSearchableDropdown
                    options={rfqOptions}
                    value={rfqId}
                    onChange={(e) => handleRfqChange(e.target.value)}
                    label="Select RFQ"
                    placeholder="Select Request For Quotation (RFQ)..."
                    showIcon={false}
                    required
                    disabled={submitting}
                  />
                </Form.Group>
              </Col>

              {/* Quotations Checklist */}
              {rfqId && (
                <Col md={12}>
                  {loadingQuotations ? (
                    <div className="text-center py-4">
                      <Spinner size="sm" className="text-primary mb-2" />
                      <div className="text-muted fs-12">Loading quotations...</div>
                    </div>
                  ) : (
                    <SearchableCheckboxList
                      items={quotationItems}
                      selectedIds={selectedQuotationIds}
                      onToggle={toggleQuotation}
                      onSelectAll={handleSelectAllQuotations}
                      placeholder="Search quotations..."
                      disabled={submitting}
                      label="Supplier Quotations to Compare"
                      required
                      emptyText="No quotations found for the selected RFQ"
                      labelText={`Selected: ${selectedQuotationIds.length} quotation${selectedQuotationIds.length !== 1 ? 's' : ''}`}
                      showIdBadge={false}
                    />
                  )}
                </Col>
              )}

              {/* Recommendation Notes */}
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Recommendation Notes</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    placeholder="Enter recommendation notes..."
                    value={recommendationNotes}
                    onChange={(e) => setRecommendationNotes(e.target.value)}
                    disabled={submitting}
                  />
                </Form.Group>
              </Col>
            </Row>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" size="sm" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" disabled={submitting || loadingOptions || !rfqId}>
            {submitting ? (
              <>
                <Spinner size="sm" className="me-1" /> Submitting...
              </>
            ) : (
              'Create Statement'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateComparativeStatementModal
