'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Card, CardBody, CardHeader, Col, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetReturnRequestApi } from '../utils/assetReturnRequestApi'
import { showToast } from '@/utils/toast'
import SignatoryCard from '@/components/signatory/SignatoryCard'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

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
  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-return-request', [
    'view',
    'audit-view'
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

  useEffect(() => {
    const title = request?.pk ? `Return Request #${request.pk} - NEXORA` : 'Return Request Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [request?.pk])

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
  const assetInfo = assignment.asset_information || {}
  const operator = assignment.operator_information || {}
  const requester = assignment.requester_information || {}

  return (
    <PageAccessGuard featureName="asset-return-request" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title={`Return Request #${request?.pk}`} />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <div className="d-flex align-items-center gap-3">
                <AppButton
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => router.push(`/asset-management/all-asset-return-requests${companyId ? `?company=${companyId}` : ''}`)}
                >
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back to List
                </AppButton>
                <h5 className="mb-0">Return Request Details</h5>
                <Badge bg={getStatusColor(request?.status)} className="bg-opacity-25 text-dark fw-bold px-2 py-1">
                  {request?.status || 'Unknown'}
                </Badge>
              </div>

              <div className="d-flex gap-2">
                {hasPermission('audit-view') && (
                  <AppButton variant="secondary" size="sm" onClick={recordHistory.show}>
                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                    History
                  </AppButton>
                )}
              </div>
            </div>
          </Col>
        </Row>

        <Row className="g-3">
          <Col xl={8}>
            <Card className="h-100">
              <CardHeader className="py-2">
                <h6 className="mb-0">Request Information</h6>
              </CardHeader>
              <CardBody>
                <Row className="g-3">
                  <Col md={6}>
                    <label className="text-muted small mb-1">Asset Name</label>
                    <p className="fw-medium mb-0 text-dark">{toText(assignment?.asset_information?.asset_name)}</p>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted small mb-1">Asset Code</label>
                    <p className="fw-medium mb-0 font-monospace">{toText(assignment?.asset_information?.asset_code)}</p>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted small mb-1">Assigned From</label>
                    <p className="fw-medium mb-0">{formatDate(assignment?.assigned_from)}</p>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted small mb-1">Assigned To</label>
                    <p className="fw-medium mb-0">{formatDate(assignment?.assigned_to)}</p>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted small mb-1">Requester</label>
                    <p className="fw-medium mb-0">{toText(assignment?.requester_information?.employee_full_name)}</p>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted small mb-1">Operator</label>
                    <p className="fw-medium mb-0">{toText(assignment?.operator_information?.employee_full_name)}</p>
                  </Col>
                  <Col md={12}>
                    <hr className="my-2" />
                  </Col>
                  <Col md={12}>
                    <label className="text-muted small mb-1">Condition at Return</label>
                    <p className="fw-medium mb-0">{toText(request?.condition)}</p>
                  </Col>
                  <Col md={12}>
                    <label className="text-muted small mb-1">Reason for Return</label>
                    <p className="fw-medium mb-0">{toText(request?.reason)}</p>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>

          <Col xl={4}>
            <div className="d-grid gap-3">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Request Status</h6>
                </CardHeader>
                <CardBody className="p-0">
                  <Table borderless className="mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted ps-3 py-2">Status</td>
                        <td className="text-end pe-3 py-2">
                          <Badge bg={getStatusColor(request?.status)} className="bg-opacity-25 text-dark fw-bold px-2 py-1">
                            {request?.status || 'Unknown'}
                          </Badge>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-muted ps-3 py-2">Created At</td>
                        <td className="text-end pe-3 py-2">{formatDateTime(request?.created_at)}</td>
                      </tr>
                      <tr>
                        <td className="text-muted ps-3 py-2">Last Updated</td>
                        <td className="text-end pe-3 py-2">{formatDateTime(request?.updated_at)}</td>
                      </tr>
                    </tbody>
                  </Table>
                </CardBody>
                <CardHeader className="py-2 border-top border-bottom-0">
                  <AppButton variant="link" size="sm" className="p-0 text-decoration-none" onClick={recordHistory.show}>
                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                    View History
                  </AppButton>
                </CardHeader>
              </Card>
            </div>
          </Col>
        </Row>

        <div className="mt-4">
          <SignatoryCard
            signatory_details={request?.signatory_details}
            signatory_history={request?.signatory_history}
            objectId={request?.pk}
            modelName="assetreturnrequest"
            status={request?.status}
            onActionSuccess={loadRequest}
          />
        </div>

        <RecordHistoryModal
          show={recordHistory.open}
          onHide={recordHistory.hide}
          fetchData={() => assetReturnRequestApi.getRequestHistory(request?.pk)}
          modelName={`Asset Return Request #${request?.pk}`}
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetReturnRequestDetailsPage
