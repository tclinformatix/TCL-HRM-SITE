'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Col, Row, Badge } from 'react-bootstrap'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

import { messFoodingHeaderApi } from '../utils/messFoodingHeaderApi'
import PayrollCollectionCard from '../components/PayrollCollectionCard'
import EditMessFoodingHeaderModal from '../modals/EditMessFoodingHeaderModal'

const FEATURE_NAME = 'mess-fooding-header'

export default function MessFoodingHeaderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()

  const pk = params?.pk || params?.id

  // 1. RBAC Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
  ])

  // 2. State & Modals
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [companies, setCompanies] = useState([])
  const [submittingEdit, setSubmittingEdit] = useState(false)

  const editModal = useModal()

  // 3. Load Details
  const loadDetails = useCallback(async () => {
    if (!pk) return
    setLoading(true)
    setFetchError(null)
    try {
      const data = await messFoodingHeaderApi.getDetail(pk)
      setRecord(data)
    } catch (err) {
      console.error('[MessFoodingHeaderDetails] Fetch error:', err)
      setFetchError(err.message || 'Failed to load mess fooding header details.')
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [pk])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  // Load Companies for Edit Modal
  useEffect(() => {
    let active = true
    messFoodingHeaderApi
      .getUtils({ static: 'true' })
      .then((res) => {
        if (active && res?.companies) {
          setCompanies(res.companies)
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  // 4. Update Handler
  const handleUpdate = async (id, formData) => {
    setSubmittingEdit(true)
    try {
      await messFoodingHeaderApi.update(id, formData)
      showToast('Mess fooding header updated successfully.', 'success')
      editModal.hide()
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update record.', 'danger')
    } finally {
      setSubmittingEdit(false)
    }
  }



  if (permissionsLoading || loading) {
    return (
      <LoadingComponent
        subName="Mess Fooding"
        title="Mess Fooding Header"
        message="Loading header details..."
      />
    )
  }

  if (fetchError || !record) {
    return (
      <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
        <div className="card my-3">
          <div className="card-body text-center py-5">
            <IconifyIcon
              icon="solar:danger-triangle-broken"
              className="text-warning mb-3"
              style={{ fontSize: '48px' }}
            />
            <h5>Header Record Not Found</h5>
            <p className="text-muted">
              {fetchError || 'The requested mess fooding header could not be loaded.'}
            </p>
            <AppButton
              variant="primary"
              onClick={() => router.push('/mess-fooding/mess-fooding-header')}
            >
              Back to Header List
            </AppButton>
          </div>
        </div>
      </PageAccessGuard>
    )
  }

  const messInfo = record.mess_fooding_information || {}
  const payPeriodInfo = record.pay_period_information || {}

  const titleText = `${messInfo.location_name || 'Location'} — ${payPeriodInfo.period_name || 'Period'}`
  const subTitleText = `${payPeriodInfo.company_name || messInfo.company_name || ''}`

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <PageTitle title="Header Details" />

      {/* Standard Details Page Header */}
      <DetailsPageHeader
        record={record}
        title={titleText}
        subTitle={subTitleText}
        can={can}
        api={messFoodingHeaderApi}
        modelName="Mess Fooding Header"
        setIsEditing={editModal.show}
        fallbackUrl="/mess-fooding/mess-fooding-header"
        onDeleteSuccess={() => router.push('/mess-fooding/mess-fooding-header')}
        historyFetchData={() => messFoodingHeaderApi.getHistory(pk)}
        canHistory={true}
        enableWorkflow={false}
      />

      <Row className="g-3">
        {/* 1. Identity & Scope Card */}
        <Col xl={12}>
          <DetailsCard title="Identity & Location Scope">
            <DetailsField label="Company" xl={4} lg={4} sm={6}>
              <span className="fw-semibold text-body">
                {payPeriodInfo.company_name || messInfo.company_name || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Location" xl={4} lg={4} sm={6}>
              <span className="fw-semibold text-body">
                {messInfo.location_name || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Status" xl={4} lg={4} sm={6}>
              <StatusBadge value={record.status} />
            </DetailsField>
          </DetailsCard>
        </Col>

        {/* 2. Pay Period Timeline Card */}
        <Col xl={12}>
          <DetailsCard title="Pay Period Timeline">
            <DetailsField label="Period Name" xl={3} lg={4} sm={6}>
              <span className="fw-semibold text-body">
                {payPeriodInfo.period_name || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Start Date" xl={2} lg={4} sm={6}>
              <span className="font-monospace text-body">
                {payPeriodInfo.start_date || '—'}
              </span>
            </DetailsField>

            <DetailsField label="End Date" xl={2} lg={4} sm={6}>
              <span className="font-monospace text-body">
                {payPeriodInfo.end_date || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Payment Date" xl={2} lg={4} sm={6}>
              <span className="font-monospace text-body">
                {payPeriodInfo.payment_date || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Duration" xl={1} lg={2} sm={6}>
              <span className="fw-semibold text-body">
                {payPeriodInfo.days_count != null ? `${payPeriodInfo.days_count} Days` : '—'}
              </span>
            </DetailsField>

            <DetailsField label="Period Status" xl={2} lg={2} sm={6}>
              <StatusBadge value={payPeriodInfo.status} />
            </DetailsField>
          </DetailsCard>
        </Col>

        {/* 3. Collected by Payroll Card */}
        <Col xl={12}>
          <PayrollCollectionCard
            collections={record.payroll_collections || []}
            companyId={payPeriodInfo.company}
          />
        </Col>
      </Row>

      {/* Edit Modal Overlay */}
      <EditMessFoodingHeaderModal
        show={editModal.open}
        onHide={editModal.hide}
        onSubmit={handleUpdate}
        record={record}
        companies={companies}
        preselectedCompany={payPeriodInfo.company}
        submitting={submittingEdit}
      />
    </PageAccessGuard>
  )
}
