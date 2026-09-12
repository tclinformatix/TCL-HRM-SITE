'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Badge, Card, CardBody, CardHeader, Col, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { usePagePermissions } from '@/hooks/usePermissions'
import useTimedState from '@/hooks/useTimedState'

import { messFoodingHeaderApi } from '../utils/messFoodingHeaderApi'
import PayrollCollectionCard from '../components/PayrollCollectionCard'

const EMPTY_EDIT_FORM = {
  mess_fooding: '',
  pay_period: '',
}

function MessFoodingHeaderDetailsPage() {
  const { pk } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM)
  const [savingEdit, setSavingEdit] = useState(false)

  const [companies, setCompanies] = useState([])
  const [messFoodingSetups, setMessFoodingSetups] = useState([])
  const [payPeriods, setPayPeriods] = useState([])
  const [utilsLoading, setUtilsLoading] = useState(false)

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('mess-fooding-config', [
    'view',
    'update',
  ])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
    }),
    [hasPermission],
  )

  const loadUtils = useCallback(async (compId) => {
    if (!compId) return
    setUtilsLoading(true)
    try {
      const data = await messFoodingHeaderApi.getUtils({ company_id: compId })
      setMessFoodingSetups(data.mess_fooding || [])
      setPayPeriods(data.pay_periods || [])
    } catch (err) {
      showToast('Failed to load metadata.', 'danger')
    } finally {
      setUtilsLoading(false)
    }
  }, [])

  const fetchDetail = useCallback(async () => {
    setLoading(true)
    try {
      const data = await messFoodingHeaderApi.getDetail(pk)
      setRecord(data)
      const companyId = data.pay_period_information?.company

      setEditForm({
        mess_fooding: data.mess_fooding_information?.pk || '',
        pay_period: data.pay_period_information?.id || '',
      })

      if (companyId) {
        await loadUtils(companyId)
      }

      const basicUtils = await messFoodingHeaderApi.getUtils({})
      setCompanies(basicUtils.companies || [])

    } catch (err) {
      showToast(err.message || 'Failed to fetch details.', 'danger')
      router.push('/mess-fooding/mess-fooding-header')
    } finally {
      setLoading(false)
    }
  }, [pk, router, loadUtils])

  useEffect(() => {
    if (pk) fetchDetail()
  }, [pk, fetchDetail])

  const handleCancelEdit = () => {
    setEditMode(false)
    setEditForm({
      mess_fooding: record.mess_fooding_information?.pk || '',
      pay_period: record.pay_period_information?.id || '',
    })
  }

  const handleSaveEdit = async () => {
    if (!editForm.mess_fooding) return showToast('Mess Fooding Setup is required.', 'danger')
    if (!editForm.pay_period) return showToast('Pay Period is required.', 'danger')

    setSavingEdit(true)
    try {
      await messFoodingHeaderApi.update(pk, editForm)
      showToast('Mess Fooding Header updated successfully.', 'success')
      setEditMode(false)
      await fetchDetail()
    } catch (err) {
      showToast(err.message || 'Failed to update record.', 'danger')
    } finally {
      setSavingEdit(false)
    }
  }

  if (permissionsLoading || loading) {
    return <LoadingComponent subName="Mess Fooding" title="Header Details" />
  }

  const messInfo = record?.mess_fooding_information || {}
  const payPeriodInfo = record?.pay_period_information || {}

  return (
    <PageAccessGuard featureName="mess-fooding-config" requiredAction="view">
      <div className="animate__animated animate__fadeIn">
        <PageTitle title="Header Details" />

        {/* Header Section */}
        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <AppButton
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => {
                    const params = new URLSearchParams(searchParams.toString())
                    router.push(`/mess-fooding/mess-fooding-header?${params.toString()}`)
                  }}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </AppButton>
                <h5 className="mb-0">
                  #{record?.pk} - {payPeriodInfo.period_name}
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
                  <h6 className="mb-0 text-uppercase fw-bold text-muted" style={{ fontSize: '12px' }}>Update Header Configuration</h6>
                  <small className="text-muted">Company context is preserved.</small>
                </CardHeader>
                <CardBody className="p-4">
                  <Row className="g-3">
                    <Col md={4}>
                      <UniversalSearchableDropdown
                        label="Company"
                        options={companies.map(c => ({ value: c.id, label: c.name }))}
                        value={payPeriodInfo.company}
                        disabled={true}
                        placeholder="Select Company"
                        showIcon={false}
                      />
                    </Col>
                    <Col md={4}>
                      <UniversalSearchableDropdown
                        label="Mess Fooding Setup"
                        required
                        options={messFoodingSetups.map(m => ({ value: m.pk, label: m.location_name }))}
                        value={editForm.mess_fooding}
                        onChange={(e) => setEditForm(prev => ({ ...prev, mess_fooding: e.target.value }))}
                        placeholder={utilsLoading ? 'Loading setups...' : 'Select Setup'}
                        disabled={utilsLoading}
                        showIcon={false}
                      />
                    </Col>
                    <Col md={4}>
                      <UniversalSearchableDropdown
                        label="Pay Period"
                        required
                        options={payPeriods.map(p => ({ value: p.id, label: p.period_name }))}
                        value={editForm.pay_period}
                        onChange={(e) => setEditForm(prev => ({ ...prev, pay_period: e.target.value }))}
                        placeholder={utilsLoading ? 'Loading periods...' : 'Select Period'}
                        disabled={utilsLoading}
                        showIcon={false}
                      />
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

            {/* What payroll withheld against this header, and the voucher it landed on.
                This header is one location, which is one ERP cost centre — so this is the
                cost-centre (and therefore project) view of the money payroll collected. */}
            <Col lg={12}>
              <PayrollCollectionCard
                collections={record?.payroll_collections || []}
                companyId={payPeriodInfo.company}
              />
            </Col>
          </Row>
        )}
      </div>
    </PageAccessGuard>
  )
}

export default MessFoodingHeaderDetailsPage
