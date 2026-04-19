'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Row, Spinner } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import AssetSubCategoryModal from '../modals/AssetSubCategoryModal'
import AssetSubCategoryFieldRequirementsModal from '../modals/AssetSubCategoryFieldRequirementsModal'
import { assetSubCategoryApi } from '../utils/assetSubCategoryApi'

const AssetSubCategoryDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const subCategoryId = params?.id

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-sub-category', ['view', 'update'])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
    }),
    [hasPermission],
  )

  const editModal = useModal()
  const requirementsModal = useModal()

  const [subCategory, setSubCategory] = useState(null)
  const [categories, setCategories] = useState([])
  const [fieldChoices, setFieldChoices] = useState({})
  const [requirementLevels, setRequirementLevels] = useState({})
  const [requirementsFields, setRequirementsFields] = useState([])
  const [requirementsList, setRequirementsList] = useState([])
  const [inheritedRequirements, setInheritedRequirements] = useState([])

  const [pageLoading, setPageLoading] = useState(true)
  const [requirementsLoading, setRequirementsLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [requirementsError, setRequirementsError] = useState('')
  const [alert, setAlert] = useState({ show: false, message: '', type: '' })

  const categoryMap = useMemo(() => {
    const map = {}
    categories.forEach((item) => {
      map[item.id] = item.name
    })
    return map
  }, [categories])

  const parentCategoryForRequirements = useMemo(() => {
    const categoryId = subCategory?.category
    if (!categoryId) return null
    return {
      id: categoryId,
      name: categoryMap[categoryId] || `#${categoryId}`,
    }
  }, [subCategory?.category, categoryMap])

  const showAlert = useCallback((message, type) => {
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 5000)
  }, [])

  const loadSubCategory = useCallback(async () => {
    if (!subCategoryId) return
    setPageLoading(true)
    setError('')
    try {
      const details = await assetSubCategoryApi.getById(subCategoryId)
      setSubCategory(details)
      setRequirementsList(Array.isArray(details?.asset_sub_category_field_requirements) ? details.asset_sub_category_field_requirements : [])
      setInheritedRequirements(Array.isArray(details?.inherited_field_requirements) ? details.inherited_field_requirements : [])

      const companyId = details?.company_id || details?.company?.id || details?.company || null
      if (companyId) {
        const utils = await assetSubCategoryApi.getUtils(companyId)
        const choices = utils.asset_field_choices || {}
        setCategories(utils.categories || [])
        setFieldChoices(choices)
        setRequirementLevels(utils.asset_field_requirement_level || {})
        setRequirementsFields(
          Object.entries(choices).map(([value, label]) => ({
            value,
            label,
          })),
        )
      }
    } catch (err) {
      setError(err.message || 'Failed to load asset sub-category details.')
    } finally {
      setPageLoading(false)
    }
  }, [subCategoryId])

  useEffect(() => {
    loadSubCategory()
  }, [loadSubCategory])

  const handleSaveSubCategory = useCallback(
    async (payload) => {
      setSubmitting(true)
      setModalError('')
      try {
        if (Object.keys(payload).length === 0) {
          editModal.hide()
          return
        }
        await assetSubCategoryApi.update(subCategoryId, payload)
        showAlert('Asset sub-category updated successfully.', 'success')
        editModal.hide()
        await loadSubCategory()
      } catch (err) {
        setModalError(err.message || 'Failed to update asset sub-category.')
      } finally {
        setSubmitting(false)
      }
    },
    [editModal, subCategoryId, loadSubCategory, showAlert],
  )

  const openRequirements = useCallback(async () => {
    if (!subCategoryId || !subCategory) return

    setRequirementsLoading(true)
    setRequirementsError('')
    try {
      let fields = fieldChoices
      if (Object.keys(fields).length === 0) {
        const companyId = subCategory?.company_id || subCategory?.company?.id || subCategory?.company || null
        const utils = await assetSubCategoryApi.getUtils(companyId)
        fields = utils.asset_field_choices || {}
        setCategories(utils.categories || [])
        setFieldChoices(fields)
        setRequirementLevels(utils.asset_field_requirement_level || {})
        setRequirementsFields(Object.entries(fields).map(([value, label]) => ({ value, label })))
      }

      const details = await assetSubCategoryApi.getById(subCategoryId)
      setInheritedRequirements(Array.isArray(details?.inherited_field_requirements) ? details.inherited_field_requirements : [])
      setRequirementsList(Array.isArray(details?.asset_sub_category_field_requirements) ? details.asset_sub_category_field_requirements : [])
      requirementsModal.show()
    } catch (err) {
      setRequirementsError(err.message || 'Failed to load field requirements.')
    } finally {
      setRequirementsLoading(false)
    }
  }, [subCategoryId, subCategory, fieldChoices, requirementsModal])

  const handleAddFieldRequirement = useCallback(
    async (data) => {
      const companyId = subCategory?.company_id || subCategory?.company?.id || subCategory?.company || null
      const payload = {
        field_name: data.field_name,
        requirement: data.requirement,
        company_id: companyId,
      }
      const result = await assetSubCategoryApi.setFieldRequirement(subCategoryId, payload)
      setRequirementsList((prev) => {
        const index = prev.findIndex((item) => item.id === result.id)
        if (index >= 0) {
          const next = [...prev]
          next[index] = result
          return next
        }
        return [...prev, result]
      })
      return result
    },
    [subCategory, subCategoryId],
  )

  const handleUpdateFieldRequirement = useCallback(
    async (requirementId, data) => {
      const updated = await assetSubCategoryApi.updateFieldRequirement(subCategoryId, requirementId, {
        requirement: data.requirement,
      })
      setRequirementsList((prev) => prev.map((item) => (item.id === requirementId ? { ...item, ...updated } : item)))
      return updated
    },
    [subCategoryId],
  )

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Sub Category Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-sub-category" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Sub Category Details" />

        {alert.show && (
          <Row>
            <Col xl={12}>
              <Alert variant={alert.type} dismissible onClose={() => setAlert((prev) => ({ ...prev, show: false }))}>
                {alert.message}
              </Alert>
            </Col>
          </Row>
        )}

        {error && (
          <Row>
            <Col xl={12}>
              <Alert variant="danger">{error}</Alert>
            </Col>
          </Row>
        )}

        <Row>
          <Col xl={12}>
            <Card>
              <CardHeader className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                <div>
                  <h5 className="mb-0">{subCategory?.name || '-'}</h5>
                  <small className="text-muted">Code: {subCategory?.code_prefix || '-'}</small>
                </div>
                <div className="d-flex gap-2">
                  <Button variant="light" onClick={() => router.push('/asset-management/asset-sub-category')}>
                    <IconifyIcon icon="solar:alt-arrow-left-linear" className="me-1" />
                    Back
                  </Button>
                  {can.update && (
                    <Button variant="warning" onClick={editModal.show}>
                      <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                      Edit Sub Category
                    </Button>
                  )}
                  {can.update && (
                    <Button variant="primary" onClick={openRequirements}>
                      {requirementsLoading ? (
                        <Spinner animation="border" size="sm" className="me-1" />
                      ) : (
                        <IconifyIcon icon="solar:settings-minimalistic-broken" className="me-1" />
                      )}
                      Field Requirements
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardBody>
                <Row className="g-3">
                  <Col md={4}>
                    <div className="border rounded p-3 h-100">
                      <small className="text-muted d-block mb-1">Category</small>
                      <div>{categoryMap[subCategory?.category] || `#${subCategory?.category || '-'}`}</div>
                    </div>
                  </Col>
                  <Col md={8}>
                    <div className="border rounded p-3 h-100">
                      <small className="text-muted d-block mb-1">Description</small>
                      <div>{subCategory?.description || '-'}</div>
                    </div>
                  </Col>
                  <Col md={12}>
                    <div className="border rounded p-3">
                      <small className="text-muted d-block mb-2">Custom Field Requirements</small>
                      {requirementsList.length > 0 ? (
                        <div className="d-flex flex-wrap gap-2">
                          {requirementsList.map((item) => (
                            <Badge key={item.id} bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                              {item.field_name || item.field}: {item.requirement || 'OPTIONAL'}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted">No custom requirements configured.</span>
                      )}
                    </div>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>
        </Row>

        <AssetSubCategoryModal
          show={editModal.open}
          mode="edit"
          item={subCategory}
          categories={categories}
          onHide={() => {
            editModal.hide()
            setModalError('')
          }}
          onSave={handleSaveSubCategory}
          submitting={submitting}
          error={modalError}
        />

        <AssetSubCategoryFieldRequirementsModal
          show={requirementsModal.open}
          subCategory={subCategory}
          parentCategory={parentCategoryForRequirements}
          onHide={() => {
            requirementsModal.hide()
            setRequirementsError('')
          }}
          onAddRequirement={handleAddFieldRequirement}
          onUpdateRequirement={handleUpdateFieldRequirement}
          fields={requirementsFields}
          requirementLevels={requirementLevels}
          inheritedRequirements={inheritedRequirements}
          requirements={requirementsList}
          loading={requirementsLoading}
          error={requirementsError}
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetSubCategoryDetailsPage
