'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { assetSubCategoryApi } from '../utils/assetSubCategoryApi'

const EMPTY_EDIT_FORM = {
  name: '',
  description: '',
}

const DEFAULT_LEVELS = {
  OPTIONAL: 'Optional',
  REQUIRED: 'Required',
  HIDDEN: 'Hidden',
}

const normalizeChoices = (utils) => {
  const source =
    utils?.asset_field_choices || utils?.field_choices || utils?.asset_sub_category_field_choices || utils?.asset_fields || utils?.fields || {}

  if (Array.isArray(source)) {
    return source
      .map((item) => {
        const value = String(item?.value ?? item?.id ?? item?.field_name ?? item ?? '').trim()
        const label = String(item?.label ?? item?.name ?? item?.field_label ?? item?.field_name ?? item ?? '').trim()
        if (!value) return null
        return { value, label: label || value }
      })
      .filter(Boolean)
  }

  return Object.entries(source).map(([value, label]) => ({ value, label }))
}

const normalizeRequirementLevels = (utils) => {
  return utils?.asset_field_requirement_level || utils?.field_requirement_level || utils?.requirement_levels || {}
}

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

  const [subCategory, setSubCategory] = useState(null)
  const [categories, setCategories] = useState([])
  const [requirementLevels, setRequirementLevels] = useState({})
  const [requirementsFields, setRequirementsFields] = useState([])
  const [requirementsList, setRequirementsList] = useState([])
  const [inheritedRequirements, setInheritedRequirements] = useState([])

  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM)
  const [savingEdit, setSavingEdit] = useState(false)
  const [savingRequirementId, setSavingRequirementId] = useState(null)
  const [addingRequirement, setAddingRequirement] = useState(false)
  const [newRequirement, setNewRequirement] = useState({ field_name: '', requirement: 'OPTIONAL' })
  const [error, setError] = useState('')
  const [alert, setAlert] = useState({ show: false, message: '', type: '' })

  const categoryMap = useMemo(() => {
    const map = {}
    categories.forEach((item) => {
      map[String(item.id)] = item.name
    })
    return map
  }, [categories])

  const subCategoryCategoryId = useMemo(() => {
    const raw =
      subCategory?.category ??
      subCategory?.category_id ??
      subCategory?.asset_category ??
      subCategory?.asset_category_id ??
      subCategory?.parent_category ??
      null

    if (raw === null || raw === undefined || raw === '') return null
    return String(raw)
  }, [subCategory])

  const parentCategoryForRequirements = useMemo(() => {
    const categoryId = subCategoryCategoryId
    if (!categoryId) return null

    const fallbackName =
      subCategory?.category_name ||
      subCategory?.category_details?.name ||
      subCategory?.category_details?.category_name ||
      subCategory?.asset_category_name ||
      null

    return {
      id: categoryId,
      name: categoryMap[categoryId] || fallbackName || `#${categoryId}`,
    }
  }, [subCategoryCategoryId, subCategory, categoryMap])

  const filteredRequirementFields = useMemo(() => {
    const usedValues = new Set()

    ;[...requirementsList, ...inheritedRequirements].forEach((item) => {
      const raw = String(item?.field_name || item?.field || item?.asset_field || '')
        .trim()
        .toLowerCase()
      if (!raw) return

      const matched = requirementsFields.find((option) => {
        const valueKey = String(option?.value || '')
          .trim()
          .toLowerCase()
        const labelKey = String(option?.label || '')
          .trim()
          .toLowerCase()
        return raw === valueKey || raw === labelKey
      })

      if (matched?.value !== undefined && matched?.value !== null) {
        usedValues.add(String(matched.value))
      }
    })

    return requirementsFields.filter((option) => {
      const optionValue = String(option?.value || '')
      const selectedValue = String(newRequirement.field_name || '')
      if (selectedValue && optionValue === selectedValue) return true
      return !usedValues.has(optionValue)
    })
  }, [requirementsFields, requirementsList, inheritedRequirements, newRequirement.field_name])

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
      setEditForm({
        name: details?.name ?? '',
        description: details?.description ?? '',
      })
      setRequirementsList(Array.isArray(details?.asset_sub_category_field_requirements) ? details.asset_sub_category_field_requirements : [])
      setInheritedRequirements(Array.isArray(details?.inherited_field_requirements) ? details.inherited_field_requirements : [])

      const companyCandidates = [
        details?.company_id,
        details?.company?.id,
        details?.company,
        details?.company_details?.id,
        details?.category_details?.company_id,
        details?.asset_category_details?.company_id,
      ].filter((value) => value !== undefined && value !== null && value !== '')

      const uniqueCompanyCandidates = [...new Set(companyCandidates)]
      const utilsCandidates = [...uniqueCompanyCandidates, null]

      let resolvedChoices = []
      let resolvedLevels = {}
      let resolvedCategories = []

      for (const companyId of utilsCandidates) {
        try {
          const utils = await assetSubCategoryApi.getUtils(companyId)
          const choices = normalizeChoices(utils)
          const levels = normalizeRequirementLevels(utils)
          const categories = Array.isArray(utils?.categories) ? utils.categories : []

          if (Object.keys(resolvedLevels).length === 0 && Object.keys(levels || {}).length > 0) {
            resolvedLevels = levels
          }

          if (resolvedCategories.length === 0 && categories.length > 0) {
            resolvedCategories = categories
          }

          if (choices.length > 0) {
            resolvedChoices = choices
            if (Object.keys(levels || {}).length > 0) resolvedLevels = levels
            if (categories.length > 0) resolvedCategories = categories
            break
          }
        } catch {
          // Continue trying with the next company candidate.
        }
      }

      setCategories(resolvedCategories)
      setRequirementLevels(resolvedLevels)
      setRequirementsFields(resolvedChoices)
    } catch (err) {
      setError(err.message || 'Failed to load asset sub-category details.')
    } finally {
      setPageLoading(false)
    }
  }, [subCategoryId])

  useEffect(() => {
    loadSubCategory()
  }, [loadSubCategory])

  useEffect(() => {
    if (Object.keys(requirementLevels).length === 0) return
    setNewRequirement((prev) => {
      if (prev.requirement) return prev
      const [firstLevel] = Object.keys(requirementLevels)
      return { ...prev, requirement: firstLevel || 'OPTIONAL' }
    })
  }, [requirementLevels])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setEditForm({
      name: subCategory?.name ?? '',
      description: subCategory?.description ?? '',
    })
  }, [subCategory])

  const handleSaveInlineEdit = useCallback(async () => {
    if (!editForm.name.trim()) {
      showAlert('Sub category name is required.', 'danger')
      return
    }

    const payload = {}
    if (editForm.name.trim() !== (subCategory?.name || '')) payload.name = editForm.name.trim()
    if (editForm.description.trim() !== (subCategory?.description || '')) payload.description = editForm.description.trim()

    if (Object.keys(payload).length === 0) {
      setEditMode(false)
      return
    }

    setSavingEdit(true)
    try {
      await assetSubCategoryApi.update(subCategoryId, payload)
      showAlert('Asset sub-category updated successfully.', 'success')
      setEditMode(false)
      await loadSubCategory()
    } catch (err) {
      setError(err.message || 'Failed to update asset sub-category.')
    } finally {
      setSavingEdit(false)
    }
  }, [editForm, subCategory, subCategoryId, loadSubCategory, showAlert])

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

  const handleAddRequirementInline = useCallback(async () => {
    if (!newRequirement.field_name) {
      showAlert('Select a field first.', 'danger')
      return
    }

    const duplicate = [...requirementsList, ...inheritedRequirements].some((item) => {
      const raw = String(item.field_name || item.field || item.asset_field || '')
        .trim()
        .toLowerCase()
      const selected = String(newRequirement.field_name || '')
        .trim()
        .toLowerCase()

      if (!raw || !selected) return false

      const selectedOption = requirementsFields.find((option) => String(option?.value) === String(newRequirement.field_name))
      const selectedLabel = String(selectedOption?.label || '')
        .trim()
        .toLowerCase()

      return raw === selected || (selectedLabel && raw === selectedLabel)
    })
    if (duplicate) {
      showAlert('This field is already configured.', 'danger')
      return
    }

    setAddingRequirement(true)
    try {
      await handleAddFieldRequirement(newRequirement)
      const [firstLevel] = Object.keys(requirementLevels)
      setNewRequirement({ field_name: '', requirement: firstLevel || 'OPTIONAL' })
      showAlert('Field requirement added.', 'success')
    } catch (err) {
      showAlert(err.message || 'Failed to add field requirement.', 'danger')
    } finally {
      setAddingRequirement(false)
    }
  }, [newRequirement, requirementsList, inheritedRequirements, requirementsFields, handleAddFieldRequirement, requirementLevels, showAlert])

  const handleUpdateFieldRequirement = useCallback(
    async (requirementId, data) => {
      setSavingRequirementId(requirementId)
      const updated = await assetSubCategoryApi.updateFieldRequirement(subCategoryId, requirementId, {
        requirement: data.requirement,
      })
      setRequirementsList((prev) => prev.map((item) => (item.id === requirementId ? { ...item, ...updated } : item)))
      setSavingRequirementId(null)
      return updated
    },
    [subCategoryId],
  )

  const requirementOptions = useMemo(() => {
    const levels = Object.keys(requirementLevels).length > 0 ? requirementLevels : DEFAULT_LEVELS
    return Object.entries(levels).map(([value, label]) => ({ value, label }))
  }, [requirementLevels])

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
                  {can.update && !editMode && (
                    <Button variant="warning" onClick={() => setEditMode(true)}>
                      <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                      Edit Sub Category
                    </Button>
                  )}
                  {can.update && editMode && (
                    <>
                      <Button variant="light" onClick={handleCancelEdit} disabled={savingEdit}>
                        Cancel
                      </Button>
                      <Button variant="primary" onClick={handleSaveInlineEdit} disabled={savingEdit}>
                        {savingEdit ? (
                          <Spinner animation="border" size="sm" className="me-1" />
                        ) : (
                          <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                        )}
                        Save
                      </Button>
                    </>
                  )}
                </div>
              </CardHeader>
              <CardBody>
                <Row className="g-3 mb-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Name</Form.Label>
                      {editMode ? (
                        <Form.Control
                          value={editForm.name}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                          disabled={savingEdit}
                        />
                      ) : (
                        <div className="border rounded p-2">{subCategory?.name || '-'}</div>
                      )}
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Category</Form.Label>
                      <div className="border rounded p-2">{parentCategoryForRequirements?.name || '-'}</div>
                    </Form.Group>
                  </Col>
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label>Description</Form.Label>
                      {editMode ? (
                        <Form.Control
                          as="textarea"
                          rows={3}
                          value={editForm.description}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, description: e.target.value }))}
                          disabled={savingEdit}
                        />
                      ) : (
                        <div className="border rounded p-2">{subCategory?.description || '-'}</div>
                      )}
                    </Form.Group>
                  </Col>
                </Row>

                <div className="border rounded p-3 mb-3">
                  <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
                    <small className="text-muted mb-0">Inherited From Category</small>
                    {parentCategoryForRequirements && (
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 text-decoration-none lh-sm"
                        title={`Open category: ${parentCategoryForRequirements.name}`}
                        onClick={() =>
                          parentCategoryForRequirements.id && router.push(`/asset-management/asset-category/${parentCategoryForRequirements.id}`)
                        }>
                        {parentCategoryForRequirements.name}
                        <IconifyIcon icon="solar:arrow-right-up-linear" className="ms-1" />
                      </Button>
                    )}
                  </div>
                  {inheritedRequirements.length === 0 ? (
                    <span className="text-muted">No inherited requirements available.</span>
                  ) : (
                    <Table responsive bordered className="align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Field</th>
                          <th style={{ width: 220 }}>Requirement</th>
                        </tr>
                      </thead>
                      <tbody>
                        {inheritedRequirements.map((item) => (
                          <tr key={`inherited-${item.id}`}>
                            <td>{item.field_name || '-'}</td>
                            <td>
                              <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                                {requirementLevels[item.requirement] || item.requirement || '-'}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </div>

                <div className="border rounded p-3">
                  <small className="text-muted d-block mb-2">Sub Category Specific Requirements</small>

                  <Table responsive bordered className="align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Field</th>
                        <th style={{ width: 260 }}>Requirement</th>
                        {can.update && <th style={{ width: 140 }}>Action</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {requirementsList.map((item) => (
                        <tr key={item.id}>
                          <td>{item.field_name || item.field || '-'}</td>
                          <td>
                            {can.update ? (
                              <Form.Select
                                value={item.requirement || 'OPTIONAL'}
                                onChange={(e) => handleUpdateFieldRequirement(item.id, { requirement: e.target.value })}
                                disabled={savingRequirementId === item.id}>
                                {requirementOptions.map((option) => (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                              </Form.Select>
                            ) : (
                              <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                                {item.requirement || 'OPTIONAL'}
                              </Badge>
                            )}
                          </td>
                          {can.update && <td className="text-muted small">Saved</td>}
                        </tr>
                      ))}

                      {can.update && (
                        <tr>
                          <td>
                            <UniversalSearchableDropdown
                              options={filteredRequirementFields}
                              value={newRequirement.field_name}
                              onChange={(e) => setNewRequirement((prev) => ({ ...prev, field_name: e.target.value }))}
                              placeholder="Select field..."
                              showIcon={false}
                              compact
                            />
                          </td>
                          <td>
                            <Form.Select
                              value={newRequirement.requirement}
                              onChange={(e) => setNewRequirement((prev) => ({ ...prev, requirement: e.target.value }))}
                              disabled={addingRequirement}>
                              {requirementOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </Form.Select>
                          </td>
                          <td>
                            <Button
                              variant="soft-primary"
                              size="sm"
                              className="w-100"
                              onClick={handleAddRequirementInline}
                              disabled={addingRequirement || !newRequirement.field_name}>
                              {addingRequirement ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:add-circle-broken" />}
                            </Button>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </Table>
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default AssetSubCategoryDetailsPage
