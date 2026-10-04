'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Col, Row, Table, Badge } from 'react-bootstrap'
import Link from 'next/link'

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
import formatDate from '@/utils/formatDate'

import { messFoodingDisbursementApi } from '../utils/messFoodingDisbursementApi'
import EditMessFoodingDisbursementModal from '../modals/EditMessFoodingDisbursementModal'

const FEATURE_NAME = 'mess-fooding-disbursement'

export default function MessFoodingDisbursementDetailsPage() {
  const params = useParams()
  const router = useRouter()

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
  const [submittingEdit, setSubmittingEdit] = useState(false)

  const editModal = useModal()

  // 3. Load Details
  const loadDetails = useCallback(async () => {
    if (!pk) return
    setLoading(true)
    setFetchError(null)
    try {
      const data = await messFoodingDisbursementApi.getDetail(pk)
      setRecord(data)
    } catch (err) {
      console.error('[MessFoodingDisbursementDetails] Fetch error:', err)
      setFetchError(err.message || 'Failed to load mess fooding disbursement details.')
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [pk])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  // 4. Update Handler
  const handleUpdate = async (formData) => {
    setSubmittingEdit(true)
    try {
      await messFoodingDisbursementApi.update(pk, formData)
      showToast('Disbursement record updated successfully.', 'success')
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
        title="Mess Fooding Disbursement"
        message="Loading disbursement details..."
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
            <h5>Disbursement Record Not Found</h5>
            <p className="text-muted">
              {fetchError || 'The requested disbursement record could not be loaded.'}
            </p>
            <AppButton
              variant="primary"
              onClick={() => router.push('/mess-fooding/mess-fooding-disbursement')}
            >
              Back to Disbursement List
            </AppButton>
          </div>
        </div>
      </PageAccessGuard>
    )
  }

  const headerInfo = record.mess_fooding_header_information || {}
  const titleText = `Disbursement Entry #${record.pk || pk}`
  const subTitleText = [headerInfo.mess_fooding_company, headerInfo.mess_fooding_location].filter(Boolean).join(' • ')
  const collections = headerInfo.payroll_collections || []

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <PageTitle title="Disbursement Details" />

      {/* Standard Details Page Header */}
      <DetailsPageHeader
        record={record}
        title={titleText}
        subTitle={subTitleText}
        can={can}
        canHistory={true}
        api={messFoodingDisbursementApi}
        modelName="Mess Fooding Disbursement"
        setIsEditing={editModal.show}
        fallbackUrl="/mess-fooding/mess-fooding-disbursement"
        onDeleteSuccess={() => router.push('/mess-fooding/mess-fooding-disbursement')}
        historyFetchData={() => messFoodingDisbursementApi.getHistory(pk)}
        enableWorkflow={false}
      />

      <Row className="g-3">
        {/* 1. Disbursement Transaction Card */}
        <Col xl={12}>
          <DetailsCard title="Disbursement Information">
            <DetailsField label="Disbursement Date" xl={4} lg={4} sm={6}>
              <span className="font-monospace text-body fw-semibold">
                {formatDate(record.date) || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Amount" xl={4} lg={4} sm={6}>
              <span className="fw-bold text-success font-monospace fs-15">
                {record.amount
                  ? Number(record.amount).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  : '0.00'}
              </span>
            </DetailsField>

            <DetailsField label="Pay Period" xl={4} lg={4} sm={6}>
              <span className="fw-semibold text-body">
                {headerInfo.pay_period_name || '—'}
              </span>
            </DetailsField>
          </DetailsCard>
        </Col>

        {/* 2. Header & Location Scope Card */}
        <Col xl={12}>
          <DetailsCard title="Associated Header & Location Scope">
            <DetailsField label="Company" xl={4} lg={4} sm={6}>
              <span className="fw-semibold text-body">
                {headerInfo.mess_fooding_company || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Location" xl={4} lg={4} sm={6}>
              <span className="fw-semibold text-body">
                {headerInfo.mess_fooding_location || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Header Status" xl={2} lg={2} sm={6}>
              <StatusBadge value={headerInfo.status} />
            </DetailsField>

            <DetailsField label="Associated Header" xl={2} lg={2} sm={6}>
              {headerInfo.pk ? (
                <Link
                  href={`/mess-fooding/mess-fooding-header/${headerInfo.pk}`}
                  className="fw-semibold text-primary d-inline-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:link-broken" className="fs-14" />
                  Header #{headerInfo.pk}
                </Link>
              ) : (
                '—'
              )}
            </DetailsField>
          </DetailsCard>
        </Col>

        {/* 3. Payroll Collections (if any) */}
        {collections.length > 0 && (
          <Col xl={12}>
            <div className="card shadow-sm border-0">
              <div className="card-header border-bottom bg-transparent py-3">
                <h6 className="card-title mb-0 fw-semibold">
                  Collected by Payroll ({collections.length})
                </h6>
              </div>
              <div className="card-body p-0">
                <Table responsive hover className="mb-0 align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Voucher No</th>
                      <th>Status</th>
                      <th className="text-end">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {collections.map((c, idx) => (
                      <tr key={idx}>
                        <td className="fw-medium font-monospace">
                          {c.voucher_no || `Voucher #${idx + 1}`}
                        </td>
                        <td>
                          <Badge
                            bg={c.voucher_status === 'POSTED' ? 'success' : 'warning'}
                            className="rounded-pill"
                          >
                            {c.voucher_status || 'PENDING'}
                          </Badge>
                        </td>
                        <td className="text-end fw-semibold font-monospace">
                          {Number(c.amount || 0).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </div>
          </Col>
        )}
      </Row>

      {/* Edit Modal Overlay */}
      <EditMessFoodingDisbursementModal
        show={editModal.open}
        onHide={editModal.hide}
        onSubmit={handleUpdate}
        record={record}
        submitting={submittingEdit}
      />
    </PageAccessGuard>
  )
}
