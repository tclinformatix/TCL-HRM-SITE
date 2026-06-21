'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Form, Spinner, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import 'react-quill/dist/quill.snow.css'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import BackButton from '@/components/BackButton'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SearchableCheckboxList from '@/components/SearchableCheckboxList'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { termsAndConditionsApi } from '../utils/termsAndConditionsApi'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false })

const quillModules = {
  toolbar: [
    [{ header: [1, 2, false] }],
    ['bold', 'italic', 'underline', 'strike', 'blockquote'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link', 'clean'],
  ],
}

const TermsAndConditionsDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const termsId = params?.id

  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'terms-and-conditions': ['view', 'update', 'audit-view'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('terms-and-conditions', 'view'),
      update: hasPermission('terms-and-conditions', 'update'),
      auditView: hasPermission('terms-and-conditions', 'audit-view'),
    }),
    [hasPermission],
  )

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Edit form states
  const [formData, setFormData] = useState({
    title: '',
    terms_and_conditions: '',
    is_active: true,
  })

  const [suppliers, setSuppliers] = useState([])
  const [loadingSuppliers, setLoadingSuppliers] = useState(false)
  const [selectedSupplierIds, setSelectedSupplierIds] = useState([])

  const loadDetails = useCallback(async () => {
    if (!termsId) return
    setPageLoading(true)
    try {
      const data = await termsAndConditionsApi.getDetails(termsId)
      setDetails(data)

      // Initialize form data
      setFormData({
        title: data.title || '',
        terms_and_conditions: data.terms_and_conditions || '',
        is_active: data.is_active ?? true,
      })

      // Set prefilled suppliers
      const prefilledSuppliers = (data.for_supplier || []).map((sup) => String(sup.id))
      setSelectedSupplierIds(prefilledSuppliers)
    } catch (err) {
      showToast(err.message || 'Failed to load Terms & Conditions details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [termsId])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/procurement-management/terms-and-conditions?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleStartEdit = async () => {
    setIsEditing(true)
    const activeCompanyId = searchParams.get('company') || details?.company || details?.company_id
    if (activeCompanyId && suppliers.length === 0) {
      setLoadingSuppliers(true)
      try {
        const utilsData = await termsAndConditionsApi.getUtils(activeCompanyId)
        setSuppliers(utilsData.suppliers || [])
      } catch (err) {
        showToast(err.message || 'Failed to load suppliers for editing.', 'danger')
      } finally {
        setLoadingSuppliers(false)
      }
    }
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        title: details.title || '',
        terms_and_conditions: details.terms_and_conditions || '',
        is_active: details.is_active ?? true,
      })
      const prefilledSuppliers = (details.for_supplier || []).map((sup) => String(sup.id))
      setSelectedSupplierIds(prefilledSuppliers)
    }
    setIsEditing(false)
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

  const handleSubmitEdit = async (e) => {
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

    setSubmitting(true)
    try {
      const activeCompanyId = searchParams.get('company') || details?.company || details?.company_id
      const numericOrStringSuppliers = selectedSupplierIds.map((id) =>
        isNaN(Number(id)) ? id : Number(id)
      )

      const patchData = {
        company: isNaN(Number(activeCompanyId)) ? activeCompanyId : Number(activeCompanyId),
        title: formData.title.trim(),
        terms_and_conditions: formData.terms_and_conditions,
        for_supplier: numericOrStringSuppliers,
        is_active: formData.is_active,
      }

      await termsAndConditionsApi.update(termsId, patchData)
      showToast('Terms & Conditions updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update Terms & Conditions.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Terms & Conditions Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="terms-and-conditions" requiredAction="view">
      <PageTitle subName="Procurement Management" title={isEditing ? 'Edit Terms & Conditions' : 'Terms & Conditions Details'} />

      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3 flex-nowrap">
              <BackButton onClick={handleBack} />
              <div>
                <h5 className="mb-0">{isEditing ? `Edit: ${details?.title}` : details?.title || 'Terms & Conditions Details'}</h5>
                <small className="text-muted font-monospace">{details?.company_name}</small>
              </div>
            </div>

            <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
              {!isEditing ? (
                <>
                  {can.update && (
                    <AppButton
                      variant="soft-warning"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={handleStartEdit}
                    >
                      <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                      Edit Terms & Conditions
                    </AppButton>
                  )}
                  {can.auditView && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={recordHistory.show}
                    >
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
                    disabled={submitting}
                  >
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
                    disabled={submitting}
                  >
                    Cancel
                  </AppButton>
                </>
              )}
            </div>
          </div>
        </Col>
      </Row>

      <Row className="g-3">
        <Col xl={12}>
          <Card className="h-100">
            <CardHeader className="py-2 border-bottom">
              <h6 className="mb-0">Template Specifications</h6>
            </CardHeader>
            <CardBody className="p-3">
              {!isEditing ? (
                /* High-Density Overview/Metadata Grid */
                <Row className="gy-3 gx-3">
                  <Col xl={4} lg={6} sm={12}>
                    <span className="text-muted fs-12 mb-1 d-block">Title</span>
                    <span className="text-dark fw-semibold fs-13">{details?.title || '—'}</span>
                  </Col>

                  <Col xl={4} lg={6} sm={12}>
                    <span className="text-muted fs-12 mb-1 d-block">Company</span>
                    <span className="text-dark fw-semibold fs-13">{details?.company_name || '—'}</span>
                  </Col>

                  <Col xl={4} lg={6} sm={12}>
                    <span className="text-muted fs-12 mb-1 d-block">Status</span>
                    <Badge bg={details?.is_active ? 'success' : 'secondary'} className="fw-semibold fs-11">
                      {details?.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </Col>

                  <Col xl={12}>
                    <span className="text-muted fs-12 mb-1 d-block">Terms & Conditions</span>
                    <div
                      className="p-3 rounded border bg-light-subtle text-dark fs-13 ql-editor"
                      style={{ wordBreak: 'break-word', minHeight: '100px' }}
                      dangerouslySetInnerHTML={{ __html: details?.terms_and_conditions || '—' }}
                    />
                  </Col>

                  <Col xl={12}>
                    <span className="text-muted fs-12 mb-1 d-block mt-4">Assigned Suppliers</span>
                    <div className="d-flex flex-wrap gap-1">
                      {details?.for_supplier && details.for_supplier.length > 0 ? (
                        details.for_supplier.map((sup) => (
                          <Badge key={sup.id} bg="primary-subtle" className="text-primary border border-primary-subtle px-2 py-1 fs-11">
                            {sup.supplier_name}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-muted fs-12">No suppliers assigned</span>
                      )}
                    </div>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Created By</span>
                    <span className="text-dark fw-semibold fs-13">{details?.created_by_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Created At</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">
                      {details?.created_at ? formatDate(details.created_at) : '—'}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Updated By</span>
                    <span className="text-dark fw-semibold fs-13">{details?.updated_by_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Updated At</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">
                      {details?.updated_at ? formatDate(details.updated_at) : '—'}
                    </span>
                  </Col>
                </Row>
              ) : (
                /* Editable Form Grid */
                <Form onSubmit={handleSubmitEdit}>
                  <Row className="g-3">
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Title <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="text"
                          value={formData.title}
                          onChange={(e) => handleFormChange('title', e.target.value)}
                          required
                          disabled={submitting}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Terms & Conditions <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="quill-editor-wrapper bg-white rounded border">
                          <ReactQuill
                            theme="snow"
                            value={formData.terms_and_conditions}
                            onChange={(val) => handleFormChange('terms_and_conditions', val)}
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
                          label="Edit Assigned Suppliers"
                          required={false}
                          emptyText="No suppliers found for this company"
                          labelText={`Selected: ${selectedSupplierIds.length} supplier${selectedSupplierIds.length !== 1 ? 's' : ''}`}
                        />
                      )}
                    </Col>

                    <Col md={12}>
                      <Form.Group className="mb-0">
                        <Form.Check
                          type="checkbox"
                          id="edit-is-active-checkbox"
                          label="Active Status"
                          checked={formData.is_active}
                          onChange={(e) => handleFormChange('is_active', e.target.checked)}
                          disabled={submitting}
                          className="fw-semibold text-dark"
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                </Form>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <RecordHistoryModal
        show={recordHistory.open}
        onHide={recordHistory.hide}
        fetchData={() => termsAndConditionsApi.getHistory(termsId)}
        modelName={`Terms & Conditions: ${details?.title || ''}`}
      />
      <style jsx global>{`
        .quill-editor-wrapper .ql-toolbar {
          border: none;
          border-bottom: 1px solid #dee2e6;
        }
        .quill-editor-wrapper .ql-container {
          border: none;
        }
        .quill-editor-wrapper .ql-editor {
          min-height: 200px;
          max-height: 400px;
          font-size: 13px;
        }
      `}</style>
    </PageAccessGuard>
  )
}

export default TermsAndConditionsDetailsPage
