'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Row, Spinner, Table } from 'react-bootstrap'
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
                <Button 
                  variant="outline-secondary" 
                  size="sm" 
                  onClick={() => router.push(`/asset-management/all-asset-return-requests${companyId ? `?company=${companyId}` : ''}`)}
                >
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back to List
                </Button>
                <h5 className="mb-0">Return Request Details</h5>
                <Badge bg={getStatusColor(request?.status)} className="bg-opacity-25 text-dark fw-bold px-2 py-1">
                  {request?.status || 'Unknown'}
                </Badge>
              </div>

              <div className="d-flex gap-2">
                {hasPermission('audit-view') && (
                  <Button variant="secondary" size="sm" onClick={recordHistory.show}>
                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                    Audit Trail
                  </Button>
                )}
              </div>
            </div>
          </Col>
        </Row>

        <Row className="g-3">
          {/* ── Left Column: Request & Asset Info ── */}
          <Col xl={8}>
            <Card className="mb-3 border-0 shadow-sm">
              <CardHeader className="py-2 bg-light border-bottom">
                <div className="d-flex align-items-center justify-content-between">
                  <h6 className="mb-0">Request Information</h6>
                  <small className="text-muted">Created: {formatDateTime(request?.created_at)}</small>
                </div>
              </CardHeader>
              <CardBody>
                <Row className="g-3">
                  <Col md={6}>
                    <label className="text-muted fs-12 mb-1">Reason for Return</label>
                    <div className="p-2 rounded bg-light bg-opacity-50 border" style={{ minHeight: '60px' }}>
                      <span className="fw-medium text-dark">{toText(request?.reason)}</span>
                    </div>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted fs-12 mb-1">Asset Condition (at return)</label>
                    <div className="p-2 rounded bg-light bg-opacity-50 border" style={{ minHeight: '60px' }}>
                      <span className="fw-medium text-dark">{toText(request?.condition)}</span>
                    </div>
                  </Col>
                  {assignment.notes && (
                    <Col md={12}>
                      <label className="text-muted fs-12 mb-1">Original Assignment Notes</label>
                      <div className="p-2 rounded bg-light bg-opacity-25 border">
                        <span className="fs-13 text-muted italic">{toText(assignment.notes)}</span>
                      </div>
                    </Col>
                  )}
                </Row>
              </CardBody>
            </Card>

            <Card className="mb-3 border-0 shadow-sm">
              <CardHeader className="py-2 bg-light border-bottom">
                <h6 className="mb-0">Linked Assignment Information</h6>
              </CardHeader>
              <CardBody className="p-0">
                <Table responsive className="mb-0 align-middle table-sm border-0">
                  <tbody>
                    <tr>
                      <th className="bg-light ps-3 py-2" style={{ width: '30%' }}>Asset Name</th>
                      <td className="ps-3 py-2 fw-bold text-dark">{toText(assetInfo.asset_name)}</td>
                    </tr>
                    <tr>
                      <th className="bg-light ps-3 py-2">Asset Code</th>
                      <td className="ps-3 py-2 font-monospace text-primary fw-bold">{toText(assetInfo.asset_code)}</td>
                    </tr>
                    <tr>
                      <th className="bg-light ps-3 py-2">Assignment Status</th>
                      <td className="ps-3 py-2">
                        <Badge bg="info" className="bg-opacity-10 text-info border border-info fw-semibold">
                          {toText(assignment.asset_assignment_status)}
                        </Badge>
                      </td>
                    </tr>
                    <tr>
                      <th className="bg-light ps-3 py-2">Period</th>
                      <td className="ps-3 py-2">
                        <div className="d-flex align-items-center gap-2">
                          <span className="fw-medium">{formatDate(assignment.assigned_from)}</span>
                          <IconifyIcon icon="solar:arrow-right-broken" className="text-muted" />
                          <span className="fw-medium">{formatDate(assignment.assigned_to)}</span>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </Table>
              </CardBody>
            </Card>

            {/* ── Signatory Details (Using project's standard SignatoryCard) ── */}
            <div className="mt-3">
              <SignatoryCard
                signatory_details={request?.signatory_details}
                signatory_history={request?.signatory_history}
                objectId={request?.pk}
                modelName="AssetReturnRequest"
                status={request?.status}
                onActionSuccess={loadRequest}
              />
            </div>
          </Col>

          {/* ── Right Column: Stakeholders ── */}
          <Col xl={4}>
            <Card className="mb-3 border-0 shadow-sm">
              <CardHeader className="py-2 bg-light border-bottom">
                <h6 className="mb-0">Stakeholders</h6>
              </CardHeader>
              <CardBody>
                <div className="mb-4">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <label className="text-muted fs-11 text-uppercase fw-bold mb-0">Operator / User</label>
                    <Badge bg="light" className="text-muted border fw-normal py-0 px-1 fs-10">Current User</Badge>
                  </div>
                  <div className="d-flex align-items-center gap-3 border p-3 rounded bg-light bg-opacity-25">
                    <div className="avatar-md bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center text-primary fw-bold fs-18 shadow-sm border border-primary border-opacity-10">
                      {operator.employee_full_name?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <div className="fw-bold text-dark fs-15">{toText(operator.employee_full_name)}</div>
                      <div className="text-muted fs-13 mb-1">{toText(operator.employee_id)}</div>
                      <div className="fs-12 text-muted">{toText(assignment.location_information?.location_name || 'No location set')}</div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <label className="text-muted fs-11 text-uppercase fw-bold mb-0">Requester</label>
                    <Badge bg="primary" className="bg-opacity-10 text-primary border border-primary border-opacity-25 fw-normal py-0 px-1 fs-10">
                      {toText(requester.asset_request_type)}
                    </Badge>
                  </div>
                  <div className="d-flex align-items-center gap-3 border p-3 rounded bg-light bg-opacity-25">
                    <div className="avatar-md bg-secondary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center text-secondary fw-bold fs-18 shadow-sm border border-secondary border-opacity-10">
                      {requester.employee_full_name?.charAt(0) || 'R'}
                    </div>
                    <div>
                      <div className="fw-bold text-dark fs-15">{toText(requester.employee_full_name)}</div>
                      <div className="text-muted fs-13 mb-1">{toText(requester.employee_id)}</div>
                      {assignment.project_information?.name && (
                        <div className="fs-12 text-info fw-medium">Project: {assignment.project_information.name}</div>
                      )}
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card className="border-0 shadow-sm bg-primary bg-opacity-10">
              <CardBody className="p-3">
                <div className="d-flex align-items-center gap-2 mb-2 text-primary">
                  <IconifyIcon icon="solar:info-circle-broken" width={20} />
                  <h6 className="mb-0">System Summary</h6>
                </div>
                <div className="fs-12 text-dark">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted">Last Updated:</span>
                    <span>{formatDateTime(request?.updated_at)}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span className="text-muted">Workflow ID:</span>
                    <span className="font-monospace fw-bold">{request?.pk}</span>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>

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
