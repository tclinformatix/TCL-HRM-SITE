'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import { showToast } from '@/utils/toast'
import { comparativeStatementApi } from '../utils/comparativeStatementApi'
import useUtilsOptions, { useUtilsList } from '@/hooks/useUtilsOptions'

const CreateComparativeStatementModal = ({ show = false, onHide = () => {}, companyId = '', onSuccess = () => {} }) => {
  const [submitting, setSubmitting] = useState(false)
  // Form Fields
  const [rfqId, setRfqId] = useState('')
  const [selectedQuotationIds, setSelectedQuotationIds] = useState([])
  const [recommendationNotes, setRecommendationNotes] = useState('')

  // Published RFQs: paginated + server-searchable (comparision-cs/utils `request_for_quotations`)
  const rfqField = useUtilsOptions(comparativeStatementApi.getUtils, 'request_for_quotations', {
    params: { company_id: companyId },
    enabled: !!show && !!companyId,
    labelKey: 'rfq_no',
  })
  const rfqOptions = rfqField.options
  const loadingOptions = rfqField.loading && rfqOptions.length === 0

  // Submitted quotations of the chosen RFQ (comparision-cs/utils `supplier_quotations`)
  const quotationList = useUtilsList(comparativeStatementApi.getUtils, 'supplier_quotations', {
    params: { company_id: companyId, rfq_id: rfqId },
    enabled: !!show && !!companyId && !!rfqId,
  })
  const supplierQuotations = quotationList.rows
  const loadingQuotations = quotationList.loading && supplierQuotations.length === 0

  // Reset form when modal opens/closes
  useEffect(() => {
    if (show) {
      setRfqId('')
      setSelectedQuotationIds([])
      setRecommendationNotes('')
    }
  }, [show, companyId])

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
                    {...rfqField.dropdownProps}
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
                <Col md={6}>
                  {loadingQuotations ? (
                    <div className="text-center py-4">
                      <Spinner size="sm" className="text-primary mb-2" />
                      <div className="text-muted fs-12">Loading quotations...</div>
                    </div>
                  ) : (
                    <SearchableCheckboxList
                      {...quotationList.listProps}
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
