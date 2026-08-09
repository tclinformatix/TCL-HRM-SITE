'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Badge, Card, CardBody, CardHeader, Col, Row, Spinner, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { usePagePermissions } from '@/hooks/usePermissions'

import { messFoodingDisbursementApi } from '../utils/messFoodingDisbursementApi'

const EMPTY_EDIT_FORM = {
  date: '',
  amount: '',
}

function MessFoodingDisbursementDetailsPage() {
  const { pk } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM)
  const [savingEdit, setSavingEdit] = useState(false)

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('mess-fooding-disbursement', [
    'view',
    'update',
  ])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
    }),
    [hasPermission],
  )

  const fetchDetail = useCallback(async () => {
    setLoading(true)
    try {
      const data = await messFoodingDisbursementApi.getDetail(pk)
      setRecord(data)
      setEditForm({
        date: data.date || '',
        amount: data.amount || '',
      })
    } catch (err) {
      showToast(err.message || 'Failed to fetch details.', 'danger')
      router.push('/mess-fooding/mess-fooding-disbursement')
    } finally {
      setLoading(false)
    }
  }, [pk, router])

  useEffect(() => {
    if (pk) fetchDetail()
  }, [pk, fetchDetail])

  const handleCancelEdit = () => {
    setEditMode(false)
    setEditForm({
      date: record.date || '',
      amount: record.amount || '',
    })
  }

  const payPeriod = record?.mess_fooding_header_information?.pay_period_details || {}
  const isPeriodOpen = payPeriod.status === 'OPEN'

  const handleSaveEdit = async () => {
    if (!editForm.date) return showToast('Date is required.', 'danger')
    if (editForm.amount === '' || Number(editForm.amount) < 0) return showToast('Valid amount is required.', 'danger')

    if (editForm.date < payPeriod.start_date || editForm.date > payPeriod.end_date) {
      return showToast(`Date must be between ${formatDate(payPeriod.start_date)} and ${formatDate(payPeriod.end_date)}.`, 'danger')
    }

    setSavingEdit(true)
    try {
      await messFoodingDisbursementApi.update(pk, editForm)
      showToast('Disbursement entry updated successfully.', 'success')
      setEditMode(false)
      await fetchDetail()
    } catch (err) {
      showToast(err.message || 'Failed to update record.', 'danger')
    } finally {
      setSavingEdit(false)
    }
  }

  if (permissionsLoading || loading) {
    return <LoadingComponent subName="Mess Fooding" title="Disbursement Details" />
  }

  const headerInfo = record?.mess_fooding_header_information || {}

  return (
    <PageAccessGuard featureName="mess-fooding-disbursement" requiredAction="view">
      <div className="animate__animated animate__fadeIn">
        <PageTitle title="Disbursement Details" />

        {/* Header Section */}
        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <AppButton variant="outline-secondary" size="sm" onClick={() => router.push(`/mess-fooding/mess-fooding-disbursement?${searchParams.toString()}`)}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </AppButton>
                <h5 className="mb-0">
                  Disbursement #{record?.pk} - {headerInfo.pay_period_name}
                </h5>
              </div>

              <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {!editMode ? (
                  can.update && (
                    <AppButton variant="warning" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={() => setEditMode(true)}>
                      <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                      Edit
                    </AppButton>
                  )
                ) : (
                  <>
                    <AppButton variant="light" size="sm" className="text-nowrap" onClick={handleCancelEdit} disabled={savingEdit}>
                      Cancel
                    </AppButton>
                    <AppButton variant="primary" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={handleSaveEdit} disabled={savingEdit}>
                      {savingEdit ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-1" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                          Save Changes
                        </>
                      )}
                    </AppButton>
                  </>
                )}
              </div>
            </div>
          </Col>
        </Row>

        {editMode ? (
          <Row className="mb-3">
            <Col xl={12}>
              <Card className="border-0 shadow-sm">
                <CardHeader className="py-2 d-flex align-items-center justify-content-between bg-white border-bottom">
                  <h6 className="mb-0 text-uppercase fw-bold text-muted" style={{ fontSize: '12px' }}>Update Disbursement Entry</h6>
                  <small className="text-muted">Header cannot be changed.</small>
                </CardHeader>
                <CardBody className="p-4">
                  <Row className="g-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="fs-13 fw-bold text-dark">Date</Form.Label>
                        <UniversalDatePicker
                          type="date"
                          required
                          value={editForm.date}
                          onChange={(e) => setEditForm(prev => ({ ...prev, date: e.target.value }))}
                          min={payPeriod.start_date}
                          max={payPeriod.end_date}
                        />
                        <small className="text-muted fs-11 mt-1 d-block">
                          Valid Range: {formatDate(payPeriod.start_date)} to {formatDate(payPeriod.end_date)}
                        </small>
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label className="fs-13 fw-bold text-dark">Amount</Form.Label>
                        <Form.Control
                          type="number"
                          step="0.01"
                          required
                          value={editForm.amount}
                          onChange={(e) => setEditForm(prev => ({ ...prev, amount: e.target.value }))}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Col>
          </Row>
        ) : (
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
                        <div className="fw-bold text-dark fs-16">{headerInfo.mess_fooding_company || '-'}</div>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="info-item p-3 rounded-3 bg-light border-0 h-100">
                        <div className="d-flex align-items-center gap-2 text-muted mb-2" style={{ fontSize: '13px' }}>
                          <IconifyIcon icon="solar:map-point-bold-duotone" />
                          LOCATION
                        </div>
                        <div className="fw-bold text-dark fs-16">{headerInfo.mess_fooding_location || '-'}</div>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="info-item p-3 rounded-3 bg-light border-0 h-100">
                        <div className="d-flex align-items-center gap-2 text-muted mb-2" style={{ fontSize: '13px' }}>
                          <IconifyIcon icon="solar:calendar-bold-duotone" />
                          PAY PERIOD
                        </div>
                        <div className="fw-bold text-dark fs-16">{headerInfo.pay_period_name || '-'}</div>
                      </div>
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Col>

            {/* Disbursement Details */}
            <Col md={12}>
              <Card className="border-0 shadow-sm h-100">
                <CardHeader className="bg-white border-bottom py-3">
                  <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 text-success">
                    <IconifyIcon icon="solar:wad-of-money-bold-duotone" />
                    Disbursement Information
                  </h6>
                </CardHeader>
                <CardBody className="p-4">
                  <div className="d-flex flex-column gap-3">
                    <div className="d-flex justify-content-between align-items-center border-bottom pb-2">
                      <span className="text-muted small text-uppercase fw-medium">Disbursement Date</span>
                      <span className="fw-bold">{formatDate(record?.date) || 'N/A'}</span>
                    </div>
                    <div className="d-flex justify-content-between align-items-center border-bottom pb-2">
                      <span className="text-muted small text-uppercase fw-medium">Amount</span>
                      <span className="fw-bold fs-18 text-success">
                        {record?.amount ? Number(record?.amount).toLocaleString(undefined, { minimumFractionDigits: 2 }) : '0.00'}
                      </span>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}
      </div>
    </PageAccessGuard>
  )
}

export default MessFoodingDisbursementDetailsPage
