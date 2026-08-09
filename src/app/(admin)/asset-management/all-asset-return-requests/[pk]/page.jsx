'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Col, Row } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useModulePermissions from '@/hooks/useModulePermissions'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import { assetReturnRequestApi } from '../utils/assetReturnRequestApi'
import { showToast } from '@/utils/toast'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const formatDateTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getStatusColor = (status) => {
  switch (status?.toUpperCase()) {
    case 'PENDING': return 'warning'
    case 'APPROVED': return 'success'
    case 'REJECTED': return 'danger'
    default: return 'primary'
  }
}

const AssetReturnRequestDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const pk = params?.pk
  const companyId = searchParams.get('company')

  const { loading: permissionsLoading, can } = useModulePermissions('asset-return-request', [
    'view',
    'audit-view',
  ])

  const [request, setRequest] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadRequest = useCallback(async () => {
    if (!pk) return
    setLoading(true)
    try {
      const data = await assetReturnRequestApi.getById(pk)
      setRequest(data)
    } catch (err) {
      showToast(err.message || 'Failed to load request details.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [pk])

  useEffect(() => {
    loadRequest()
  }, [loadRequest])

  const handleBack = useCallback(() => {
    router.push(`/asset-management/all-asset-return-requests${companyId ? `?company=${companyId}` : ''}`)
  }, [companyId, router])

  if (permissionsLoading || loading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Return Request Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      />
    )
  }

  const assignment = request?.assignment || {}

  return (
    <PageAccessGuard featureName="asset-return-request" requiredAction="view">
      <>
        <PageTitle title={`Return Request #${request?.pk}`} />

        <DetailsPageHeader
          record={request}
          can={can}
          api={assetReturnRequestApi}
          modelName="Asset Return Request"
          title={`Return Request #${request?.pk}`}
          onBack={handleBack}
          showDelete={false}
          showHistory={can.auditView}
          historyFetchData={() => assetReturnRequestApi.getRequestHistory(request?.pk)}
        />

        <Row className="g-3">
          <Col xl={12}>
            <DetailsCard title="Request Information">
              <DetailsField label="Asset Name" value={assignment?.asset_information?.asset_name} xl={3} lg={4} sm={6} xs={12} />
              <DetailsField label="Asset Code" value={assignment?.asset_information?.asset_code} fontMonospace xl={3} lg={4} sm={6} xs={12} />
              <DetailsField label="Requester" value={assignment?.requester_information?.employee_full_name} xl={3} lg={4} sm={6} xs={12} />
              <DetailsField label="Operator" value={assignment?.operator_information?.employee_full_name} xl={3} lg={4} sm={6} xs={12} />
              
              <DetailsField label="Assigned From" value={formatDate(assignment?.assigned_from)} xl={3} lg={4} sm={6} xs={12} />
              <DetailsField label="Assigned To" value={formatDate(assignment?.assigned_to)} xl={3} lg={4} sm={6} xs={12} />
              <DetailsField label="Status" xl={3} lg={4} sm={6} xs={12}>
                <Badge bg={getStatusColor(request?.status)} className="bg-opacity-25 text-dark fw-bold px-2 py-1">
                  {request?.status || 'Unknown'}
                </Badge>
              </DetailsField>
              <DetailsField label="Created At" value={formatDateTime(request?.created_at)} xl={3} lg={4} sm={6} xs={12} />
              <DetailsField label="Last Updated" value={formatDateTime(request?.updated_at)} xl={3} lg={4} sm={6} xs={12} />

              <Col xs={12}>
                <hr className="my-1" />
              </Col>
              <DetailsField label="Condition at Return" value={request?.condition} xl={12} lg={12} sm={12} xs={12} />
              <DetailsField label="Reason for Return" value={request?.reason} xl={12} lg={12} sm={12} xs={12} />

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

export default AssetReturnRequestDetailsPage
