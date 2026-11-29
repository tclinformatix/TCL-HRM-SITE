'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form, Spinner, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import 'react-quill/dist/quill.snow.css'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { termsAndConditionsApi } from '../utils/termsAndConditionsApi'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import { formatLongDate } from 'react-calendar/dist/shared/dateFormatter.js'
import { fmtDate } from '@/app/(admin)/requisition-management/requisition-list/utils/helper'
import { sanitizeHtml } from '@/utils/sanitizeHtml'
import { useUtilsList } from '@/hooks/useUtilsOptions'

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

  const { loading: permissionsLoading, can } = useModulePermissions('terms-and-conditions')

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

  const [selectedSupplierIds, setSelectedSupplierIds] = useState([])
  const [supplierCompanyId, setSupplierCompanyId] = useState('')

  // Suppliers for the edit form: paginated + server-searchable (utility-informations `suppliers`)
  const supplierList = useUtilsList(termsAndConditionsApi.getUtils, 'suppliers', {
    params: { company_id: supplierCompanyId },
    enabled: isEditing && !!supplierCompanyId,
  })
  const loadingSuppliers = supplierList.loading && supplierList.rows.length === 0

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
    let defaultCompany = ''
    if (details) {
      if (details.company && typeof details.company === 'string' && details.company !== 'undefined') {
        defaultCompany = details.company
      } else if (details.company && typeof details.company === 'object' && details.company.id) {
        defaultCompany = details.company.id
      } else if (details.company_id && typeof details.company_id === 'string' && details.company_id !== 'undefined') {
        defaultCompany = details.company_id
      }
    }
    if (!defaultCompany) {
      const urlCompany = searchParams.get('company')
      if (urlCompany && urlCompany !== 'undefined') {
        defaultCompany = urlCompany
      }
    }
    router.push(`/procurement-management/terms-and-conditions?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleStartEdit = async () => {
    setIsEditing(true)
    
    let activeCompanyId = ''
    if (details) {
      if (details.company && typeof details.company === 'string' && details.company !== 'undefined') {
        activeCompanyId = details.company
      } else if (details.company && typeof details.company === 'object' && details.company.id) {
        activeCompanyId = details.company.id
      } else if (details.company_id && typeof details.company_id === 'string' && details.company_id !== 'undefined') {
        activeCompanyId = details.company_id
      }
    }
    if (!activeCompanyId) {
      const urlCompany = searchParams.get('company')
      if (urlCompany && urlCompany !== 'undefined') {
        activeCompanyId = urlCompany
      }
    }

    if (activeCompanyId) {
      setSupplierCompanyId(String(activeCompanyId))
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

  // Already-assigned suppliers stay listed (and checked) even when they are not on a loaded page.
  const supplierItems = useMemo(() => {
    const rows = supplierList.rows
    const assigned = (details?.for_supplier || []).filter(
      (sup) => sup?.id && !rows.some((r) => String(r.id) === String(sup.id)),
    )
    return [...assigned, ...rows].map((sup) => ({
      id: String(sup.id),
      name: sup.supplier_name,
      subtitle: sup.supplier_code ? `Code: ${sup.supplier_code}` : 'Supplier',
    }))
  }, [supplierList.rows, details])

  const handleSubmitEdit = async (e) => {
    if (e && e.preventDefault) e.preventDefault()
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
      let activeCompanyId = ''
      if (details) {
        if (details.company && typeof details.company === 'string' && details.company !== 'undefined') {
          activeCompanyId = details.company
        } else if (details.company && typeof details.company === 'object' && details.company.id) {
          activeCompanyId = details.company.id
        } else if (details.company_id && typeof details.company_id === 'string' && details.company_id !== 'undefined') {
          activeCompanyId = details.company_id
        }
      }
      if (!activeCompanyId) {
        const urlCompany = searchParams.get('company')
        if (urlCompany && urlCompany !== 'undefined') {
          activeCompanyId = urlCompany
        }
      }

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
      <>
        <PageTitle title={isEditing ? 'Edit Terms & Conditions' : 'Terms & Conditions Details'} />

        {details && (
          <>
            <DetailsPageHeader
              record={details}
              customStatus={details.is_active ? 'Active' : 'Inactive'}
              can={can}
              api={termsAndConditionsApi}
              modelName="Terms & Conditions"
              title={isEditing ? `Edit: ${details.title}` : details.title || 'Terms & Conditions Details'}
              subTitle={details.company_name}
              onBack={handleBack}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              submitting={submitting}
              onStartEdit={handleStartEdit}
              onSubmitEdit={handleSubmitEdit}
              confirmSave={true}
              saveConfirmMessage="Are you sure you want to save the changes made to the Terms & Conditions details?"
              onCancelEdit={handleCancelEdit}
              onDeleteSuccess={handleBack}
            />

            <Row className="g-3">
              <Col xl={12}>
                <DetailsCard
                  title="Template Specifications"
                  isEditing={isEditing}
                  editContent={
                    <Row className="g-3">
                      <DetailsFormField
                        label="Title"
                        required
                        type="text"
                        value={formData.title}
                        onChange={(e) => handleFormChange('title', e.target.value)}
                        disabled={submitting}
                        xl={12}
                        lg={12}
                        sm={12}
                      />

                      <DetailsFormField
                        label="Terms & Conditions"
                        required
                        xl={12}
                        lg={12}
                        sm={12}
                      >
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
                      </DetailsFormField>

                      <Col md={6}>
                        {loadingSuppliers ? (
                          <div className="text-center py-3">
                            <Spinner size="sm" className="me-2" />
                            <span className="text-muted fs-12">Loading suppliers...</span>
                          </div>
                        ) : (
                          <SearchableCheckboxList
                            {...supplierList.listProps}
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
                            showIdBadge={false}
                          />
                        )}
                      </Col>

                      <DetailsFormField xl={12} lg={12} sm={12}>
                        <Form.Check
                          type="checkbox"
                          id="edit-is-active-checkbox"
                          label="Active Status"
                          checked={formData.is_active}
                          onChange={(e) => handleFormChange('is_active', e.target.checked)}
                          disabled={submitting}
                          className="fw-semibold text-dark mb-0"
                        />
                      </DetailsFormField>
                    </Row>
                  }
                >
                  <DetailsField label="Title" value={details.title} />
                  <DetailsField label="Company" value={details.company_name} />
                  <DetailsField label="Status">
                    <Badge bg={details.is_active ? 'success' : 'secondary'} className="fw-semibold fs-11">
                      {details.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </DetailsField>
                  <DetailsField label="Terms & Conditions" xl={12} lg={12} sm={12}>
                    <div
                      className="p-3 rounded border bg-light-subtle text-dark fs-13 ql-editor h-auto"
                      style={{ wordBreak: 'break-word', minHeight: '100px' }}
                      dangerouslySetInnerHTML={{ __html: details.terms_and_conditions ? sanitizeHtml(details.terms_and_conditions) : '—' }}
                    />
                  </DetailsField>
                  <DetailsField label="Assigned Suppliers" xl={12} lg={12} sm={12}>
                    <div className="d-flex flex-wrap gap-1">
                      {details.for_supplier && details.for_supplier.length > 0 ? (
                        details.for_supplier.map((sup) => (
                          <Badge key={sup.id} bg="primary-subtle" className="text-primary border border-primary-subtle px-2 py-1 fs-11">
                            {sup.supplier_name}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-muted fs-12">No suppliers assigned</span>
                      )}
                    </div>
                  </DetailsField>
                  <DetailsField label="Created By" value={details.created_by_name} />
                  <DetailsField
                    label="Created At"
                    value={details.created_at ? fmtDate(details.created_at) : '—'}
                    fontMonospace
                  />
                  <DetailsField label="Updated By" value={details.updated_by_name} />
                  <DetailsField
                    label="Updated At"
                    value={details.updated_at ? fmtDate(details.updated_at) : '—'}
                    fontMonospace
                  />
                </DetailsCard>
              </Col>
            </Row>
          </>
        )}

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
      </>
    </PageAccessGuard>
  )
}

export default TermsAndConditionsDetailsPage
