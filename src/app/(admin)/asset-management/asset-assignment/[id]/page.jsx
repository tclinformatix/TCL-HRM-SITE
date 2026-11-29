'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useState } from 'react'
import { Badge, Col, Form, Row } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModulePermissions from '@/hooks/useModulePermissions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import { assetAssignmentApi } from '../utils/assetAssignmentApi'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const toDateInputValue = (value) => {
  if (!value) return ''
  const raw = String(value)
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
  return raw.slice(0, 10)
}

const toNumberOrUndefined = (value) => {
  if (value === '' || value === null || value === undefined) return undefined
  const parsed = Number(value)
  return Number.isNaN(parsed) ? value : parsed
}

const getStatusBadgeVariant = (status) => {
  const normalized = String(status || '').toUpperCase()
  if (normalized.includes('ACTIVE') || normalized.includes('ASSIGNED')) return 'success'
  if (normalized.includes('PENDING')) return 'warning'
  if (normalized.includes('CANCEL') || normalized.includes('RETURN') || normalized.includes('REJECT')) return 'danger'
  return 'secondary'
}

const resolveAssignmentId = (item) => item?.pk || ''

const buildEditForm = (detail) => ({
  asset: detail?.asset || detail?.asset_information?.asset_pk || '',
  assigned_from: toDateInputValue(detail?.assigned_from),
  assigned_to: toDateInputValue(detail?.assigned_to),
  location: detail?.location || detail?.location_information?.id || '',
  project: detail?.project || detail?.project_information?.project_code || '',
  operator: detail?.operator || detail?.operator_information?.employee_id || '',
  notes: detail?.notes || '',
  condition: detail?.condition || '',
})

const AssetAssignmentDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const assignmentId = params?.id

  const { loading: permissionsLoading, can } = useModulePermissions('asset-assignment', [
    'view',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const [pageLoading, setPageLoading] = useState(true)
  const [detail, setDetail] = useState(null)

  const [optionsCompany, setOptionsCompany] = useState('')

  const [isEditing, setIsEditing] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editForm, setEditForm] = useState(buildEditForm(null))
  // Paginated, server-searchable pickers (asset-assignment/utils keys)
  const pickerParams = { company_id: optionsCompany }
  const assetField = useUtilsOptions(assetAssignmentApi.getUtils, 'assets', {
    params: pickerParams,
enabled: !!optionsCompany,
    valueKey: 'asset_pk',
labelKey: (item) => `${item.asset_name} (${item.asset_code})`,
  })
  const locationField = useUtilsOptions(assetAssignmentApi.getUtils, 'locations', {
    params: pickerParams, enabled: !!optionsCompany, labelKey: 'location_name',
  })
  const projectField = useUtilsOptions(assetAssignmentApi.getUtils, 'projects', {
    params: pickerParams,
enabled: !!optionsCompany,
    valueKey: 'project_code',
labelKey: 'project_name',
searchParam: 'project_search',
  })
  const operatorField = useUtilsOptions(assetAssignmentApi.getUtils, 'employees', {
    params: pickerParams,
enabled: !!optionsCompany,
    valueKey: 'employee_id',
labelKey: 'employee_full_name',
searchParam: 'employee_search',
  })
  const assetOptions = assetField.options
  const locationOptions = locationField.options
  const projectOptions = projectField.options
  const operatorOptions = operatorField.options

  const loadUtils = useCallback(async (nextCompanyId) => {
    // The pickers below page through asset-assignment/utils for this company.
    setOptionsCompany(nextCompanyId || '')
  }, [])

  const loadDetail = useCallback(async () => {
    if (!assignmentId) return

    setPageLoading(true)

    try {
      const data = await assetAssignmentApi.getDetail(assignmentId)

      setDetail(data)
      setEditForm(buildEditForm(data))

      const resolvedCompanyId = String(searchParams.get('company') || data?.company || '')

      if (resolvedCompanyId) {
        await loadUtils(resolvedCompanyId)
      }
    } catch (err) {
      showToast(err.message || 'Failed to load assignment details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [assignmentId, loadUtils, searchParams])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const handleBack = useCallback(() => {
    const query = searchParams.toString()
    router.push(query ? `/asset-management/asset-assignment?${query}` : '/asset-management/asset-assignment')
  }, [router, searchParams])

  const handleCancelEdit = useCallback(() => {
    setIsEditing(false)
    setEditForm(buildEditForm(detail))
  }, [detail])

  const handleSaveEdit = useCallback(async () => {
    if (!assignmentId) return

    if (!String(editForm.asset || '').trim()) {
      showToast('Asset is required.', 'danger')
      return
    }

    const payload = {
      asset: toNumberOrUndefined(editForm.asset),
      assigned_from: editForm.assigned_from || undefined,
      assigned_to: editForm.assigned_to || undefined,
      location: toNumberOrUndefined(editForm.location),
      project: toNumberOrUndefined(editForm.project),
      operator: String(editForm.operator || '').trim(),
      notes: String(editForm.notes || '').trim(),
      condition: String(editForm.condition || '').trim() || undefined,
    }

    setSavingEdit(true)
    try {
      const updated = await assetAssignmentApi.update(assignmentId, payload)
      if (updated && typeof updated === 'object') {
        setDetail(updated)
        setEditForm(buildEditForm(updated))
      } else {
        await loadDetail()
      }
      setIsEditing(false)
      showToast('Asset assignment updated successfully.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to update asset assignment.', 'danger')
    } finally {
      setSavingEdit(false)
    }
  }, [assignmentId, editForm, loadDetail])

  const handleDeleteSuccess = useCallback(() => {
    const query = searchParams.toString()
    router.push(query ? `/asset-management/asset-assignment?${query}` : '/asset-management/asset-assignment')
  }, [router, searchParams])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Assignment Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-assignment" requiredAction="view">
      <>
        <PageTitle title="Asset Assignment Details" />

        <DetailsPageHeader
          record={detail}
          can={can}
          api={assetAssignmentApi}
          modelName="Asset Assignment"
          title={`Assignment #${resolveAssignmentId(detail)}`}
          subTitle={detail?.asset ? `${detail?.asset?.name} (${detail?.asset?.code})` : ''}
          onBack={handleBack}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          submitting={savingEdit}
          onSubmitEdit={handleSaveEdit}
          onCancelEdit={handleCancelEdit}
          onDelete={async () => await assetAssignmentApi.remove(assignmentId)}
          onDeleteSuccess={handleDeleteSuccess}
          historyFetchData={() => assetAssignmentApi.getHistory(assignmentId)}
          historyModelName={`Asset Assignment: #${resolveAssignmentId(detail)}`}
          canUpdate={can.update && detail?.can_edit}
          canDelete={can.delete && detail?.can_remove_assignment}
        />

        {isEditing ? (
          <Row>
            <Col xl={12}>
              <DetailsCard
                title="Edit Assignment"
                isEditing={true}
                editContent={
                  <Form onSubmit={(e) => { e.preventDefault(); handleSaveEdit(); }}>
                    <Row className="g-3">
                      <DetailsFormField label="Asset" required xl={3} lg={4} md={6} sm={12}>
                        <UniversalSearchableDropdown
                          {...assetField.dropdownProps}
                          options={assetOptions}
                          initialLabel={(detail?.asset_information?.asset_name || detail?.asset_name) || null}
                          value={editForm.asset}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, asset: e.target.value }))}
                          placeholder="Select asset..."
                          showIcon={false}
                          disabled={true}
                        />
                      </DetailsFormField>

                      <DetailsFormField label="Operator" required xl={3} lg={4} md={6} sm={12}>
                        <UniversalSearchableDropdown
                          {...operatorField.dropdownProps}
                          options={operatorOptions}
                          initialLabel={(detail?.operator_information?.employee_full_name) || null}
                          value={editForm.operator}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, operator: e.target.value }))}
                          placeholder="Select operator..."
                          showIcon={false}
                          disabled={true}
                        />
                      </DetailsFormField>

                      <DetailsFormField
                        label="Assigned From"
                        type="date"
                        value={editForm.assigned_from}
                        onChange={(e) => setEditForm((prev) => ({ ...prev, assigned_from: e.target.value }))}
                        disabled={savingEdit}
                        xl={3} lg={4} md={6} sm={12}
                      />

                      <DetailsFormField
                        label="Assigned To"
                        type="date"
                        value={editForm.assigned_to}
                        onChange={(e) => setEditForm((prev) => ({ ...prev, assigned_to: e.target.value }))}
                        disabled={savingEdit}
                        xl={3} lg={4} md={6} sm={12}
                      />

                      <DetailsFormField label="Location" xl={3} lg={4} md={6} sm={12}>
                        <UniversalSearchableDropdown
                          {...locationField.dropdownProps}
                          options={locationOptions}
                          initialLabel={(detail?.location_information?.location_name) || null}
                          value={editForm.location}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, location: e.target.value }))}
                          placeholder="Select location..."
                          showIcon={false}
                          isClearable
                        />
                      </DetailsFormField>

                      <DetailsFormField label="Project" xl={3} lg={4} md={6} sm={12}>
                        <UniversalSearchableDropdown
                          {...projectField.dropdownProps}
                          options={projectOptions}
                          initialLabel={(detail?.project_information?.project_name) || null}
                          value={editForm.project}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, project: e.target.value }))}
                          placeholder="Select project..."
                          showIcon={false}
                          isClearable
                        />
                      </DetailsFormField>

                      <DetailsFormField
                        label="Condition"
                        type="text"
                        value={editForm.condition}
                        onChange={(e) => setEditForm((prev) => ({ ...prev, condition: e.target.value }))}
                        disabled={savingEdit}
                        xl={3} lg={4} md={6} sm={12}
                      />

                      <DetailsFormField label="Notes" xl={12} lg={12} md={12} sm={12}>
                        <Form.Control
                          as="textarea"
                          rows={3}
                          value={editForm.notes}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, notes: e.target.value }))}
                          disabled={savingEdit}
                        />
                      </DetailsFormField>
                    </Row>
                  </Form>
                }
              />
            </Col>
          </Row>
        ) : (
          <Row className="mb-3">
            <Col xl={12}>
              <DetailsCard title="Assignment Details" isEditing={false}>
                <Row className="g-3">
                  {/* Asset Details */}
                  <DetailsField label="Asset Name" value={detail?.asset_information?.asset_name || detail?.asset_name} xl={3} lg={4} md={6} sm={12} />
                  <DetailsField label="Asset Code" value={detail?.asset_information?.asset_code || detail?.asset_code} xl={3} lg={4} md={6} sm={12} />
                  <DetailsField label="Condition" value={detail?.condition} xl={3} lg={4} md={6} sm={12} />

                  {/* Assignment Details */}
                  <DetailsField label="Assigned From" value={detail?.assigned_from} xl={3} lg={4} md={6} sm={12} />
                  <DetailsField label="Assigned To" value={detail?.assigned_to} xl={3} lg={4} md={6} sm={12} />
                  <DetailsField label="Status" xl={3} lg={4} md={6} sm={12}>
                    <Badge bg={getStatusBadgeVariant(detail?.asset_assignment_status)} className="bg-opacity-10 text-capitalize" style={{ color: 'inherit' }}>
                      {toText(detail?.asset_assignment_status)}
                    </Badge>
                  </DetailsField>
                  <DetailsField label="Location" value={detail?.location_information?.location_name || detail?.location} xl={3} lg={4} md={6} sm={12} />
                  <DetailsField label="Project" value={detail?.project_information?.project_name || detail?.project} xl={3} lg={4} md={6} sm={12} />

                  {/* Operator Details */}
                  <DetailsField label="Operator Name" value={detail?.operator_information?.employee_full_name || detail?.operator_information?.employee_id} xl={3} lg={4} md={6} sm={12} />
                  <DetailsField label="Operator ID" value={detail?.operator_information?.employee_id} xl={3} lg={4} md={6} sm={12} />

                  {/* Requester Details */}
                  {detail?.requester_information && Object.keys(detail.requester_information).length > 0 && (
                    <>
                      <DetailsField label="Requester Name" value={detail?.requester_information?.employee_full_name || detail?.requester_information?.employee_id} xl={3} lg={4} md={6} sm={12} />
                      <DetailsField label="Requester ID" value={detail?.requester_information?.employee_id} xl={3} lg={4} md={6} sm={12} />
                    </>
                  )}

                  {/* Notes (Full width) */}
                  <DetailsField label="Notes" value={detail?.notes} xl={12} lg={12} sm={12} />
                </Row>
              </DetailsCard>
            </Col>
          </Row>
        )}
      </>
    </PageAccessGuard>
  )
}

export default AssetAssignmentDetailsPage

