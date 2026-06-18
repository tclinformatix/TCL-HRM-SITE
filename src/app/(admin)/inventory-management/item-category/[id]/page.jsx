'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Form, Spinner } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import BackButton from '@/components/BackButton'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { itemCategoryApi } from '../utils/itemCategoryApi'
import { showToast } from '@/utils/toast'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'

const ItemCategoryDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const categoryId = params?.id

  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'item-category': ['view', 'update', 'audit-view'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('item-category', 'view'),
      update: hasPermission('item-category', 'update'),
      auditView: hasPermission('item-category', 'audit-view'),
    }),
    [hasPermission],
  )

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Options states
  const [parentCategoryOptions, setParentCategoryOptions] = useState([])
  const [valuationMethodOptions, setValuationMethodOptions] = useState([])
  const [accountOptions, setAccountOptions] = useState([])

  // Edit form states
  const [formData, setFormData] = useState({
    name: '',
    parent: '',
    valuation_method: '',
    inventory_account: '',
    cogs_account: '',
    adjustment_account: '',
    is_active: true,
    category_priority: 0,
  })

  const loadDetails = useCallback(async () => {
    if (!categoryId) return
    setPageLoading(true)
    try {
      const data = await itemCategoryApi.getDetails(categoryId)
      setDetails(data)

      // Initialize form data
      setFormData({
        name: data.name || '',
        parent: data.parent || '',
        valuation_method: data.valuation_method || '',
        inventory_account: data.inventory_account || '',
        cogs_account: data.cogs_account || '',
        adjustment_account: data.adjustment_account || '',
        is_active: data.is_active ?? true,
        category_priority: data.category_priority ?? 0,
      })

      // Fetch options using the category's company ID
      const companyId = data.company || searchParams.get('company')
      if (companyId) {
        const utils = await itemCategoryApi.getUtils(companyId)
        // Filter out this category itself from the parents dropdown to prevent circular dependencies
        const filteredCategories = (utils?.item_categories || []).filter((cat) => String(cat.id) !== String(categoryId))
        setParentCategoryOptions(filteredCategories)

        if (utils?.valuation_method) {
          const methods = Object.entries(utils.valuation_method).map(([value, label]) => ({
            value,
            label,
          }))
          setValuationMethodOptions(methods)
        } else {
          setValuationMethodOptions([])
        }

        setAccountOptions(Array.isArray(utils?.accounts) ? utils.accounts : [])
      }
    } catch (err) {
      showToast(err.message || 'Failed to load item category details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [categoryId, searchParams])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/item-category?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        name: details.name || '',
        parent: details.parent || '',
        valuation_method: details.valuation_method || '',
        inventory_account: details.inventory_account || '',
        cogs_account: details.cogs_account || '',
        adjustment_account: details.adjustment_account || '',
        is_active: details.is_active ?? true,
        category_priority: details.category_priority ?? 0,
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.valuation_method) {
      showToast('Name and Valuation Method are required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const patchData = {
        name: formData.name.trim(),
        parent: formData.parent ? formData.parent : null,
        valuation_method: formData.valuation_method,
        inventory_account: formData.inventory_account ? formData.inventory_account : null,
        cogs_account: formData.cogs_account ? formData.cogs_account : null,
        adjustment_account: formData.adjustment_account ? formData.adjustment_account : null,
        is_active: formData.is_active,
        category_priority: Number(formData.category_priority) || 0,
      }

      await itemCategoryApi.update(categoryId, patchData)
      showToast('Item Category updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update item category.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Option arrays for selectors
  const parentOptions = useOpt(parentCategoryOptions, 'id', 'name')
  const valuationOptions = useOpt(valuationMethodOptions, 'value', 'label')
  const accountOptionsList = useOpt(accountOptions, 'id', (acc) => `${acc.name} (${acc.code})`)

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Item Category Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="item-category" requiredAction="view">
      <PageTitle subName="Inventory Management" title={isEditing ? 'Edit Item Category' : 'Item Category Details'} />

      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3 flex-nowrap">
              <BackButton onClick={handleBack} className="" />
              <div>
                <h5 className="mb-0">{isEditing ? `Edit: ${details?.name}` : details?.name || 'Item Category'}</h5>
                <small className="text-muted font-monospace">{details?.code}</small>
              </div>
            </div>

            <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
              {!isEditing ? (
                <>
                  {can.update && (
                    <AppButton
                      variant="soft-primary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={() => setIsEditing(true)}>
                      <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                      Edit Category
                    </AppButton>
                  )}
                  {can.auditView && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={recordHistory.show}>
                      <IconifyIcon icon="solar:history-broken" className="fs-16" />
                      View History
                    </AppButton>
                  )}
                </>
              ) : (
                <>
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={handleSubmitEdit}
                    disabled={submitting}>
                    {submitting ? (
                      <Spinner animation="border" size="sm" className="me-1" />
                    ) : (
                      <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                    )}
                    Save
                  </AppButton>
                  <AppButton
                    variant="soft-danger"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={handleCancelEdit}
                    disabled={submitting}>
                    <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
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
              <h6 className="mb-0">Category Specifications</h6>
            </CardHeader>
            <CardBody className="p-3">
              {!isEditing ? (
                /* High-Density Overview/Metadata Grid */
                <Row className="gy-3 gx-3">
                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Category Code</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.code || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Category Name</span>
                    <span className="text-dark fw-semibold fs-13">{details?.name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Company</span>
                    <span className="text-dark fw-semibold fs-13">{details?.company_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Parent Category</span>
                    <span className="text-dark fw-semibold fs-13">{details?.parent_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Valuation Method</span>
                    <span className="text-dark fw-semibold fs-13">{details?.valuation_method_display || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Inventory Account</span>
                    <span className="text-dark fw-semibold fs-13">{details?.inventory_account_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">COGS Account</span>
                    <span className="text-dark fw-semibold fs-13">{details?.cogs_account_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Adjustment Account</span>
                    <span className="text-dark fw-semibold fs-13">{details?.adjustment_account_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Category Priority</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.category_priority ?? 0}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Status</span>
                    <span className={`badge bg-${details?.is_active ? 'success' : 'secondary'} fw-semibold fs-12`}>
                      {details?.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Sub-categories Count</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.children_count ?? 0}</span>
                  </Col>
                </Row>
              ) : (
                /* Editable Form Grid */
                <Form onSubmit={handleSubmitEdit}>
                  <Row className="g-3">
                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Category Code</Form.Label>
                        <Form.Control type="text" value={details?.code || ''} disabled className="bg-light font-monospace" />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Category Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control type="text" value={formData.name} onChange={(e) => handleFormChange('name', e.target.value)} required />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Company</Form.Label>
                        <Form.Control type="text" value={details?.company_name || ''} disabled className="bg-light" />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        label="Parent Category"
                        options={parentOptions}
                        value={formData.parent}
                        onChange={(e) => handleFormChange('parent', e.target.value)}
                        placeholder="Select parent category (optional)..."
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        label="Valuation Method"
                        required
                        options={valuationOptions}
                        value={formData.valuation_method}
                        onChange={(e) => handleFormChange('valuation_method', e.target.value)}
                        placeholder="Select valuation method..."
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        label="Inventory Account"
                        options={accountOptionsList}
                        value={formData.inventory_account}
                        onChange={(e) => handleFormChange('inventory_account', e.target.value)}
                        placeholder="Select inventory account..."
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        label="COGS Account"
                        options={accountOptionsList}
                        value={formData.cogs_account}
                        onChange={(e) => handleFormChange('cogs_account', e.target.value)}
                        placeholder="Select COGS account..."
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        label="Adjustment Account"
                        options={accountOptionsList}
                        value={formData.adjustment_account}
                        onChange={(e) => handleFormChange('adjustment_account', e.target.value)}
                        placeholder="Select adjustment account..."
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Category Priority</Form.Label>
                        <Form.Control
                          type="number"
                          value={formData.category_priority}
                          onChange={(e) => handleFormChange('category_priority', e.target.value)}
                        />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6} className="d-flex align-items-center mt-4 pt-1">
                      <Form.Group>
                        <Form.Check
                          type="switch"
                          id="edit-category-active-switch"
                          label="Is Active"
                          checked={formData.is_active}
                          onChange={(e) => handleFormChange('is_active', e.target.checked)}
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
        fetchData={() => itemCategoryApi.getHistory(categoryId)}
        modelName={`Item Category: ${details?.name || ''}`}
      />
    </PageAccessGuard>
  )
}

export default ItemCategoryDetailsPage
