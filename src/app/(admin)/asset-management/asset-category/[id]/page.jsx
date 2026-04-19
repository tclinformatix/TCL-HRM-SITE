'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Row, Spinner } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AssetCategoryModal from '../modals/AssetCategoryModal'
import AssetCategoryFieldRequirementsModal from '../modals/AssetCategoryFieldRequirementsModal'
import { assetCategoryApi } from '../utils/assetCategoryApi'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'

const AssetCategoryDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const categoryId = params?.id

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-category', ['view', 'update', 'audit-view'])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission],
  )

  const editModal = useModal()
  const requirementsModal = useModal()

  const [category, setCategory] = useState(null)
  const [depreciationMethods, setDepreciationMethods] = useState({})
  const [assetFieldChoices, setAssetFieldChoices] = useState({})
  const [requirementLevels, setRequirementLevels] = useState({})
  const [requirementsFields, setRequirementsFields] = useState([])
  const [requirementsList, setRequirementsList] = useState([])

  const [pageLoading, setPageLoading] = useState(true)
  const [requirementsLoading, setRequirementsLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [alert, setAlert] = useState({ show: false, message: '', type: '' })
  const [error, setError] = useState('')
  const [requirementsError, setRequirementsError] = useState('')

  const showAlert = useCallback((message, type) => {
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 5000)
  }, [])

  const loadCategory = useCallback(async () => {
    if (!categoryId) return
    setPageLoading(true)
    setError('')
    try {
      const details = await assetCategoryApi.getById(categoryId)
      setCategory(details)

      const companyId = details?.company_id || details?.company?.id || details?.company || null
      if (companyId) {
        const utils = await assetCategoryApi.getUtils(companyId)
        const choices = utils.asset_field_choices || {}
        setDepreciationMethods(utils.asset_depreciation_method || {})
        setAssetFieldChoices(choices)
        setRequirementLevels(utils.asset_field_requirement_level || {})
        setRequirementsFields(
          Object.entries(choices).map(([value, label]) => ({
            value,
            label,
          })),
        )
      }

      setRequirementsList(Array.isArray(details?.asset_field_requirements) ? details.asset_field_requirements : [])
    } catch (err) {
      setError(err.message || 'Failed to load asset category details.')
    } finally {
      setPageLoading(false)
    }
  }, [categoryId])

  useEffect(() => {
    loadCategory()
  }, [loadCategory])

  const openRequirements = useCallback(async () => {
    if (!categoryId || !category) return

    setRequirementsLoading(true)
    setRequirementsError('')
    try {
      let fields = assetFieldChoices

      if (Object.keys(fields).length === 0) {
        const companyId = category?.company_id || category?.company?.id || category?.company || null
        const utils = await assetCategoryApi.getUtils(companyId)
        fields = utils.asset_field_choices || {}
        setAssetFieldChoices(fields)
        setRequirementLevels(utils.asset_field_requirement_level || {})
        setRequirementsFields(Object.entries(fields).map(([value, label]) => ({ value, label })))
      }

      const details = await assetCategoryApi.getById(categoryId)
      setRequirementsList(Array.isArray(details?.asset_field_requirements) ? details.asset_field_requirements : [])
      requirementsModal.show()
    } catch (err) {
      setRequirementsError(err.message || 'Failed to load field requirements.')
    } finally {
      setRequirementsLoading(false)
    }
  }, [categoryId, category, assetFieldChoices, requirementsModal])

  const handleSaveCategory = useCallback(
    async (payload) => {
      setSubmitting(true)
      try {
        await assetCategoryApi.update(categoryId, payload)
        showAlert('Asset category updated successfully.', 'success')
        editModal.hide()
        await loadCategory()
      } catch (err) {
        setError(err.message || 'Failed to update asset category.')
      } finally {
        setSubmitting(false)
      }
    },
    [categoryId, editModal, loadCategory, showAlert],
  )

  const handleAddFieldRequirement = useCallback(
    async (data) => {
      const companyId = category?.company_id || category?.company?.id || category?.company || null
      const payload = {
        company_id: companyId,
        sub_category_id: null,
        field_name: data.field_name,
        requirement: data.requirement,
      }
      const result = await assetCategoryApi.setFieldRequirement(categoryId, payload)
      setRequirementsList((prev) => [...prev, result])
      return result
    },
    [category, categoryId],
  )

  const handleUpdateFieldRequirement = useCallback(
    async (requirementId, data) => {
      await assetCategoryApi.updateFieldRequirement(categoryId, requirementId, { requirement: data.requirement })
      setRequirementsList((prev) => prev.map((item) => (item.id === requirementId ? { ...item, ...data } : item)))
    },
    [categoryId],
  )

  const handleDeleteFieldRequirement = useCallback(
    async (requirementId) => {
      await assetCategoryApi.deleteFieldRequirement(categoryId, requirementId)
      setRequirementsList((prev) => prev.filter((item) => item.id !== requirementId))
    },
    [categoryId],
  )

  const handleGetFieldRequirementHistory = useCallback(
    async (requirementId) => {
      return assetCategoryApi.getFieldRequirementHistory(categoryId, requirementId)
    },
    [categoryId],
  )

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Category Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-category" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Category Details" />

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
                  <h5 className="mb-0">{category?.name || '-'}</h5>
                  <small className="text-muted">Code: {category?.code_prefix || '-'}</small>
                </div>
                <div className="d-flex gap-2">
                  <Button variant="light" onClick={() => router.push('/asset-management/asset-category')}>
                    <IconifyIcon icon="solar:alt-arrow-left-linear" className="me-1" />
                    Back
                  </Button>
                  {can.update && (
                    <Button variant="warning" onClick={editModal.show}>
                      <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                      Edit Category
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
                      <small className="text-muted d-block mb-1">Depreciation Method</small>
                      <div>{depreciationMethods[category?.depreciation_method] || category?.depreciation_method || '-'}</div>
                    </div>
                  </Col>
                  <Col md={4}>
                    <div className="border rounded p-3 h-100">
                      <small className="text-muted d-block mb-1">Default Useful Life</small>
                      <div>{category?.default_useful_life_months || '-'} months</div>
                    </div>
                  </Col>
                  <Col md={4}>
                    <div className="border rounded p-3 h-100">
                      <small className="text-muted d-block mb-1">Default Residual Value</small>
                      <div>{category?.default_residual_value ?? '-'}</div>
                    </div>
                  </Col>
                  <Col md={12}>
                    <div className="border rounded p-3">
                      <small className="text-muted d-block mb-1">Description</small>
                      <div>{category?.description || '-'}</div>
                    </div>
                  </Col>
                  <Col md={12}>
                    <div className="border rounded p-3">
                      <small className="text-muted d-block mb-2">Field Requirements</small>
                      {requirementsList.length > 0 ? (
                        <div className="d-flex flex-wrap gap-2">
                          {requirementsList.map((item) => (
                            <Badge key={item.id} bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                              {item.field_name || item.field}: {item.requirement || 'OPTIONAL'}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted">No field requirements configured.</span>
                      )}
                    </div>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>
        </Row>

        <AssetCategoryModal
          show={editModal.open}
          mode="edit"
          item={category}
          onHide={editModal.hide}
          onSave={handleSaveCategory}
          submitting={submitting}
          error={error}
          depreciationMethods={depreciationMethods}
          company={category?.company_id || category?.company?.id || category?.company}
        />

        <AssetCategoryFieldRequirementsModal
          show={requirementsModal.open}
          category={category}
          onHide={requirementsModal.hide}
          onAddRequirement={handleAddFieldRequirement}
          onUpdateRequirement={handleUpdateFieldRequirement}
          onDeleteRequirement={handleDeleteFieldRequirement}
          onGetRequirementHistory={handleGetFieldRequirementHistory}
          fields={requirementsFields}
          requirements={requirementsList}
          requirementLevels={requirementLevels}
          loading={requirementsLoading}
          error={requirementsError}
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetCategoryDetailsPage
