'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, Col, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetSubCategorySignatoryApi } from '../utils/assetSubCategorySignatoryApi'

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

const AssetSubCategorySignatoryDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const recordHistory = useModal()
  const recordId = params?.id

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-subcategory-signatory', ['view', 'audit-view'])

  const can = useMemo(
    () => ({
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission],
  )

  const [detail, setDetail] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDetail = useCallback(async () => {
    if (!recordId) return

    setPageLoading(true)
    setError('')
    try {
      const data = await assetSubCategorySignatoryApi.getDetail(recordId)
      setDetail(data)
    } catch (err) {
      setError(err.message || 'Failed to load signatory layer details.')
    } finally {
      setPageLoading(false)
    }
  }, [recordId])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  useEffect(() => {
    const title = detail?.name ? `Asset Sub Category Signatory - ${detail.name} - NEXORA` : 'Asset Sub Category Signatory - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [detail?.name])

  const signatories = useMemo(() => getSignatories(detail), [detail])

  const handleBack = useCallback(() => {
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
        <PageTitle subName="Asset Management" title="Asset Sub Category Signatory Details" />

        {error && (
          <Row>
            <Col xl={12}>
              <Alert variant="danger" className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" />
                {error}
              </Alert>
            </Col>
          </Row>
        )}

        {!error && (
          <>
            <Row className="mb-3">
              <Col xl={12}>
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                  <div className="d-flex align-items-center gap-2">
                    <Button variant="outline-secondary" size="sm" onClick={handleBack}>
                      <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                      Back
                    </Button>
                    <h5 className="mb-0">{toText(detail?.name)}</h5>
                  </div>

                  <div className="d-flex align-items-center gap-2">
                    {can.auditView && (
                      <Button variant="soft-secondary" size="sm" onClick={recordHistory.show}>
                        <IconifyIcon icon="solar:history-broken" className="me-1" />
                        History
                      </Button>
                    )}
                    <Button variant="outline-primary" size="sm" onClick={loadDetail}>
                      <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                      Refresh
                    </Button>
                  </div>
                </div>
              </Col>
            </Row>

            <Row>
              <Col xl={12}>
                <Card>
                  <CardBody>
                    <Row className="g-3">
                      <Col md={3}>
                        <small className="text-muted d-block">Level</small>
                        <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 mt-1">
                          {toText(detail?.level_number)}
                        </Badge>
                      </Col>
                      <Col md={3}>
                        <small className="text-muted d-block">Signatory Count</small>
                        <Badge bg="info" className="bg-opacity-10 text-info fw-normal fs-14 mt-1">
                          {toText(detail?.signatory_count ?? signatories.length)}
                        </Badge>
                      </Col>
                      <Col md={3}>
                        <small className="text-muted d-block">Category</small>
                        <div className="fw-medium mt-1">{toText(detail?.category_name)}</div>
                      </Col>
                      <Col md={3}>
                        <small className="text-muted d-block">Sub Category</small>
                        <div className="fw-medium mt-1">{toText(detail?.sub_category_name)}</div>
                      </Col>
                      <Col md={12}>
                        <small className="text-muted d-block">Company</small>
                        <div className="fw-medium mt-1">{toText(detail?.company_name)}</div>
                      </Col>
                    </Row>
                  </CardBody>
                </Card>
              </Col>
            </Row>

            <Row className="mt-1">
              <Col xl={12}>
                <Card>
                  <CardBody>
                    <div className="d-flex align-items-center justify-content-between mb-3">
                      <h6 className="mb-0">Signatories</h6>
                      <small className="text-muted">{signatories.length} total</small>
                    </div>

                    {signatories.length === 0 ? (
                      <Alert variant="light" className="mb-0">
                        <IconifyIcon icon="solar:inbox-broken" className="me-2" />
                        No signatories found for this layer.
                      </Alert>
                    ) : (
                      <div className="table-responsive">
                        <Table hover className="mb-0 align-middle">
                          <thead className="bg-light-subtle">
                            <tr>
                              <th style={{ width: 40 }}>#</th>
                              <th>Employee ID</th>
                              <th>Name</th>
                              <th>Designation</th>
                            </tr>
                          </thead>
                          <tbody>
                            {signatories.map((item, index) => (
                              <tr key={`${getEmployeeId(item)}-${index}`}>
                                <td>{index + 1}</td>
                                <td>{toText(getEmployeeId(item))}</td>
                                <td>{toText(getEmployeeName(item))}</td>
                                <td>{toText(getEmployeeDesignation(item))}</td>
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
        )}

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetSubCategorySignatoryApi.getHistory(recordId)}
          onHide={recordHistory.hide}
          modelName="Asset Sub Category Signatory"
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetSubCategorySignatoryDetailsPage
