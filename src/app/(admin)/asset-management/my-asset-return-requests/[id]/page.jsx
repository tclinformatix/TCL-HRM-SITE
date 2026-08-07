'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Col, Form, Row } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useModulePermissions from '@/hooks/useModulePermissions'
import { assetReturnRequestApi } from '../utils/assetReturnRequestApi'
import { showToast } from '@/utils/toast'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-GB')
}

const toStatusLabel = (value) =>
  String(value || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())

const getStatusBadgeVariant = (status) => {
  const s = String(status || '').toUpperCase()
  if (s === 'APPROVED') return 'success'
  if (s === 'REJECTED') return 'danger'
  if (s === 'PENDING') return 'warning'
  return 'dark'
}

const MyAssetReturnRequestDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestId = params?.id

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions('my-asset-return-requests', [
    'view',
    'update',
    'delete',
    'audit-view',
  ])

  const [request, setRequest] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [updating, setUpdating] = useState(false)

  // Form State
  const [formData, setFormData] = useState({
    reason: '',
    condition: '',
  })

  const loadRequest = useCallback(async () => {
    if (!requestId) return

    setPageLoading(true)
    try {
      const details = await assetReturnRequestApi.getDetails(requestId)
      setRequest(details)

      // Initialize Form
      setFormData({
        reason: details?.reason || '',
        condition: details?.condition || '',
      })
    } catch (err) {
      showToast(err.message || 'Failed to load asset return request details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [requestId])

  useEffect(() => {
    loadRequest()
  }, [loadRequest])

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleUpdate = async () => {
    setUpdating(true)
    try {
      const payload = {
        reason: formData.reason.trim(),
        condition: formData.condition.trim(),
      }

      await assetReturnRequestApi.update(requestId, payload)
      showToast('Asset return request updated successfully.', 'success')
      setIsEditing(false)
      await loadRequest()
    } catch (err) {
      showToast(err.message || 'Failed to update asset return request.', 'danger')
    } finally {
      setUpdating(false)
    }
  }

  const handleCancel = () => {
    setIsEditing(false)
    if (request) {
      setFormData({
        reason: request.reason || '',
        condition: request.condition || '',
      })
    }
  }

  const handleBack = useCallback(() => {
    const companyId = searchParams.get('company') || ''
    const params = new URLSearchParams()
    if (companyId) params.set('company', String(companyId))
    router.push(`/asset-management/my-asset-return-requests?${params.toString()}`)
  }, [searchParams, router])

  const handleDeleteSuccess = useCallback(() => {
    const companyId = searchParams.get('company') || ''
    const params = new URLSearchParams()
    if (companyId) params.set('company', String(companyId))
    router.push(`/asset-management/my-asset-return-requests?${params.toString()}`)
  }, [searchParams, router])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Return Request Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="my-asset-return-requests" requiredAction="view">
      <>
        <PageTitle title="Asset Return Request Details" />

        <DetailsPageHeader
          record={{
            ...request,
            id: request?.pk || requestId,
          }}
          can={can}
          api={assetReturnRequestApi}
          modelName="Asset Return Request"
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          onSubmitEdit={handleUpdate}
          onCancelEdit={handleCancel}
          onBack={handleBack}
          onDeleteSuccess={handleDeleteSuccess}
          historyFetchData={() => assetReturnRequestApi.getHistory(requestId)}
          historyModelName={`Asset Return Request #${request?.pk || requestId}`}
          submitting={updating}
          canUpdate={can.update && request?.can_edit}
          canDelete={can.delete && request?.status?.toUpperCase() === 'PENDING'}
          subTitle={
            <Badge bg={getStatusBadgeVariant(request?.status)} className="mt-1">
              {toStatusLabel(request?.status)}
            </Badge>
          }
        />

        <Row className="g-3">
          <Col xl={12}>
            <DetailsCard
              title="Request Information"
              isEditing={isEditing}
              editContent={
                <Form onSubmit={(e) => { e.preventDefault(); handleUpdate(); }}>
                  <Row className="g-3">
                    <DetailsFormField
                      label="Condition"
                      required
                      type="text"
                      id="edit-condition"
                      value={formData.condition}
                      onChange={(e) => handleFormChange('condition', e.target.value)}
                      xl={12} lg={12} md={12} sm={12}
                    />
                    <DetailsFormField
                      label="Reason"
                      required
                      xl={12} lg={12} md={12} sm={12}
                    >
                      <Form.Control
                        as="textarea"
                        rows={4}
                        id="edit-reason"
                        value={formData.reason}
                        onChange={(e) => handleFormChange('reason', e.target.value)}
                        required
                      />
                    </DetailsFormField>
                  </Row>
                </Form>
              }
            >
              <DetailsField
                label="Asset Name"
                value={request?.assignment?.asset_information?.asset_name || request?.asset_information?.asset_name}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Asset Code"
                value={request?.assignment?.asset_information?.asset_code || request?.asset_information?.asset_code}
                fontMonospace
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Assigned From"
                value={formatDate(request?.assignment?.assigned_from)}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Assigned To"
                value={formatDate(request?.assignment?.assigned_to)}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Requester"
                value={request?.assignment?.requester_information?.employee_full_name}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Operator"
                value={request?.assignment?.operator_information?.employee_full_name}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Created At"
                value={formatDate(request?.created_at)}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Last Updated"
                value={formatDate(request?.updated_at)}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Status"
                xl={3} lg={3} md={6} sm={12}
              >
                <Badge bg={getStatusBadgeVariant(request?.status)}>
                  {toStatusLabel(request?.status)}
                </Badge>
              </DetailsField>

              <DetailsField
                label="Current Condition"
                xl={12} lg={12} md={12} sm={12}
              >
                <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                  {toText(request?.condition)}
                </p>
              </DetailsField>
              <DetailsField
                label="Reason for Return"
                xl={12} lg={12} md={12} sm={12}
              >
                <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                  {toText(request?.reason)}
                </p>
              </DetailsField>

              <Col xs={12}>
                <hr className="my-2" />
                <div className="d-flex justify-content-end">
                  <SignatoryApprovalButton
                    signatory_details={request?.signatory_details}
                    signatory_history={request?.signatory_history}
                    objectId={request?.pk}
                    modelName="assetreturnrequest"
                    status={request?.status}
                    onActionSuccess={loadRequest}
                  />
                </div>
              </Col>
            </DetailsCard>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default MyAssetReturnRequestDetailsPage
