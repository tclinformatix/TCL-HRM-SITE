'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Badge, Button, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'

import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import IconifyIcon from '@/components/IconifyIcon'
import { showToast } from '@/utils/toast'
import { usePagePermissions } from '@/hooks/usePermissions'

import { messFoodingHeaderApi } from '../utils/messFoodingHeaderApi'

function MessFoodingHeaderDetailsPage() {
  const { pk } = useParams()
  const router = useRouter()
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('mess-fooding-settings', ['view'])

  const fetchDetail = useCallback(async () => {
    setLoading(true)
    try {
      const data = await messFoodingHeaderApi.getDetail(pk)
      setRecord(data)
    } catch (err) {
      showToast(err.message || 'Failed to fetch details.', 'danger')
      router.push('/mess-fooding/mess-fooding-header')
    } finally {
      setLoading(false)
    }
  }, [pk, router])

  useEffect(() => {
    if (pk) fetchDetail()
  }, [pk, fetchDetail])

  if (permissionsLoading || loading) {
    return <LoadingComponent subName="Mess Fooding" title="Header Details" />
  }

  const messInfo = record?.mess_fooding_information || {}
  const payPeriodInfo = record?.pay_period_information || {}

  return (
    <PageAccessGuard featureName="mess-fooding-settings" requiredAction="view">
      <div className="animate__animated animate__fadeIn">
        <PageTitle subName="Mess Fooding" title="Header Details" />

        {/* Header Section */}
        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <Button variant="outline-secondary" size="sm" onClick={() => router.push('/mess-fooding/mess-fooding-header')}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </Button>
                <h5 className="mb-0">
                  #{record?.pk} - {payPeriodInfo.period_name}
                </h5>
              </div>
            </div>
          </Col>
        </Row>

        <Row className="g-4">
          {/* Identity Card */}
          <Col lg={12}>
            <Card className="border-0 shadow-sm overflow-hidden h-100">
              <CardHeader className="bg-white border-bottom py-3">
                <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 text-primary">
                  <IconifyIcon icon="solar:info-circle-bold-duotone" />
                  Identity & Scope
                </h6>
              </CardHeader>
              <CardBody className="p-4">
                <Row className="g-4">
                  <Col md={4}>
                    <div className="info-item p-3 rounded-3 bg-light border-0 h-100">
                      <div className="d-flex align-items-center gap-2 text-muted mb-2" style={{ fontSize: '13px' }}>
                        <IconifyIcon icon="solar:buildings-bold-duotone" />
                        COMPANY
                      </div>
                      <div className="fw-bold text-dark fs-16">{payPeriodInfo.company_name || '-'}</div>
                    </div>
                  </Col>
                  <Col md={4}>
                    <div className="info-item p-3 rounded-3 bg-light border-0 h-100">
                      <div className="d-flex align-items-center gap-2 text-muted mb-2" style={{ fontSize: '13px' }}>
                        <IconifyIcon icon="solar:map-point-bold-duotone" />
                        LOCATION
                      </div>
                      <div className="fw-bold text-dark fs-16">{messInfo.location_name || '-'}</div>
                    </div>
                  </Col>
                  <Col md={4}>
                    <div className="info-item p-3 rounded-3 bg-light border-0 h-100">
                      <div className="d-flex align-items-center gap-2 text-muted mb-2" style={{ fontSize: '13px' }}>
                        <IconifyIcon icon="solar:calendar-bold-duotone" />
                        PAY PERIOD
                      </div>
                      <div className="fw-bold text-dark fs-16">{payPeriodInfo.period_name || '-'}</div>
                    </div>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>

          {/* Pay Period Details */}
          <Col md={6}>
            <Card className="border-0 shadow-sm h-100">
              <CardHeader className="bg-white border-bottom py-3">
                <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 text-info">
                  <IconifyIcon icon="solar:calendar-date-bold-duotone" />
                  Pay Period Timeline
                </h6>
              </CardHeader>
              <CardBody className="p-4">
                <div className="d-flex flex-column gap-3">
                  <div className="d-flex justify-content-between align-items-center border-bottom pb-2">
                    <span className="text-muted small text-uppercase fw-medium">Start Date</span>
                    <span className="fw-bold">{payPeriodInfo.start_date || 'N/A'}</span>
                  </div>
                  <div className="d-flex justify-content-between align-items-center border-bottom pb-2">
                    <span className="text-muted small text-uppercase fw-medium">End Date</span>
                    <span className="fw-bold">{payPeriodInfo.end_date || 'N/A'}</span>
                  </div>
                  <div className="d-flex justify-content-between align-items-center border-bottom pb-2">
                    <span className="text-muted small text-uppercase fw-medium">Payment Date</span>
                    <span className="fw-bold">{payPeriodInfo.payment_date || 'N/A'}</span>
                  </div>
                  <div className="d-flex justify-content-between align-items-center border-bottom pb-2">
                    <span className="text-muted small text-uppercase fw-medium">Status</span>
                    <Badge bg={payPeriodInfo.status === 'OPEN' ? 'success' : 'secondary'}>{payPeriodInfo.status}</Badge>
                  </div>
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="text-muted small text-uppercase fw-medium">Days Count</span>
                    <span className="fw-bold">{payPeriodInfo.days_count} Days</span>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Setup Details */}
          <Col md={6}>
            <Card className="border-0 shadow-sm h-100">
              <CardHeader className="bg-white border-bottom py-3">
                <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 text-warning">
                  <IconifyIcon icon="solar:settings-bold-duotone" />
                  Setup Metadata
                </h6>
              </CardHeader>
              <CardBody className="p-4">
                <div className="d-flex flex-column gap-3">
                  <div className="d-flex justify-content-between align-items-center border-bottom pb-2">
                    <span className="text-muted small text-uppercase fw-medium">Setup ID</span>
                    <span className="fw-bold">#{messInfo.pk}</span>
                  </div>
                  <div className="d-flex justify-content-between align-items-center border-bottom pb-2">
                    <span className="text-muted small text-uppercase fw-medium">Linked Company</span>
                    <span className="fw-bold">{messInfo.company_name}</span>
                  </div>
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="text-muted small text-uppercase fw-medium">Linked Location</span>
                    <span className="fw-bold">{messInfo.location_name}</span>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </div>
    </PageAccessGuard>
  )
}

export default MessFoodingHeaderDetailsPage
