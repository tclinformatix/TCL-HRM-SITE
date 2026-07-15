'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import dynamic from 'next/dynamic'
import 'react-quill/dist/quill.snow.css'
import AppButton from '@/components/ui/AppButton'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import { termsAndConditionsApi } from '../utils/termsAndConditionsApi'
import { showToast } from '@/utils/toast'

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false })

const quillModules = {
  toolbar: [
    [{ header: [1, 2, false] }],
    ['bold', 'italic', 'underline', 'strike', 'blockquote'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link', 'clean'],
  ],
}

const CreateTermsAndConditionsModal = ({
  show,
  onHide,
  onSubmit,
  company,
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    title: '',
    terms_and_conditions: '',
    is_active: true,
  })

  const [suppliers, setSuppliers] = useState([])
  const [loadingSuppliers, setLoadingSuppliers] = useState(false)
  const [selectedSupplierIds, setSelectedSupplierIds] = useState([])

  // Load suppliers utility information when modal opens and company is set
  useEffect(() => {
    if (show && company) {
      setLoadingSuppliers(true)
      termsAndConditionsApi.getUtils(company)
        .then((data) => {
          setSuppliers(data.suppliers || [])
        })
        .catch((err) => {
          showToast(err.message || 'Failed to load suppliers for this company.', 'danger')
        })
        .finally(() => {
          setLoadingSuppliers(false)
        })
    } else {
      setSuppliers([])
    }
  }, [show, company])

  // Reset form state
  useEffect(() => {
    if (show) {
      setFormData({
        title: '',
        terms_and_conditions: '',
        is_active: true,
      })
      setSelectedSupplierIds([])
    }
  }, [show])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const toggleSupplier = (supplierId) => {
    const sId = String(supplierId)
    setSelectedSupplierIds((prev) => {
      if (prev.includes(sId)) {
        return prev.filter((id) => id !== sId)
      } else {
        return [...prev, sId]
      }
    })
  }

  const handleSelectAllSuppliers = (supplierIds, select) => {
    setSelectedSupplierIds((prev) => {
      if (select) {
        const unique = new Set([...prev, ...supplierIds])
        return Array.from(unique)
      } else {
        return prev.filter((id) => !supplierIds.includes(id))
      }
    })
  }

  const supplierItems = useMemo(() => {
    return suppliers.map((sup) => ({
      id: String(sup.id),
      name: sup.supplier_name,
      subtitle: sup.supplier_code ? `Code: ${sup.supplier_code}` : 'Supplier',
    }))
  }, [suppliers])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      showToast('Title is required.', 'warning')
      return
    }

    // Strip HTML tags to validate if there is actual content
    const cleanedText = formData.terms_and_conditions.replace(/<[^>]*>/g, '').trim()
    if (!cleanedText) {
      showToast('Terms and Conditions text is required.', 'warning')
      return
    }

    const numericOrStringSuppliers = selectedSupplierIds.map((id) =>
      isNaN(Number(id)) ? id : Number(id)
    )

    onSubmit({
      company: isNaN(Number(company)) ? company : Number(company),
      title: formData.title.trim(),
      terms_and_conditions: formData.terms_and_conditions,
      for_supplier: numericOrStringSuppliers,
      is_active: formData.is_active,
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>Create Terms & Conditions</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Title <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  placeholder="e.g. Standard Purchase Terms"
                  required
                  disabled={submitting}
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Terms & Conditions Text <span className="text-danger">*</span>
                </Form.Label>
                <div className="quill-editor-wrapper bg-white rounded border">
                  <ReactQuill
                    theme="snow"
                    value={formData.terms_and_conditions}
                    onChange={(val) => handleChange('terms_and_conditions', val)}
                    modules={quillModules}
                    placeholder="All purchase orders are subject to the following terms and conditions..."
                    readOnly={submitting}
                  />
                </div>
              </Form.Group>
            </Col>

            <Col md={12}>
              {loadingSuppliers ? (
                <div className="text-center py-3">
                  <Spinner size="sm" className="me-2" />
                  <span className="text-muted fs-12">Loading suppliers...</span>
                </div>
              ) : (
                <SearchableCheckboxList
                  items={supplierItems}
                  selectedIds={selectedSupplierIds}
                  onToggle={toggleSupplier}
                  onSelectAll={handleSelectAllSuppliers}
                  placeholder="Search suppliers by name or code..."
                  disabled={submitting}
                  label="Select Suppliers"
                  required={false}
                  emptyText="No suppliers found for this company"
                  labelText={`Selected: ${selectedSupplierIds.length} supplier${selectedSupplierIds.length !== 1 ? 's' : ''}`}
                  showIdBadge={false}
                />
              )}
            </Col>

            <Col md={12}>
              <Form.Group className="mb-0">
                <Form.Check
                  type="checkbox"
                  id="create-is-active-checkbox"
                  label="Active Status"
                  checked={formData.is_active}
                  onChange={(e) => handleChange('is_active', e.target.checked)}
                  disabled={submitting}
                  className="fw-semibold text-dark"
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            type="submit"
            className="d-inline-flex align-items-center gap-1"
            disabled={submitting || !formData.title || !formData.terms_and_conditions}
          >
            {submitting && <Spinner animation="border" size="sm" />}
            <span>Create Template</span>
          </AppButton>
        </Modal.Footer>
      </Form>
      <style jsx global>{`
        .quill-editor-wrapper .ql-toolbar {
          border: none;
          border-bottom: 1px solid #dee2e6;
        }
        .quill-editor-wrapper .ql-container {
          border: none;
        }
        .quill-editor-wrapper .ql-editor {
          min-height: 180px;
          max-height: 320px;
          font-size: 13px;
        }
      `}</style>
    </Modal>
  )
}

export default CreateTermsAndConditionsModal
