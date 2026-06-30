/* eslint-disable react-hooks/exhaustive-deps */
'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import useModulePermissions from '@/hooks/useModulePermissions'
import { toggleEmployeeId } from '@/utils/employeeToggle'
import { assetSubCategorySignatoryApi } from '../utils/assetSubCategorySignatoryApi'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const getSignatories = (detail) => {
  if (Array.isArray(detail?.signatories)) return detail.signatories
  if (Array.isArray(detail?.signatory_details)) return detail.signatory_details
  if (Array.isArray(detail?.employees)) return detail.employees
  return []
}

const getEmployeeId = (item) => item?.employee_id || item?.id || item?.pk || '—'
const getEmployeeName = (item) => item?.employee_full_name || item?.name || item?.employee_name || 'Unnamed Employee'
const getEmployeeDesignation = (item) => item?.employee_designation_title || item?.designation || item?.designation_name || ''
const getSignatoryEmployeeIds = (detail) =>
  getSignatories(detail)
    .map((item) => String(getEmployeeId(item)))
    .filter((value) => value && value !== '—')

const AssetSubCategorySignatoryDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const recordId = params?.id
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, can: signatoryCan } = useModulePermissions('asset-subcategory-signatory', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const [detail, setDetail] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editForm, setEditForm] = useState({ level_number: '', name: '', signatory_employee_ids: [] })
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [loadingChoices, setLoadingChoices] = useState(false)
  const [excludedEmployeeIds, setExcludedEmployeeIds] = useState(new Set())

  const loadEmployeeChoices = useCallback(async (companyId, categoryId) => {
    if (!companyId || !categoryId) {
      setEmployeeOptions([])
      return []
    }

    setLoadingChoices(true)
    try {
      const utils = await assetSubCategorySignatoryApi.getUtils(companyId, categoryId)
      const employees = Array.isArray(utils?.employees) ? utils.employees : []

      setEmployeeOptions(employees)
      return employees
    } catch (err) {
      setEmployeeOptions([])
      throw err
    } finally {
      setLoadingChoices(false)
    }
  }, [])

  const gatherExcludedEmployeeIds = useCallback(async (companyId, categoryId, subCategoryId, currentRecordId) => {
    if (!companyId || !categoryId || !subCategoryId) {
      setExcludedEmployeeIds(new Set())
      return new Set()
    }

    try {
      const list = await assetSubCategorySignatoryApi.getList({
        companyId,
        categoryId,
        subCategoryId,
      })

      const allLayers = Array.isArray(list?.results) ? list.results : Array.isArray(list) ? list : []
      const excluded = new Set()

      allLayers.forEach((layer) => {
        if (layer.id !== currentRecordId) {
          const layerSignatories = getSignatories(layer)
          layerSignatories.forEach((signatory) => {
            const empId = String(getEmployeeId(signatory))
            if (empId && empId !== '—') {
              excluded.add(empId)
            }
          })
        }
      })

      setExcludedEmployeeIds(excluded)
      return excluded
    } catch (err) {
      setExcludedEmployeeIds(new Set())
      return new Set()
    }
  }, [])

  const buildEditForm = useCallback((nextDetail) => {
    return {
      level_number: nextDetail?.level_number ?? '',
      name: nextDetail?.name ?? '',
      signatory_employee_ids: getSignatoryEmployeeIds(nextDetail),
    }
  }, [])

  const loadDetail = useCallback(async () => {
    if (!recordId) return

    setPageLoading(true)
    try {
      const data = await assetSubCategorySignatoryApi.getDetail(recordId)
      setDetail(data)
      setEditForm(buildEditForm(data))

      const resolvedCompanyId = searchParams.get('company_id') || data?.company?.id || data?.company_id
      const resolvedCategoryId = searchParams.get('category_id') || data?.category?.id || data?.category_id
      const subCategoryId = data?.sub_category_id ?? data?.sub_category?.id ?? data?.sub_category ?? data?.sub_category_details?.id ?? ''

      if (resolvedCompanyId && resolvedCategoryId && (!searchParams.get('company_id') || !searchParams.get('category_id'))) {
        patchUrl({ company_id: resolvedCompanyId, category_id: resolvedCategoryId })
      }

      const companyId = resolvedCompanyId
      const categoryId = resolvedCategoryId

      if (companyId && categoryId) {
        await loadEmployeeChoices(companyId, categoryId)
        if (subCategoryId) {
          await gatherExcludedEmployeeIds(companyId, categoryId, subCategoryId, recordId)
        }
      } else {
        setEmployeeOptions([])
        setExcludedEmployeeIds(new Set())
      }
    } catch (err) {
      showToast(err.message || 'Failed to load signatory layer details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [buildEditForm, gatherExcludedEmployeeIds, loadEmployeeChoices, recordId, searchParams])
  useEffect(() => {
    loadDetail()
  }, [loadDetail])



  const signatories = useMemo(() => getSignatories(detail), [detail])

  const formattedEmployees = useMemo(() => {
    return employeeOptions
      .filter((emp) => {
        const empId = String(emp.employee_id)
        const isExcluded = excludedEmployeeIds.has(empId)
        const isCurrentlySelected = editForm.signatory_employee_ids.includes(empId)
        return !isExcluded || isCurrentlySelected
      })
      .map((emp) => ({
        id: String(emp.employee_id),
        name: emp.employee_full_name,
        subtitle: emp.employee_designation?.title || '',
      }))
  }, [employeeOptions, excludedEmployeeIds, editForm.signatory_employee_ids])

  const toggleEmployee = useCallback((employeeId) => {
    setEditForm((prev) => ({
      ...prev,
      signatory_employee_ids: toggleEmployeeId(employeeId, prev.signatory_employee_ids),
    }))
  }, [])

  const handleSelectAll = useCallback((ids, select) => {
    if (select) {
      const newSelection = Array.from(new Set([...editForm.signatory_employee_ids, ...ids]))
      setEditForm((prev) => ({ ...prev, signatory_employee_ids: newSelection }))
    } else {
      const newSelection = editForm.signatory_employee_ids.filter((id) => !ids.includes(id))
      setEditForm((prev) => ({ ...prev, signatory_employee_ids: newSelection }))
    }
  }, [editForm.signatory_employee_ids])

  const handleStartEdit = useCallback(() => {
    setEditForm(buildEditForm(detail))
    setEditMode(true)
  }, [buildEditForm, detail])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setEditForm(buildEditForm(detail))
  }, [buildEditForm, detail])

  const handleSaveEdit = useCallback(async () => {
    if (!recordId) return

    const name = String(editForm.name || '').trim()
    const levelNumber = Number(editForm.level_number)

    if (!name) {
      showToast('Layer name is required.', 'danger')
      return
    }

    if (!Number.isFinite(levelNumber) || levelNumber < 1) {
      showToast('Level number is required.', 'danger')
      return
    }

    if (!Array.isArray(editForm.signatory_employee_ids) || editForm.signatory_employee_ids.length === 0) {
      showToast('Please select at least one signatory employee.', 'danger')
      return
    }

    const payload = {
      name,
      level_number: levelNumber,
      signatory_employee_ids: editForm.signatory_employee_ids,
    }

    const subCategoryId = detail?.sub_category_id ?? detail?.sub_category?.id ?? detail?.sub_category ?? detail?.sub_category_details?.id ?? ''
    if (subCategoryId) {
      payload.sub_category = Number(subCategoryId)
    }

    setSavingEdit(true)
    try {
      const updated = await assetSubCategorySignatoryApi.update(recordId, payload)
      if (updated) {
        setDetail(updated)
        setEditForm(buildEditForm(updated))
      } else {
        await loadDetail()
      }
      setEditMode(false)
      showToast('Signatory layer updated successfully.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to update signatory layer.', 'danger')
    } finally {
      setSavingEdit(false)
    }
  }, [buildEditForm, detail, editForm, loadDetail, recordId])

  const handleBack = useCallback(() => {
    const query = searchParams.toString()
    router.push(query ? `/asset-management/asset-subcategory-signatory?${query}` : '/asset-management/asset-subcategory-signatory')
  }, [router, searchParams])

  const handleDeleteSuccess = useCallback(() => {
    const query = searchParams.toString()
    router.push(query ? `/asset-management/asset-subcategory-signatory?${query}` : '/asset-management/asset-subcategory-signatory')
  }, [router, searchParams])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Sub Category Signatory Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-subcategory-signatory" requiredAction="view">
      <>
        <PageTitle title="Asset Sub Category Signatory Details" />

        <DetailsPageHeader
          record={{
            ...detail,
            name: detail?.name,
          }}
          can={signatoryCan}
          api={assetSubCategorySignatoryApi}
          modelName="Asset Sub Category Signatory"
          isEditing={editMode}
          setIsEditing={setEditMode}
          onSubmitEdit={handleSaveEdit}
          onCancelEdit={handleCancelEdit}
          onBack={handleBack}
          showDelete={signatoryCan?.delete}
          onDeleteSuccess={handleDeleteSuccess}
          historyFetchData={() => assetSubCategorySignatoryApi.getHistory(recordId)}
          submitting={savingEdit}
          saveDisabled={!editForm.name.trim() || !editForm.level_number || editForm.signatory_employee_ids.length === 0}
        />

        <Row className="mt-3">
          <Col lg={12}>
            <DetailsCard
              title="Signatory Layer Specifications"
              isEditing={editMode}
              editContent={
                <Form onSubmit={(e) => { e.preventDefault(); handleSaveEdit(); }}>
                  <Row className="g-3">
                    <DetailsFormField
                      label="Level Number"
                      required
                      type="number"
                      min="1"
                      placeholder="Example: 1"
                      value={editForm.level_number}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, level_number: e.target.value }))}
                      disabled={savingEdit}
                      xl={3}
                      lg={3}
                      sm={12}
                    />
                    <DetailsFormField
                      label="Layer Name"
                      required
                      type="text"
                      placeholder="e.g. First Layer"
                      value={editForm.name}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                      disabled={savingEdit}
                      xl={9}
                      lg={9}
                      sm={12}
                    />
                    <DetailsFormField
                      label="Category"
                      type="text"
                      value={toText(detail?.category_name)}
                      disabled
                      xl={6}
                      lg={6}
                      sm={12}
                    />
                    <DetailsFormField
                      label="Sub Category"
                      type="text"
                      value={toText(detail?.sub_category_name)}
                      disabled
                      xl={6}
                      lg={6}
                      sm={12}
                    />
                    <Col md={12}>
                      <Form.Group>
                        {loadingChoices ? (
                          <div className="alert alert-light mb-0">
                            <Spinner animation="border" size="sm" className="me-2" />
                            Loading employees...
                          </div>
                        ) : (
                          <SearchableCheckboxList
                            label="Signatory Employees"
                            required
                            items={formattedEmployees}
                            selectedIds={editForm.signatory_employee_ids}
                            onToggle={toggleEmployee}
                            onSelectAll={handleSelectAll}
                            placeholder="Search employee by name, ID, or designation..."
                            disabled={savingEdit}
                            maxHeight="320px"
                          />
                        )}
                      </Form.Group>
                    </Col>
                  </Row>
                </Form>
              }
            >
              <DetailsField label="Layer Name" value={toText(detail?.name)} xl={3} lg={3} sm={6} xs={6} />
              <DetailsField label="Level" value={toText(detail?.level_number)} xl={3} lg={3} sm={6} xs={6} />
              <DetailsField label="Signatory Count" value={toText(detail?.signatory_count ?? signatories.length)} xl={3} lg={3} sm={6} xs={6} />
              <DetailsField label="Category" value={toText(detail?.category_name)} xl={3} lg={3} sm={6} xs={6} />
              <DetailsField label="Sub Category" value={toText(detail?.sub_category_name)} xl={12} lg={12} sm={12} xs={12} />
            </DetailsCard>
          </Col>
        </Row>

        <Row className="mt-3">
          <Col xl={12}>
            <Card>
              <CardBody className="p-3">
                <div className="d-flex align-items-center justify-content-between mb-3 ps-2">
                  <h6 className="mb-0 fw-semibold">Signatories</h6>
                  <small className="text-muted pe-2">{signatories.length} total</small>
                </div>

                {signatories.length === 0 ? (
                  <div className="alert alert-light mb-0 m-2">
                    <IconifyIcon icon="solar:inbox-broken" className="me-2" />
                    No signatories found for this layer.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <Table hover size="sm" className="mb-0 align-middle">
                      <thead className="bg-light">
                        <tr>
                          <th style={{ width: 60 }} className="text-muted ps-2 py-2">#</th>
                          <th className="text-muted py-2">Employee ID</th>
                          <th className="text-muted py-2">Name</th>
                          <th className="text-muted pe-2 py-2">Designation</th>
                        </tr>
                      </thead>
                      <tbody>
                        {signatories.map((item, index) => (
                          <tr key={`${getEmployeeId(item)}-${index}`}>
                            <td className="ps-2 py-2 text-muted">{index + 1}</td>
                            <td className="py-2 text-dark fw-medium fs-13">{toText(getEmployeeId(item))}</td>
                            <td className="py-2 text-dark fw-medium fs-13">{toText(getEmployeeName(item))}</td>
                            <td className="pe-2 py-2 fs-13 text-muted">{toText(getEmployeeDesignation(item))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                )}
              </CardBody>
            </Card>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default AssetSubCategorySignatoryDetailsPage
