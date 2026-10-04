'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Col, Row, Table } from 'react-bootstrap'
import Link from 'next/link'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'

import { messFoodingDebitedApi } from '../utils/messFoodingCollectionApi'
import EditMessFoodingDebitedModal from '../modals/EditMessFoodingDebitedModal'

const FEATURE_NAME = 'mess-fooding-collection'

export default function MessFoodingDebitedDetailsPage() {
  const params = useParams()
  const router = useRouter()

  const pk = params?.pk || params?.id

  // 1. RBAC Permissions
  const { loading: permissionsLoading, can: moduleCan } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'submit',
    'finalize',
  ])

  // 2. State & Modals
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [submittingEdit, setSubmittingEdit] = useState(false)
  const [submittingAction, setSubmittingAction] = useState(false)
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false)
  const [finalizeConfirmOpen, setFinalizeConfirmOpen] = useState(false)

  const editModal = useModal()

  // 3. Load Details
  const loadDetails = useCallback(async () => {
    if (!pk) return
    setLoading(true)
    setFetchError(null)
    try {
      const data = await messFoodingDebitedApi.getDetail(pk)
      setRecord(data)
    } catch (err) {
      console.error('[MessFoodingDebitedDetails] Fetch error:', err)
      setFetchError(err.message || 'Failed to load debited record details.')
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
      await messFoodingDebitedApi.update(pk, formData)
      showToast('Debited record updated successfully.', 'success')
      editModal.hide()
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update record.', 'danger')
    } finally {
      setSubmittingEdit(false)
    }
  }

  // 5. Header Actions (Submit & Finalize)
  const headerPk = record?.mess_fooding_header_information?.pk

  const handleSubmitHeader = async () => {
    if (!headerPk) return
    setSubmittingAction(true)
    try {
      await messFoodingDebitedApi.submitMessFoodingHeader(headerPk)
      showToast('Mess fooding header submitted successfully.', 'success')
      setSubmitConfirmOpen(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to submit header.', 'danger')
    } finally {
      setSubmittingAction(false)
    }
  }

  const handleFinalizeHeader = async () => {
    if (!headerPk) return
    setSubmittingAction(true)
    try {
      await messFoodingDebitedApi.finalizeMessFoodingHeader(headerPk)
      showToast('Mess fooding header finalized successfully.', 'success')
      setFinalizeConfirmOpen(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to finalize header.', 'danger')
    } finally {
      setSubmittingAction(false)
    }
  }

  if (permissionsLoading || loading) {
    return (
      <LoadingComponent
        subName="Mess Fooding"
        title="Mess Fooding Debited"
        message="Loading debited details..."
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
            <h5>Debited Record Not Found</h5>
            <p className="text-muted">
              {fetchError || 'The requested debited record could not be loaded.'}
            </p>
            <AppButton
              variant="primary"
              onClick={() => router.push('/mess-fooding/mess-fooding-collection')}
            >
              Back to Debited List
            </AppButton>
          </div>
        </div>
      </PageAccessGuard>
    )
  }

  // Auto-calculated permissions based on details API and user permissions
  const can = {
    ...moduleCan,
    update: Boolean(moduleCan?.update && record.can_edit),
    delete: Boolean(moduleCan?.delete && record.can_delete),
  }

  const canSubmit = Boolean(moduleCan?.submit && record.can_submit && headerPk)
  const canFinalize = Boolean(moduleCan?.finalize && record.can_finalize && headerPk)

  const employeeInfo = record.employee_information || {}
  const headerInfo = record.mess_fooding_header_information || {}
  const collections = headerInfo.payroll_collections || []

  const titleText = `Debited Entry #${record.pk || pk}`
  const subTitleText = [
    employeeInfo.employee_full_name ? `${employeeInfo.employee_full_name} (${employeeInfo.employee_id})` : '',
    headerInfo.mess_fooding_location,
  ]
    .filter(Boolean)
    .join(' • ')

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <PageTitle title="Debited Details" />

      {/* Standard Details Page Header */}
      <DetailsPageHeader
        record={record}
        title={titleText}
        subTitle={subTitleText}
        can={can}
        canHistory={true}
        api={messFoodingDebitedApi}
        modelName="Mess Fooding Debited"
        setIsEditing={editModal.show}
        fallbackUrl="/mess-fooding/mess-fooding-collection"
        onDeleteSuccess={() => router.push('/mess-fooding/mess-fooding-collection')}
        historyFetchData={() => messFoodingDebitedApi.getHistory(pk)}
        enableWorkflow={false}
        extraActions={
          <>
            {canSubmit && (
              <AppButton
                variant="soft-success"
                icon="solar:check-circle-broken"
                onClick={() => setSubmitConfirmOpen(true)}
                disabled={submittingAction}
              >
                Submit Header
              </AppButton>
            )}
            {canFinalize && (
              <AppButton
                variant="soft-warning"
                icon="solar:lock-broken"
                onClick={() => setFinalizeConfirmOpen(true)}
                disabled={submittingAction}
              >
                Finalize Header
              </AppButton>
            )}
          </>
        }
      />

      <Row className="g-3">
        {/* 1. Debited Transaction Card */}
        <Col xl={12}>
          <DetailsCard title="Debited Information">
            <DetailsField label="Debited Date" xl={4} lg={4} sm={6}>
              <span className="font-monospace text-body fw-semibold">
                {formatDate(record.date) || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Amount" xl={4} lg={4} sm={6}>
              <span className="fw-bold text-danger font-monospace fs-15">
                {record.amount
                  ? Number(record.amount).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  : '0.00'}{' '}
                BDT
              </span>
            </DetailsField>

            <DetailsField label="Pay Period" xl={4} lg={4} sm={6}>
              <span className="fw-semibold text-body">
                {headerInfo.pay_period_name || '—'}
              </span>
            </DetailsField>
          </DetailsCard>
        </Col>

        {/* 2. Employee Details Card */}
        <Col xl={12}>
          <DetailsCard title="Employee Information">
            <DetailsField label="Employee ID" xl={3} lg={3} sm={6}>
              <span className="font-monospace fw-bold text-body">
                {employeeInfo.employee_id || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Full Name" xl={3} lg={3} sm={6}>
              <span className="fw-semibold text-body">
                {employeeInfo.employee_full_name || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Department" xl={3} lg={3} sm={6}>
              <span className="text-body">
                {employeeInfo.employee_department_name || '—'}
              </span>
            </DetailsField>

            <DetailsField label="Designation" xl={3} lg={3} sm={6}>
              <span className="text-body">
                {employeeInfo.employee_designation_name || '—'}
              </span>
            </DetailsField>
          </DetailsCard>
        </Col>

        {/* 3. Header & Location Scope Card */}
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

        {/* 4. Payroll Collections (if any) */}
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
                      <th>#</th>
                      <th>Payroll Period</th>
                      <th>Amount</th>
                      <th>Collected Date</th>
                      <th>Reference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {collections.map((colItem, idx) => (
                      <tr key={colItem.id || idx}>
                        <td>{idx + 1}</td>
                        <td className="fw-medium">{colItem.period_name || '—'}</td>
                        <td className="fw-bold font-monospace text-success">
                          {colItem.amount
                            ? Number(colItem.amount).toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : '0.00'}
                        </td>
                        <td>{formatDate(colItem.date) || '—'}</td>
                        <td className="text-muted">{colItem.reference || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </div>
          </Col>
        )}
      </Row>

      {/* Edit Modal */}
      <EditMessFoodingDebitedModal
        show={editModal.open}
        onHide={editModal.hide}
        onSubmit={handleUpdate}
        record={record}
        submitting={submittingEdit}
      />

      {/* Submit Confirmation Modal */}
      <ActionConfirmModal
        show={submitConfirmOpen}
        onHide={() => setSubmitConfirmOpen(false)}
        onConfirm={handleSubmitHeader}
        title="Submit Mess Fooding Header"
        message={`Are you sure you want to submit the associated header #${headerPk}? This will transition the header to Submitted.`}
        confirmText="Submit Header"
        confirmVariant="success"
        loading={submittingAction}
      />

      {/* Finalize Confirmation Modal */}
      <ActionConfirmModal
        show={finalizeConfirmOpen}
        onHide={() => setFinalizeConfirmOpen(false)}
        onConfirm={handleFinalizeHeader}
        title="Finalize Mess Fooding Header"
        message={`Are you sure you want to finalize the associated header #${headerPk}? Finalized headers cannot be edited or modified.`}
        confirmText="Finalize Header"
        confirmVariant="warning"
        loading={submittingAction}
      />
    </PageAccessGuard>
  )
}
