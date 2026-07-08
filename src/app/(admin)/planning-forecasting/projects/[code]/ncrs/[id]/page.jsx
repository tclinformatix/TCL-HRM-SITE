'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Col, Row, Spinner } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { ncrApi } from '../../_features/quality/qualityApi'
import DispositionModal from '../../_features/quality/components/modals/DispositionModal'
import NcrModal from '../../_features/quality/components/modals/NcrModal'

const sevColor = (s) => {
  const low = s?.toLowerCase()
  if (['critical', 'blocker', 'high'].includes(low)) return 'danger'
  if (['major', 'medium'].includes(low)) return 'warning'
  if (['minor', 'cosmetic'].includes(low)) return 'primary'
  return 'secondary'
}

export default function NcrDetailPage() {
  const params = useParams()
  const router = useRouter()

  const projectCode = decodeURIComponent(params.code)
  const id = params.id

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(true)
  const [utilsData, setUtilsData] = useState(null)
  const [utilsLoading, setUtilsLoading] = useState(true)
  const [closing, setClosing] = useState(false)

  const dispoModal = useModal()
  const closeConfirmModal = useModal()
  const editModal = useModal()

  const { loading: permissionsLoading, can } = useModulePermissions('project-quality', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'submit',
    'close',
  ])

  const loadDetail = useCallback(async () => {
    if (!id) return
    setDetailLoading(true)
    try {
      const data = await ncrApi.get(id)
      const d = data?.data || data
      setDetail(d)
    } catch (err) {
      showToast(err.message || 'Failed to load NCR details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  useEffect(() => {
    if (projectCode) {
      setUtilsLoading(true)
      ncrApi.utils(projectCode)
        .then((res) => {
          if (res) {
            setUtilsData(res)
          }
        })
        .catch(() => {
          showToast('Failed to load quality standards and options.', 'danger')
        })
        .finally(() => {
          setUtilsLoading(false)
        })
    }
  }, [projectCode])

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}?tab=quality&subTab=ncrs`)
  }

  const promptClose = () => {
    closeConfirmModal.show()
  }

  const handleConfirmClose = async () => {
    if (!id) return
    setClosing(true)
    try {
      await ncrApi.close(id)
      showToast('NCR closed successfully.', 'success')
      closeConfirmModal.hide()
      loadDetail()
    } catch (err) {
      showToast(err.message || 'Failed to close NCR.', 'danger')
    } finally {
      setClosing(false)
    }
  }

  const severityLabel = useMemo(() => {
    if (!detail?.severity) return '—'
    return utilsData?.severity?.[detail.severity] || detail.severity
  }, [detail?.severity, utilsData])

  const standardLabel = useMemo(() => {
    if (!detail?.standard) return '—'
    const std = utilsData?.quality_standard?.find((q) => String(q.id) === String(detail.standard))
    return std ? (std.code ? `${std.code} · ${std.name}` : std.name) : '—'
  }, [detail?.standard, utilsData])

  const rcaLabel = useMemo(() => {
    if (!detail?.rca) return '—'
    return utilsData?.rca?.find((r) => String(r.id) === String(detail.rca))?.root_cause || '—'
  }, [detail?.rca, utilsData])

  const defectLabel = useMemo(() => {
    if (!detail?.linked_defect) return '—'
    return utilsData?.defects?.find((d) => String(d.id) === String(detail.linked_defect))?.title || '—'
  }, [detail?.linked_defect, utilsData])

  const entityLabel = useMemo(() => {
    if (!detail?.object_id) return '—'
    return utilsData?.contents?.find((c) => String(c.id) === String(detail.object_id))?.display_name || detail.object_id || '—'
  }, [detail?.object_id, utilsData])

  const dispositionLabel = useMemo(() => {
    if (!detail?.disposition) return '—'
    return utilsData?.disposition_choice?.[detail.disposition] || (detail.disposition || '').replace(/_/g, ' ') || '—'
  }, [detail?.disposition, utilsData])

  const extraActions = useMemo(() => {
    if (!detail) return null
    const isClosed = detail.status === 'closed'
    return (
      <div className="d-flex align-items-center gap-2">
        {can.submit && detail?.can_submit && !isClosed && (
          <AppButton
            variant="soft-info"
            size="sm"
            icon="solar:clipboard-check-broken"
            onClick={dispoModal.show}
          >
            Disposition
          </AppButton>
        )}
        {can.close && !isClosed && (
          <AppButton
            variant="soft-success"
            size="sm"
            icon="solar:check-circle-broken"
            onClick={promptClose}
          >
            Close
          </AppButton>
        )}
      </div>
    )
  }, [detail, can.submit, can.close, dispoModal.show])

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  return (
    <PageAccessGuard featureName="project-quality" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || detailLoading || utilsLoading}
        subName="Quality Management"
        title="NCR Details"
        message="Loading details..."
      >
        <DetailsPageHeader
          record={detail}
          title={detail ? `${detail.ncr_ref} · ${detail.description}` : 'NCR Details'}
          subTitle={
            detail && (
              <div className="d-flex align-items-center gap-2 mt-0.5">
                <Badge bg="light" className="text-capitalize border text-dark fs-12 px-2 py-1">
                  {detail.status}
                </Badge>
                {detail.severity && (
                  <Badge bg={sevColor(detail.severity)} className="text-capitalize fs-12 px-2 py-1">
                    {severityLabel}
                  </Badge>
                )}
              </div>
            )
          }
          onBack={handleBack}
          api={ncrApi}
          can={can}
          actions={['edit', 'delete', 'history']}
          canUpdate={can.update && detail?.can_edit}
          setIsEditing={() => editModal.show()}
          canDelete={can.delete}
          extraActions={extraActions}
          onDelete={() => ncrApi.remove(detail.id)}
          onDeleteSuccess={handleBack}
          showHistory={true}
          canHistory={can.auditView}
          historyFetchData={() => ncrApi.history(detail?.id)}
          historyModelName={`NCR: ${detail?.ncr_ref || projectCode}`}
        />

        {detail && (
          <Row className="g-3">
            <Col xs={12}>
              <div className="d-flex flex-column gap-3">
                {/* General Details Card */}
                <DetailsCard title="General Information" className="border shadow-sm">
                  <DetailsField label="NCR Reference" value={detail.ncr_ref} fontMonospace xl={3} lg={4} sm={6} />
                  <DetailsField label="Severity" xl={3} lg={4} sm={6}>
                    <Badge bg={sevColor(detail.severity)} className="text-capitalize">
                      {severityLabel}
                    </Badge>
                  </DetailsField>
                  <DetailsField label="Quality Standard" value={standardLabel} xl={3} lg={4} sm={6} />
                  <DetailsField label="Status" xl={3} lg={4} sm={6}>
                    <Badge bg={detail.status === 'closed' ? 'success' : 'warning'} className="text-capitalize">
                      {detail.status || '—'}
                    </Badge>
                  </DetailsField>

                  <DetailsField label="Entity Type" value={detail.entity_type} className="text-capitalize" xl={3} lg={4} sm={6} />
                  <DetailsField label="Associated Entity" value={entityLabel} xl={3} lg={4} sm={6} />
                  <DetailsField label="Raised By" value={detail.raised_by_name ? `${detail.raised_by_name} (${detail.raised_by})` : detail.raised_by} xl={3} lg={4} sm={6} />
                  <DetailsField label="Cost of Nonconformance" xl={3} lg={4} sm={6}>
                    {detail.cost_of_nonconformance != null
                      ? formatAmount(detail.cost_of_nonconformance)
                      : '—'}
                  </DetailsField>

                  <DetailsField label="Created At" value={formatDate(detail.created_at)} xl={3} lg={4} sm={6} />
                  <DetailsField label="Updated At" value={formatDate(detail.updated_at)} xl={3} lg={4} sm={6} />
                  {detail.status === 'closed' ? (
                    <>
                      <DetailsField label="Closed By" value={detail.closed_by} xl={3} lg={4} sm={6} />
                      <DetailsField label="Closed At" value={formatDate(detail.closed_at)} xl={3} lg={4} sm={6} />
                    </>
                  ) : (
                    <DetailsField label="" xl={6} lg={4} sm={6} />
                  )}
                </DetailsCard>

                {/* Non-conformity & Investigation details */}
                <DetailsCard title="Investigation & Root Cause" className="border shadow-sm">
                  <DetailsField label="Description" value={detail.description} xl={3} lg={4} sm={6} />
                  <DetailsField label="Non-conformity Detail" value={detail.nonconformity_detail} xl={3} lg={4} sm={6} />
                  <DetailsField label="Root Cause Analysis (RCA)" value={rcaLabel} xl={3} lg={4} sm={6} />
                  <DetailsField label="Linked Defect" value={defectLabel} xl={3} lg={4} sm={6} />
                  <DetailsField label="Disposition" value={dispositionLabel} xl={3} lg={4} sm={6} />
                </DetailsCard>
              </div>
            </Col>

            {detail?.signatory_details && Object.keys(detail.signatory_details).length > 0 && (
              <Col xs={12}>
                <SignatoryCard
                  signatory_details={detail.signatory_details}
                  signatory_history={detail.signatory_history}
                  objectId={detail.id}
                  modelName="NCR"
                  status={detail.status}
                  uiPermissions={can}
                  onActionSuccess={loadDetail}
                />
              </Col>
            )}
          </Row>
        )}

        <DispositionModal
          show={dispoModal.open}
          onHide={dispoModal.hide}
          ncr={detail}
          projectCode={projectCode}
          utilsData={utilsData}
          utilsLoading={utilsLoading}
          onSuccess={loadDetail}
        />

        <NcrModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          utilsData={utilsData}
          utilsLoading={utilsLoading}
          onSuccess={loadDetail}
          ncr={detail}
        />

        <ActionConfirmModal
          show={closeConfirmModal.open}
          onHide={() => closeConfirmModal.hide()}
          onConfirm={handleConfirmClose}
          actionName="Close"
          variant="danger"
          icon="solar:close-circle-broken"
          message="Are you sure you want to close this non-conformance report? This action cannot be undone."
          submitting={closing}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
