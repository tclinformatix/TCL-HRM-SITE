'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Card, CardBody, CardHeader, Col, Form, Row, Table, Spinner, Button, Modal } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import AppButton from '@/components/ui/AppButton'
import EntityLink from '@/components/planning/EntityLink'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'

import { scopeApi } from '../../../utils/scopeApi'

export default function ChangeRequestDetailsPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const projectCode = decodeURIComponent(params.code)
  const crId = params.id

  const company = searchParams.get('company_id') || ''

  const { loading: permissionsLoading, can } = useModulePermissions('project-change-request')

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({})

  const lineModal = useModal()

  // Load Change Request Detail
  const loadDetail = useCallback(async () => {
    setDetailLoading(true)
    try {
      const data = await scopeApi.getCR(crId)
      setDetail(data?.data || data)
    } catch (err) {
      showToast(err.message || 'Failed to load change request details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [crId])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  // Load Option Lookups (Utils)
  const {
    initLoading: utilsLoading,
    scope_change_requests = {},
    scope_change_line_actions = {},
    scope_items = {},
    scopeItemsList = [],
  } = useModuleUtils(
    scopeApi.getUtils,
    {
      scope_change_requests: { default: {} },
      scope_change_line_actions: { default: {} },
      scope_items: { default: {} },
      scopeItemsList: { default: [], deps: [company], key: 'scope_items' },
    },
    { companyId: company }
  )

  const changeTypeOptions = useOpt(scope_change_requests)
  const lineActionOptions = useOpt(scope_change_line_actions)
  const inclusionOptions = useOpt(scope_items)

  // Sync Form Data when toggling Edit mode
  useEffect(() => {
    if (detail) {
      setFormData({
        title: detail.title || '',
        change_type: detail.change_type || 'modification',
        impact_schedule_days: detail.impact_schedule_days ?? '',
        impact_cost: detail.impact_cost ?? '',
        description: detail.description || '',
        justification: detail.justification || '',
      })
    }
  }, [isEditing, detail])

  const setFormVal = (k, v) => setFormData((f) => ({ ...f, [k]: v }))

  // Save changes
  const handleSave = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (!formData.title?.trim()) return showToast('Title is required.', 'danger')

    setSubmitting(true)
    try {
      const payload = {
        title: formData.title.trim(),
        change_type: formData.change_type,
        impact_schedule_days: formData.impact_schedule_days === '' ? null : Number(formData.impact_schedule_days),
        impact_cost: formData.impact_cost === '' ? null : Number(formData.impact_cost),
        description: formData.description,
        justification: formData.justification,
      }
      await scopeApi.updateCR(crId, payload)
      showToast('Change request updated successfully.', 'success')
      setIsEditing(false)
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Failed to update change request.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}/change-request?company_id=${company}`)
  }

  const handleWorkflowSuccess = async () => {
    await loadDetail()
  }

  const isDraft = detail?.status === 'draft'

  return (
    <PageAccessGuard featureName="project-change-request" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || detailLoading || utilsLoading}
        subName="Project Management"
        title="Change Request Details"
      >
        <DetailsPageHeader
          record={detail}
          title={detail ? `${detail.cr_number || 'Change Request'}` : 'Change Request Details'}
          subTitle={detail?.title}
          onBack={handleBack}
          api={{
            submit: scopeApi.submitCR,
          }}
          enableWorkflow={true}
          onWorkflowSuccess={handleWorkflowSuccess}
          can={can}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          canUpdate={isDraft && can.update}
          onSubmitEdit={handleSave}
          onCancelEdit={() => setIsEditing(false)}
          submitting={submitting}
          showDelete={false}
          showHistory={true}
          canHistory={can.auditView}
          historyFetchData={() => scopeApi.crHistory(crId)}
          historyModelName={`Change Request: ${detail?.cr_number || crId}`}
        />

        <Row className="g-3">
          <Col lg={8}>
            {/* General Specs DetailsCard */}
            <DetailsCard
              title="Specifications"
              isEditing={isEditing}
              editContent={
                <Form onSubmit={handleSave}>
                  <Row className="g-3">
                    <DetailsFormField
                      label="Title"
                      required
                      value={formData.title || ''}
                      onChange={(e) => setFormVal('title', e.target.value)}
                      xl={6} lg={6} md={6}
                    />
                    <DetailsFormField label="Change Type" xl={6} lg={6} md={6}>
                      <UniversalSearchableDropdown
                        options={changeTypeOptions}
                        value={formData.change_type}
                        onChange={(e) => setFormVal('change_type', e.target.value)}
                        showIcon={false}
                        hidePlaceholderOption
                      />
                    </DetailsFormField>
                    <DetailsFormField
                      label="Impact Schedule Days"
                      type="number"
                      value={formData.impact_schedule_days ?? ''}
                      onChange={(e) => setFormVal('impact_schedule_days', e.target.value)}
                      xl={6} lg={6} md={6}
                    />
                    <DetailsFormField
                      label="Impact Cost"
                      type="number"
                      value={formData.impact_cost ?? ''}
                      onChange={(e) => setFormVal('impact_cost', e.target.value)}
                      xl={6} lg={6} md={6}
                    />
                    <DetailsFormField
                      label="Description"
                      as="textarea"
                      rows={2}
                      value={formData.description || ''}
                      onChange={(e) => setFormVal('description', e.target.value)}
                      xl={12} lg={12} md={12}
                    />
                    <DetailsFormField
                      label="Justification"
                      as="textarea"
                      rows={2}
                      value={formData.justification || ''}
                      onChange={(e) => setFormVal('justification', e.target.value)}
                      xl={12} lg={12} md={12}
                    />
                  </Row>
                </Form>
              }
            >
              <DetailsField label="Title" value={detail?.title} xl={6} lg={6} />
              <DetailsField label="Change Type" value={detail?.change_type} className="text-capitalize" xl={6} lg={6} />
              <DetailsField label="Impact Schedule" value={detail?.impact_schedule_days != null ? `${detail.impact_schedule_days} days` : '—'} xl={6} lg={6} />
              <DetailsField label="Impact Cost" value={detail?.impact_cost ? Number(detail.impact_cost).toLocaleString(undefined, { minimumFractionDigits: 2 }) : '—'} xl={6} lg={6} />
              <DetailsField label="Description" value={detail?.description} xl={12} lg={12} />
              <DetailsField label="Justification" value={detail?.justification} xl={12} lg={12} />
            </DetailsCard>

            {/* Change Lines Card */}
            <Card className="border shadow-sm mt-3">
              <CardHeader className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
                <h6 className="mb-0">Change Lines</h6>
                {isDraft && can.update && (
                  <AppButton
                    variant="soft-primary"
                    size="sm"
                    icon="solar:add-circle-broken"
                    onClick={lineModal.show}
                  >
                    Add Line
                  </AppButton>
                )}
              </CardHeader>
              <CardBody className="p-0">
                {(!detail?.lines || detail.lines.length === 0) ? (
                  <div className="py-4 text-center text-muted small">No change lines added yet.</div>
                ) : (
                  <Table responsive hover className="align-middle mb-0 text-nowrap table-centered card-table border-0">
                    <thead className="bg-light-subtle">
                      <tr className="text-muted font-monospace" style={{ fontSize: '0.78rem' }}>
                        <th>Action</th>
                        <th>Target Item / Proposed Payload</th>
                        <th className="text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.lines.map((l) => (
                        <tr key={l.id}>
                          <td className="text-capitalize fw-semibold text-dark">{l.action}</td>
                          <td>
                            {l.target_scope_item_name || l.target_scope_item ? (
                              <div>
                                <span className="text-muted small">Target:</span> {l.target_scope_item_name || l.target_scope_item}
                              </div>
                            ) : null}
                            {l.proposed_payload?.name ? (
                              <div>
                                <span className="text-muted small">Proposed:</span> {l.proposed_payload.name}
                                {l.proposed_payload.inclusion && (
                                  <Badge bg="light" className="text-dark border ms-1 text-capitalize">
                                    {String(l.proposed_payload.inclusion).replace(/_/g, ' ')}
                                  </Badge>
                                )}
                              </div>
                            ) : null}
                          </td>
                          <td className="text-center">
                            {l.applied ? <Badge bg="success">Applied</Badge> : <Badge bg="secondary">Pending</Badge>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </CardBody>
            </Card>
          </Col>

          {/* Sidebar / Metadata Col */}
          <Col lg={4}>
            <Card className="border shadow-sm">
              <CardHeader className="py-2 border-bottom">
                <h6 className="mb-0">Metadata</h6>
              </CardHeader>
              <CardBody className="p-3">
                <div className="mb-3">
                  <span className="text-muted fs-12 mb-1 d-block select-none">Status</span>
                  <div className="mt-1">
                    <Badge bg={detail?.status === 'approved' ? 'success' : detail?.status === 'submitted' ? 'warning' : 'secondary'} className="px-2 py-1 fs-12 text-capitalize">
                      {detail?.status || 'Draft'}
                    </Badge>
                  </div>
                </div>

                {detail?.resulting_baseline && (
                  <div className="mb-3">
                    <span className="text-muted fs-12 mb-1 d-block select-none">Resulting Baseline</span>
                    <EntityLink type="scope_baseline" id={detail.resulting_baseline} projectCode={projectCode} label="View Baseline" />
                  </div>
                )}

                <div className="mb-3">
                  <span className="text-muted fs-12 mb-1 d-block select-none">Created At</span>
                  <span className="text-dark fs-13 fw-semibold">
                    {detail?.created_at ? new Date(detail.created_at).toLocaleString() : '—'}
                  </span>
                </div>

                <div className="mb-3">
                  <span className="text-muted fs-12 mb-1 d-block select-none">Last Updated</span>
                  <span className="text-dark fs-13 fw-semibold">
                    {detail?.updated_at ? new Date(detail.updated_at).toLocaleString() : '—'}
                  </span>
                </div>

                <div className="mb-0">
                  <span className="text-muted fs-12 mb-1 d-block select-none">Project Code</span>
                  <span className="text-dark font-monospace fs-13 fw-semibold">
                    {projectCode}
                  </span>
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>

        {/* Add Line Modal */}
        <AddLineModal
          show={lineModal.open}
          onHide={lineModal.hide}
          crId={crId}
          inclusionOptions={inclusionOptions}
          lineActionOptions={lineActionOptions}
          scopeItemsList={scopeItemsList}
          onSuccess={loadDetail}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

// ── Add Change Line Modal ──
function AddLineModal({
  show,
  onHide,
  crId,
  inclusionOptions,
  lineActionOptions,
  scopeItemsList = [],
  onSuccess,
}) {
  const [action, setAction] = useState('add')
  const [name, setName] = useState('')
  const [inclusion, setInclusion] = useState('in_scope')
  const [target, setTarget] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setAction('add')
      setName('')
      setInclusion('in_scope')
      setTarget('')
    }
  }, [show])

  const targetOptions = useMemo(
    () =>
      scopeItemsList.map((item) => ({
        value: item.id,
        label: `${item.name} (${item.code || 'No Code'})`,
      })),
    [scopeItemsList]
  )

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const body = { action }
      if (action === 'add') {
        body.proposed_payload = { name: name.trim(), inclusion }
      } else {
        body.target_scope_item = target || null
        if (action === 'modify') {
          body.proposed_payload = { name: name.trim() }
        }
      }
      await scopeApi.addCRLine(crId, body)
      showToast('Change line added.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add line.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Add Change Line</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <UniversalSearchableDropdown
              options={lineActionOptions}
              value={action}
              label="Action"
              onChange={(e) => setAction(e.target.value)}
              showIcon={false}
              hidePlaceholderOption
            />
          </div>
          {action !== 'remove' && (
            <div className="mb-3">
              <Form.Label>Item Name</Form.Label>
              <Form.Control
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pedestrian walkway"
              />
            </div>
          )}
          {action === 'add' && (
            <div className="mb-3">
              <UniversalSearchableDropdown
                options={inclusionOptions}
                value={inclusion}
                label="Inclusion"
                onChange={(e) => setInclusion(e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </div>
          )}
          {action !== 'add' && (
            <div className="mb-3">
              <UniversalSearchableDropdown
                options={targetOptions}
                value={target}
                label="Target Scope Item"
                onChange={(e) => setTarget(e.target.value)}
                placeholder="Select existing scope item..."
                showIcon={false}
              />
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <AppButton variant="primary" type="submit" loading={submitting}>
            Add Line
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
