'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { allAssetRequestApi } from '../utils/allAssetRequestApi'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import AssetAssignModal from '../modals/AssetAssignModal'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import { toText, formatDate, toStatusLabel } from '@/utils/text'
import StatusBadge from '@/components/ui/StatusBadge'

const getStatusBadgeVariant = (status) => {
  const s = String(status || '').toUpperCase()
  if (s === 'APPROVED') return 'success'
  if (s === 'REJECTED') return 'danger'
  if (s === 'PENDING') return 'warning'
  if (s === 'SUBMITTED') return 'info'
  if (s === 'DRAFT') return 'secondary'
  if (s === 'MODIFICATION_REQUESTED') return 'primary'
  return 'dark'
}

const AllAssetRequestDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestId = params?.id
  const recordHistory = useModal()
  const assignModal = useModal()
  const deleteModal = useModal()

  const { loading: permissionsLoading, can: moduleCan } = useModulePermissions('all-asset-requests', ['view', 'assign', 'remove', 'audit-view'])

  const can = useMemo(
    () => ({
      assign: moduleCan.assign,
      removeAssignment: moduleCan.remove,
    }),
    [moduleCan],
  )

  const [request, setRequest] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [assigning, setAssigning] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [assignError, setAssignError] = useTimedState('')
  const [, setError] = useTimedState('')

  // Options for Assignment
  const [assignScope, setAssignScope] = useState({ company_id: '', category_id: '', sub_category_id: '' })
  // Available assets of the requested sub-category, and locations: paginated pickers.
  const assignAssetField = useUtilsOptions(allAssetRequestApi.getUtils, 'assets', {
    params: assignScope,
enabled: !!assignScope.company_id,
    valueKey: 'asset_pk',
labelKey: (item) => `${item.asset_name} (${item.asset_code || 'N/A'})`,
  })
  const assignLocationField = useUtilsOptions(allAssetRequestApi.getUtils, 'locations', {
    params: { company_id: assignScope.company_id }, enabled: !!assignScope.company_id, labelKey: 'location_name',
  })
  const assetOptions = assignAssetField.options
  const locationOptions = assignLocationField.options

  const loadRequest = useCallback(async () => {
    if (!requestId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await allAssetRequestApi.getDetails(requestId)
      setRequest(details)

      // Load Assignment Utils if it's approved and not assigned
      // The assignment pickers below page through asset-request/utils for this request.
      setAssignScope({
        company_id: details?.company_information?.company_pk || details?.company || searchParams.get('company') || '',
        category_id: details?.sub_category?.category?.id || details?.category || details?.category_id || '',
        sub_category_id: details?.sub_category?.id || '',
      })
    } catch (err) {
      setError(err?.message || 'Failed to load asset request details.')
      showToast(err.message || 'Failed to load asset request details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [requestId, searchParams])

  useEffect(() => {
    loadRequest()
  }, [loadRequest])

  const handleAssign = async (data) => {
    setAssigning(true)
    setAssignError('')
    try {
      await allAssetRequestApi.assign(requestId, data)
      showToast('Asset assigned successfully.', 'success')
      assignModal.hide()
      await loadRequest()
    } catch (err) {
      setAssignError(err.message || 'Failed to assign asset.')
    } finally {
      setAssigning(false)
    }
  }

  const handleRemoveAssignment = async () => {
    if (!request?.can_remove_assignment) return

    setActionLoading(true)
    try {
      await allAssetRequestApi.remove(request.asset_assignment.assignment_id)
      showToast('Assignment removed successfully.', 'success')
      deleteModal.hide()
      await loadRequest()
    } catch (err) {
      showToast(err.message || 'Failed to remove assignment.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Request Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  const canAssign = can.assign && (request?.asset_assignment?.status || '').toUpperCase() === 'WAITING FOR STOCK'

  return (
    <PageAccessGuard featureName="all-asset-requests" requiredAction="view">
      <>
        <PageTitle title="Asset Request Details" />

        <DetailsPageHeader
          record={request}
          title={`By: ${request?.requester?.employee_name} (${request?.requester?.employee_id})`}
          subTitle={`Category: ${request?.sub_category?.category?.name} | Sub-Category: ${request?.sub_category?.name}`}
          can={{
            ...moduleCan,
            auditView: moduleCan.auditView,
          }}
          api={allAssetRequestApi}
          modelName="Asset Request"
          onBack={() => router.push('/asset-management/all-asset-requests')}
          isEditing={false}
          canUpdate={false}
          canDelete={false}
          showHistory={true}
          historyFetchData={() => allAssetRequestApi.getHistory(requestId)}
          historyModelName={`Asset Request #${request?.request_code || request?.id || requestId}`}
          extraActions={
            canAssign && request?.status === 'APPROVED' && (
              <AppButton
                variant="primary"
                size="sm"
                className="d-inline-flex align-items-center text-nowrap"
                onClick={assignModal.show}
                icon="solar:user-plus-broken"
              >
                Assign Asset
              </AppButton>
            )
          }
        />

        <Row className="g-3">
          <Col xl={12}>
            <DetailsCard title="Request Information">
              <DetailsField label="Company" value={request?.company_information?.company_name} />
              <DetailsField label="Requester">
                <div className="d-flex align-items-center">
                  <span className="fw-semibold text-primary fs-13">{toText(request?.requester?.employee_name)}</span>
                  <small className="text-muted ms-2">({toText(request?.requester?.employee_id)})</small>
                </div>
              </DetailsField>
              <DetailsField label="Request Type" value={request?.request_type_display || toStatusLabel(request?.request_type)} />
              {request?.request_type === 'PROJECT' && (
                <DetailsField label="Project" value={request?.project?.project_name || request?.project_name} />
              )}
              <DetailsField label="Category" value={request?.sub_category?.category?.name || request?.category_name} />
              <DetailsField label="Sub Category" value={request?.sub_category?.name || request?.sub_category_name} />
              <DetailsField label="Quantity" value={request?.quantity} />
              <DetailsField label="Required Date" value={formatDate(request?.required_date)} />
              <DetailsField label="Duration Type" value={request?.duration_type_display || toStatusLabel(request?.duration_type)} />
              {request?.duration_type === 'TEMPORARY' && (
                <DetailsField label="Duration (Months)" value={request?.duration_months} />
              )}

              {/* Workflow Status Fields */}
              <DetailsField label="Status">
                <StatusBadge value={request?.status} status_display={request?.status_display} />
              </DetailsField>
              <DetailsField label="Assignment Status">
                <StatusBadge value={request?.asset_assignment?.status || 'Pending'} />
              </DetailsField>
              <DetailsField label="Requested At" value={formatDate(request?.created_at)} />
              {request?.submitted_at && (
                <DetailsField label="Submitted At" value={formatDate(request?.submitted_at)} />
              )}

              {/* Assigned Asset Fields */}
              {request?.asset_assignment && request?.asset_assignment?.status === 'Assigned' && (
                <>
                  <DetailsField label="Assigned Asset">
                    <div className="d-flex align-items-center justify-content-between">
                      <span
                        className="fw-semibold text-primary cursor-pointer hover-underline fs-13"
                        onClick={() => router.push(`/asset-management/asset/${request.asset_assignment.asset_id}`)}>
                        {toText(request.asset_assignment.asset_name)}
                      </span>
                      {request?.can_remove_assignment && can.removeAssignment && (
                        <AppButton
                          variant="link"
                          size="sm"
                          className="p-0 text-danger text-decoration-none d-inline-flex align-items-center ms-2"
                          onClick={deleteModal.show}
                          disabled={actionLoading}
                          icon="solar:trash-bin-trash-broken"
                          loading={actionLoading}
                        >
                          Remove
                        </AppButton>
                      )}
                    </div>
                  </DetailsField>
                  <DetailsField label="Assigned Asset Category" value={toText(request.asset_assignment.asset_category)} />
                  <DetailsField label="Assigned Asset Sub Category" value={toText(request.asset_assignment.asset_sub_category)} />
                </>
              )}

              <DetailsField label="Description" xl={12} lg={12} md={12} sm={12}>
                <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                  {toText(request?.description)}
                </p>
              </DetailsField>
              <DetailsField label="Justification" xl={12} lg={12} md={12} sm={12}>
                <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                  {toText(request?.justification)}
                </p>
              </DetailsField>

              <Col xs={12}>
                <hr className="my-2" />
                <div className="d-flex justify-content-end">
                  <SignatoryApprovalButton
                    signatory_details={request?.signatory_details}
                    signatory_history={request?.signatory_history}
                    objectId={request?.id}
                    modelName="assetrequest"
                    status={request?.status}
                    onActionSuccess={loadRequest}
                  />
                </div>
              </Col>
            </DetailsCard>
          </Col>
        </Row>

        <AssetAssignModal
          show={assignModal.open}
          onHide={assignModal.hide}
          onAssign={handleAssign}
          company={request?.company_information?.company_pk}
          assetOptions={assetOptions}
          assetDropdown={assignAssetField.dropdownProps}
          locationOptions={locationOptions}
          locationDropdown={assignLocationField.dropdownProps}
          submitting={assigning}
          error={assignError}
          requiredDate={request?.required_date}
        />

        <RecordHistoryModal
          show={recordHistory.open}
          onHide={recordHistory.hide}
          fetchData={() => allAssetRequestApi.getHistory(requestId)}
          modelName={`Asset Request #${request?.request_code || request?.id || requestId}`}
        />

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={deleteModal.hide}
          onConfirm={handleRemoveAssignment}
          submitting={actionLoading}
          title="Remove Assignment"
          message="Are you sure you want to remove this asset assignment?"
          itemName={request?.asset_assignment?.asset_name}
        />
      </>
    </PageAccessGuard>
  )
}

export default AllAssetRequestDetailsPage
