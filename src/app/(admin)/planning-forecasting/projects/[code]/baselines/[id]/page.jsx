'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { scopeApi } from '@/app/(admin)/planning-forecasting/projects/utils/scopeApi'
import ScopeAndDeliverables from './components/ScopeAndDeliverables'

export default function BaselineDetailPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()

  const projectCode = params.code
  const id = params.id
  const companyId = searchParams.get('company_id') || ''

  const { loading: permissionsLoading, can } = useModulePermissions('project-baseline')

  // Fetch all utility lookup mappings for scope sub-features
  const {
    initLoading: utilsLoading,
    deliverables: deliverablesLookup = {},
    scope_items: scopeItemsLookup = {},
  } = useModuleUtils(
    scopeApi.getUtils,
    {
      deliverables: { default: {} },
      scope_items: { default: {} },
    },
    { companyId }
  )

  const deliverableTypeOptions = useOpt(deliverablesLookup)
  const inclusionOptions = useOpt(scopeItemsLookup)

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(true)
  const [acting, setActing] = useState(false)

  // Modals state
  const baselineModal = useModal()
  const [baselineEdit, setBaselineEdit] = useState(false)

  // Confirm dialog config
  const [confirmConfig, setConfirmConfig] = useState({
    show: false,
    action: null,
    title: '',
    message: '',
    variant: 'primary',
    icon: 'solar:info-circle-broken',
  })

  const loadDetail = useCallback(async () => {
    if (!id) return
    setDetailLoading(true)
    try {
      const data = await scopeApi.getBaseline(id)
      const d = data?.data || data
      setDetail(d)
    } catch (err) {
      showToast(err.message || 'Failed to load baseline details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}?tab=scope&company_id=${companyId}`)
  }

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  const isDraft = detail?.status === 'draft'

  const triggerConfirm = (action, title, message, variant = 'primary', icon = 'solar:info-circle-broken') => {
    setConfirmConfig({
      show: true,
      action,
      title,
      message,
      variant,
      icon,
    })
  }

  const handleConfirmAction = async () => {
    const { action } = confirmConfig
    setConfirmConfig((prev) => ({ ...prev, show: false }))
    setActing(true)
    try {
      if (action === 'submit') {
        await scopeApi.submitBaseline(detail.id)
        showToast('Baseline submitted for approval.', 'success')
      } else if (action === 'freeze') {
        await scopeApi.freezeBaseline(detail.id)
        showToast('Baseline frozen successfully.', 'success')
      } else if (action === 'setCurrent') {
        await scopeApi.setCurrent(detail.id)
        showToast('Baseline set as current active version.', 'success')
      } else if (action === 'delete') {
        await scopeApi.removeBaseline(detail.id)
        showToast('Baseline deleted successfully.', 'success')
        handleBack()
        return
      }
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  return (
    <PageAccessGuard featureName="project-baseline" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || detailLoading || utilsLoading}
        subName="Planning & Forecasting"
        title="Scope Baseline Details"
        message="Loading details..."
      >
        <DetailsPageHeader
          record={detail}
          title={detail ? `v${detail.version_no} · ${detail.title}` : 'Scope Baseline Details'}
          subTitle={
            detail && (
              <div className="d-flex align-items-center gap-1.5 mt-0.5">
                <Badge bg="light" className="text-capitalize border text-dark fs-12 px-2 py-1">
                  {detail.status}
                </Badge>
                {detail.is_current && <Badge bg="warning" className="text-dark fs-12 px-2 py-1">Current</Badge>}
              </div>
            )
          }
          onBack={handleBack}
          api={scopeApi}
          canUpdate={false}
          canDelete={isDraft && can.delete}
          onDelete={() => scopeApi.removeBaseline(detail.id)}
          onDeleteSuccess={handleBack}
          showHistory={true}
          canHistory={can.auditView}
          historyFetchData={() => scopeApi.baselineHistory(detail?.id)}
          historyModelName={`Baseline: ${detail?.title || projectCode}`}
          extraActions={
            detail && (
              <>
                {isDraft && can.update && (
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:pen-2-broken"
                    onClick={() => {
                      setBaselineEdit(true)
                      baselineModal.show()
                    }}
                  >
                    Edit
                  </AppButton>
                )}
                {detail.can_submit && can.submit && (
                  <AppButton
                    variant="soft-warning"
                    size="sm"
                    icon="solar:plain-broken"
                    loading={acting}
                    onClick={() =>
                      triggerConfirm(
                        'submit',
                        'Submit Baseline',
                        'Are you sure you want to submit this scope baseline for approval?',
                        'warning',
                        'solar:plain-broken'
                      )
                    }
                  >
                    Submit
                  </AppButton>
                )}
                {detail.can_freeze && can.freeze && (
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    icon="solar:lock-broken"
                    loading={acting}
                    onClick={() =>
                      triggerConfirm(
                        'freeze',
                        'Freeze Baseline',
                        'Are you sure you want to freeze this scope baseline? Edits will be locked and changes must be done via CR.',
                        'success',
                        'solar:lock-broken'
                      )
                    }
                  >
                    Freeze
                  </AppButton>
                )}
                {detail.can_set_current && can.update && (
                  <AppButton
                    variant="soft-info"
                    size="sm"
                    icon="solar:check-circle-broken"
                    loading={acting}
                    onClick={() =>
                      triggerConfirm(
                        'setCurrent',
                        'Set Current Baseline',
                        'Are you sure you want to set this baseline as the current active version?',
                        'info',
                        'solar:check-circle-broken'
                      )
                    }
                  >
                    Set Current
                  </AppButton>
                )}
              </>
            )
          }
        />

        {detail && (
          <Row className="g-3">
            <Col xs={12}>
              <div className="d-flex flex-column gap-3 mb-3">
                {/* Baseline Detail Card */}
                <DetailsCard title="Baseline Details" className="mb-3 border shadow-sm">
                  <DetailsField label="Version Number" value={`v${detail.version_no}`} fontMonospace />
                  <DetailsField label="Baseline Title" value={detail.title} />
                  <DetailsField label="Active Status">
                    {detail.is_current ? (
                      <Badge bg="success-subtle" className="text-success border border-success-subtle py-1.5 px-2">
                        Current Active
                      </Badge>
                    ) : (
                      <span className="text-muted fs-13">—</span>
                    )}
                  </DetailsField>
                  <DetailsField label="Approval Status">
                    <Badge bg="light" className="text-capitalize border text-dark fs-12">
                      {detail.status}
                    </Badge>
                  </DetailsField>
                  <DetailsField label="Created At" value={formatDate(detail.created_at)} />

                  <Col xs={12} className="mt-3">
                    {!isDraft ? (
                      <InfoAlert variant="warning" className="mb-0">
                        This baseline is {detail.status}. Edits are locked — raise a Change Request to alter scope.
                      </InfoAlert>
                    ) : (
                      <div className="text-muted small bg-light p-2.5 rounded border">
                        This baseline is a draft. You can add, edit, or delete deliverables and scope items before submitting it for approval.
                      </div>
                    )}
                  </Col>
                </DetailsCard>

                {/* Scope And Deliverables Section */}
                <ScopeAndDeliverables
                  detail={detail}
                  can={can}
                  loadDetail={loadDetail}
                  deliverableTypeOptions={deliverableTypeOptions}
                  inclusionOptions={inclusionOptions}
                />
              </div>
            </Col>

            {detail?.signatory_details && Object.keys(detail.signatory_details).length > 0 && (
              <Col xs={12}>
                <SignatoryCard
                  signatory_details={detail.signatory_details}
                  signatory_history={detail.signatory_history}
                  objectId={detail.id}
                  modelName="ScopeBaseline"
                  status={detail.status}
                  uiPermissions={can}
                  onActionSuccess={loadDetail}
                />
              </Col>
            )}
          </Row>
        )}

        {/* Baseline Create/Edit Modal */}
        <BaselineModal
          show={baselineModal.open}
          onHide={baselineModal.hide}
          projectCode={projectCode}
          editRecord={baselineEdit && isDraft ? detail : null}
          onSuccess={loadDetail}
        />

        {/* Confirm Modal */}
        <ActionConfirmModal
          show={confirmConfig.show}
          onHide={() => setConfirmConfig((prev) => ({ ...prev, show: false }))}
          onConfirm={handleConfirmAction}
          actionName={confirmConfig.title}
          variant={confirmConfig.variant}
          icon={confirmConfig.icon}
          message={confirmConfig.message}
          submitting={acting}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

// ── Baseline create/edit ──
const BaselineModal = ({ show, onHide, projectCode, editRecord, onSuccess }) => {
  const [title, setTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setTitle(editRecord?.title || '')
    }
  }, [show, editRecord])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!title.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const res = await (editRecord
        ? scopeApi.updateBaseline(editRecord.id, { title: title.trim() })
        : scopeApi.createBaseline({ project: projectCode, title: title.trim() }))
      showToast(editRecord ? 'Baseline updated.' : 'Baseline created.', 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save baseline.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {editRecord ? 'Edit Baseline' : 'New Scope Baseline'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSave}>
        <Modal.Body>
          <Form.Group>
            <Form.Label>
              Baseline Title <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Initial Tender Baseline"
              autoFocus
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <AppButton variant="primary" type="submit" loading={submitting}>
            {editRecord ? 'Save Changes' : 'Create'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
