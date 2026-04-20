'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { assetApi } from '../utils/assetApi'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const formatDateTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString()
}

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'RETIRED', label: 'Retired' },
  { value: 'DISPOSED', label: 'Disposed' },
]

const AssetDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const assetId = params?.id

  const [asset, setAsset] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusValue, setStatusValue] = useState('')
  const [statusUpdating, setStatusUpdating] = useState(false)
  const [statusError, setStatusError] = useState('')
  const [statusSuccess, setStatusSuccess] = useState('')

  const loadAsset = useCallback(async () => {
    if (!assetId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await assetApi.getById(assetId)
      setAsset(details)
      setStatusValue(String(details?.status || ''))
    } catch (err) {
      setError(err.message || 'Failed to load asset details.')
    } finally {
      setPageLoading(false)
    }
  }, [assetId])

  const handleStatusUpdate = useCallback(async () => {
    if (!assetId || !statusValue) return

    setStatusUpdating(true)
    setStatusError('')
    setStatusSuccess('')
    try {
      const result = await assetApi.changeStatus(assetId, statusValue)
      setStatusSuccess(result?.message || 'Status updated successfully.')
      await loadAsset()
    } catch (err) {
      setStatusError(err.message || 'Failed to update asset status.')
    } finally {
      setStatusUpdating(false)
    }
  }, [assetId, loadAsset, statusValue])

  useEffect(() => {
    loadAsset()
  }, [loadAsset])

  useEffect(() => {
    const title = asset?.name ? `Asset Details - ${asset.name} - NEXORA` : 'Asset Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [asset?.name])

  const identityRows = useMemo(
    () => [
      ['Asset Code', asset?.asset_code],
      ['Name', asset?.name],
      ['Company', asset?.company_name],
      ['Category', asset?.category_name],
      ['Sub Category', asset?.sub_category_name],
      ['Status', asset?.status_display],
    ],
    [asset],
  )

  const specificationRows = useMemo(
    () => [
      ['Brand', asset?.brand],
      ['Model', asset?.model],
      ['Serial No', asset?.serial_no],
      ['Engine No', asset?.engine_no],
      ['Chassis No', asset?.chassis_no],
      ['Registration No', asset?.registration_no],
      ['Registration Expiry', asset?.registration_expiry],
      ['IP Address', asset?.ip_address],
      ['MAC Address', asset?.mac_address],
      ['Hostname', asset?.hostname],
      ['OS Version', asset?.os_version],
    ],
    [asset],
  )

  const lifecycleRows = useMemo(
    () => [
      ['Purchase Date', asset?.purchase_date],
      ['Purchase Cost', asset?.purchase_cost],
      ['Warranty End Date', asset?.warranty_end_date],
      ['Insurance Policy No', asset?.insurance_policy_no],
      ['Insurance Expiry', asset?.insurance_expiry],
      ['Insured Value', asset?.insured_value],
      ['Useful Life (months)', asset?.useful_life_months],
      ['Residual Value', asset?.residual_value],
      ['Depreciation Method', asset?.depreciation_method_display || asset?.depreciation_method],
      ['Depreciation Rate Annual', asset?.depreciation_rate_annual],
    ],
    [asset],
  )

  const assignmentRows = useMemo(
    () => [
      ['Current Location', asset?.current_location_name || asset?.current_location],
      ['Project', asset?.project_name || asset?.project],
      ['Custodian', asset?.custodian_name || asset?.custodian],
      ['Created At', formatDateTime(asset?.created_at)],
      ['Updated At', formatDateTime(asset?.updated_at)],
    ],
    [asset],
  )

  const statusOptions = useMemo(() => {
    const baseOptions = [...STATUS_OPTIONS]
    const currentStatus = String(asset?.status || '').trim()
    const exists = baseOptions.some((option) => option.value === currentStatus)

    if (currentStatus && !exists) {
      baseOptions.unshift({ value: currentStatus, label: currentStatus.replace(/_/g, ' ') })
    }

    return baseOptions
  }, [asset?.status])

  if (pageLoading) {
    return <LoadingComponent subName="Asset Management" title="Asset Details" message="Loading..." />
  }

  return (
    <>
      <PageTitle subName="Asset Management" title="Asset Details" />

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

      {statusSuccess && (
        <Row>
          <Col xl={12}>
            <Alert variant="success" dismissible onClose={() => setStatusSuccess('')}>
              <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
              {statusSuccess}
            </Alert>
          </Col>
        </Row>
      )}

      {statusError && (
        <Row>
          <Col xl={12}>
            <Alert variant="danger" dismissible onClose={() => setStatusError('')}>
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {statusError}
            </Alert>
          </Col>
        </Row>
      )}

      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3 flex-wrap">
              <Button variant="outline-secondary" size="sm" onClick={() => router.push('/asset-management/asset')}>
                <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                Back
              </Button>
              <h5 className="mb-0">{asset?.name || 'Asset'}</h5>
            </div>

            <div className="d-flex align-items-center gap-2">
              <Form.Select
                size="sm"
                style={{ minWidth: 180 }}
                value={statusValue}
                onChange={(e) => setStatusValue(e.target.value)}
                disabled={statusUpdating || !asset}>
                <option value="">Select status</option>
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Form.Select>

              <Button
                size="sm"
                variant="primary"
                className="d-inline-flex align-items-center text-nowrap"
                onClick={handleStatusUpdate}
                disabled={statusUpdating || !statusValue || statusValue === String(asset?.status || '')}>
                {statusUpdating ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-1" />
                    Updating...
                  </>
                ) : (
                  <>
                    <IconifyIcon icon="solar:pen-2-broken" size="xl" className="me-1" />
                    Change Status
                  </>
                )}
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      <Row className="g-3">
        <Col xl={6} className="d-grid gap-3 align-content-start">
          <Card>
            <CardHeader className="py-2">
              <h6 className="mb-0">Identity</h6>
            </CardHeader>
            <CardBody>
              {error && !asset ? (
                <div className="text-center py-4">
                  <Button variant="primary" onClick={loadAsset}>
                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                    Retry
                  </Button>
                </div>
              ) : (
                <Table size="sm" responsive className="mb-0 align-middle">
                  <tbody>
                    {identityRows.map(([label, value]) => (
                      <tr key={label}>
                        <th style={{ width: '38%' }}>{label}</th>
                        <td>
                          {label === 'Status' ? (
                            <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                              {toText(value)}
                            </Badge>
                          ) : (
                            toText(value)
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="py-2">
              <h6 className="mb-0">Lifecycle & Finance</h6>
            </CardHeader>
            <CardBody>
              <Table size="sm" responsive className="mb-0 align-middle">
                <tbody>
                  {lifecycleRows.map(([label, value]) => (
                    <tr key={label}>
                      <th style={{ width: '38%' }}>{label}</th>
                      <td>{toText(value)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </CardBody>
          </Card>
        </Col>

        <Col xl={6} className="d-grid gap-3 align-content-start">
          <Card>
            <CardHeader className="py-2">
              <h6 className="mb-0">Specification</h6>
            </CardHeader>
            <CardBody>
              <Table size="sm" responsive className="mb-0 align-middle">
                <tbody>
                  {specificationRows.map(([label, value]) => (
                    <tr key={label}>
                      <th style={{ width: '38%' }}>{label}</th>
                      <td>{toText(value)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="py-2">
              <h6 className="mb-0">Assignment & Audit</h6>
            </CardHeader>
            <CardBody>
              <Table size="sm" responsive className="mb-0 align-middle">
                <tbody>
                  {assignmentRows.map(([label, value]) => (
                    <tr key={label}>
                      <th style={{ width: '38%' }}>{label}</th>
                      <td>{toText(value)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default AssetDetailsPage
