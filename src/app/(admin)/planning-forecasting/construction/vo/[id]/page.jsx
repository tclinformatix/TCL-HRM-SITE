'use client'

import { useCallback, useEffect, useState } from 'react'
import { Form, Row, Col, Table, Card, CardBody, Modal, Spinner } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import StatusBadge from '@/components/ui/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import EntityLink from '@/components/planning/EntityLink'

import { variationOrderApi } from '../../utils/constructionApi'
import VoLineModal from '../../_features/vo/modals/VoLineModal'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount, ceilTo3Decimals } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const n = (v) => Number(v) || 0

export default function VariationOrderDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('construction-vouchers', [
    'view',
    'create',
    'update',
    'delete',
    'submit',
    'audit-view',
    'audit-view-model',
  ])

  const [detail, setDetail] = useState(null)
  const [lines, setLines] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [acting, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // Edit states
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    vo_type: 'addition',
    contract_value_impact: '',
    time_impact_days: '',
    scope_change_request: '',
    description: '',
    justification: '',
  })

  // Selected line for editing or history
  const [activeLine, setActiveLine] = useState(null)
  const lineModal = useModal()
  const lineHistoryModal = useModal()

  const loadDetail = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setApiError(null)
    try {
      const res = await variationOrderApi.get(id)
      const data = res?.data || res
      setDetail(data)

      // Fetch lines
      const linesData = await variationOrderApi.fetchLines(id)
      setLines(linesData?.results || linesData || [])

      setFormData({
        title: data.title || '',
        vo_type: data.vo_type || 'addition',
        contract_value_impact: data.contract_value_impact != null ? ceilTo3Decimals(data.contract_value_impact).toFixed(3) : '',
        time_impact_days: data.time_impact_days != null ? String(data.time_impact_days) : '',
        scope_change_request: data.scope_change_request || '',
        description: data.description || '',
        justification: data.justification || '',
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load variation order details.', 'danger')
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail, refreshKey])

  const {
    options,
    fetchers,
  } = useDependencyDropdowns(variationOrderApi.getUtils, {
    company: {
      value: detail?.company || '',
      queryParamKey: 'company_id',
    },
    project: {
      value: detail?.project || '',
      queryParamKey: 'project_code',
    },
    scope_change_request: {
      dependsOn: 'project',
      apiKey: 'scope_change_request',
      queryParamKey: 'project_code',
      value: formData.scope_change_request,
      valueKey: 'id',
      labelKey: (cr) => `${cr.cr_number} — ${cr.title}`,
    },
  }, {
    syncUrl: false,
  })

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }))
  }

  const handleCancelEdit = () => {
    if (detail) {
      setFormData({
        title: detail.title || '',
        vo_type: detail.vo_type || 'addition',
        contract_value_impact: detail.contract_value_impact != null ? ceilTo3Decimals(detail.contract_value_impact).toFixed(3) : '',
        time_impact_days: detail.time_impact_days != null ? String(detail.time_impact_days) : '',
        scope_change_request: detail.scope_change_request || '',
        description: detail.description || '',
        justification: detail.justification || '',
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (!formData.title) {
      showToast('Title is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const body = {
        contract: detail.contract,
        title: formData.title,
        vo_type: formData.vo_type,
        contract_value_impact: formData.contract_value_impact ? ceilTo3Decimals(formData.contract_value_impact).toFixed(3) : '0.000',
        time_impact_days: formData.time_impact_days ? Number(formData.time_impact_days) : 0,
        scope_change_request: formData.scope_change_request || null,
        description: formData.description || '',
        justification: formData.justification || '',
      }
      await variationOrderApi.update(id, body)
      showToast('Variation order updated successfully.', 'success')
      setIsEditing(false)
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Failed to update variation order.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleBack = () => {
    router.push(`/planning-forecasting/construction?tab=vo${detail?.company ? `&company_id=${detail.company}` : ''}`)
  }

  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      await loadDetail()
      setRefreshKey((k) => k + 1)
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const handleAddLine = () => {
    setActiveLine(null)
    lineModal.show()
  }

  const handleEditLine = (line) => {
    setActiveLine(line)
    lineModal.show()
  }

  const handleDeleteLine = (lineId) => {
    act(() => variationOrderApi.deleteLine(lineId), 'Line removed.')
  }

  const handleLineHistory = (line) => {
    setActiveLine(line)
    lineHistoryModal.show()
  }

  const isDraft = detail?.status === 'draft'

  const voTypeChoices = [
    {
 value: 'addition',
label: 'Addition' 
},
    {
 value: 'omission',
label: 'Omission' 
},
    {
 value: 'rate_change',
label: 'Rate Change' 
},
    {
 value: 'extra_item',
label: 'Extra Item' 
},
  ]

  const voTypeLabels = {
    addition: 'Addition',
    omission: 'Omission',
    rate_change: 'Rate Change',
    extra_item: 'Extra Item',
  }

  const voLineActionLabels = {
    add: 'Add Quantity',
    omit: 'Omit Quantity',
    rate_change: 'Rate Change',
    new_item: 'New Item',
  }

  return (
    <PageAccessGuard featureName="construction-vouchers" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="Variation Order Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      >
        {detail && (
          <>
            <DetailsPageHeader
              record={detail}
              can={can}
              api={variationOrderApi}
              modelName="VariationOrder"
              title={detail ? `VO Details — ${detail.vo_no}` : 'Variation Order Details'}
              subTitle={
                <div className="d-flex align-items-center gap-2 mt-1">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  {detail.contract_no && (
                    <span className="text-muted font-monospace">{detail.contract_no}</span>
                  )}
                </div>
              }
              onBack={handleBack}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              submitting={submitting}
              onSubmitEdit={handleSubmitEdit}
              onCancelEdit={handleCancelEdit}
              onDelete={() => variationOrderApi.remove(id)}
              onDeleteSuccess={handleBack}
              historyFetchData={() => variationOrderApi.getHistory(id)}
              canUpdate={can.update && detail.status === 'draft'}
              canDelete={can.delete && detail.status === 'draft'}
              enableWorkflow={true}
              onWorkflowSuccess={() => {
                loadDetail()
                setRefreshKey((k) => k + 1)
              }}
              actions={['submit', 'edit', 'delete', 'history']}
            />

            <Row className="gy-3 gx-3">
              <Col xs={12}>
                <DetailsCard
                  title="Variation Order Specifications"
                  isEditing={isEditing}
                  editContent={
                    <Form onSubmit={handleSubmitEdit}>
                      <Row className="g-3">
                        <DetailsFormField
                          label="Title"
                          required
                          type="text"
                          value={formData.title}
                          onChange={(e) => handleFormChange('title', e.target.value)}
                        />
                        <DetailsFormField label="VO Type" xl={3} lg={4} sm={6}>
                          <UniversalSearchableDropdown
                            options={voTypeChoices}
                            value={formData.vo_type}
                            onChange={(e) => handleFormChange('vo_type', e.target.value)}
                            placeholder="Select VO Type"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                          />
                        </DetailsFormField>
                        <DetailsFormField
                          label="Value Impact (signed)"
                          type="number"
                          step="0.001"
                          value={formData.contract_value_impact}
                          onChange={(e) => handleFormChange('contract_value_impact', e.target.value)}
                        />
                        <DetailsFormField
                          label="Time Impact (days)"
                          type="number"
                          value={formData.time_impact_days}
                          onChange={(e) => handleFormChange('time_impact_days', e.target.value)}
                        />
                        <DetailsFormField label="Scope Change Request" xl={6} lg={6} sm={12}>
                          <UniversalSearchableDropdown
                            options={options.scope_change_request || []}
                            fetchOptions={fetchers.scope_change_request}
                            value={formData.scope_change_request}
                            onChange={(e) => handleFormChange('scope_change_request', e.target.value)}
                            placeholder="Select scope CR (optional)"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                          />
                        </DetailsFormField>
                        <DetailsFormField
                          label="Description"
                          type="textarea"
                          rows={2}
                          value={formData.description}
                          onChange={(e) => handleFormChange('description', e.target.value)}
                        />
                        <DetailsFormField
                          label="Justification"
                          type="textarea"
                          rows={2}
                          value={formData.justification}
                          onChange={(e) => handleFormChange('justification', e.target.value)}
                        />
                      </Row>
                    </Form>
                  }
                >
                  <DetailsField label="VO Number" value={detail.vo_no} fontMonospace />
                  <DetailsField label="Title" value={detail.title} />
                  <DetailsField label="Contract No" value={detail.contract_no} />
                  <DetailsField label="Project Code" value={detail.project} fontMonospace />
                  <DetailsField label="VO Type" value={voTypeLabels[detail.vo_type] || detail.vo_type_display || detail.vo_type} />
                  <DetailsField
                    label="Value Impact"
                    value={detail.contract_value_impact != null ? formatAmount(detail.contract_value_impact) : '—'}
                    fontMonospace
                    className={n(detail.contract_value_impact) < 0 ? 'text-danger fw-semibold' : 'text-success fw-semibold'}
                  />
                  <DetailsField label="Time Impact" value={detail.time_impact_days != null ? `${detail.time_impact_days} days` : '—'} />
                  <DetailsField label="Revised Contract Value" value={detail.revised_contract_value != null ? formatAmount(detail.revised_contract_value) : '—'} fontMonospace />
                  <DetailsField
                    label="Scope CR"
                    value={
                      detail.scope_change_request ? (
                        <EntityLink
                          type="cr"
                          id={detail.scope_change_request}
                          projectCode={detail.project}
                          label="Scope Change Request"
                        />
                      ) : '—'
                    }
                  />
                  <DetailsField label="Requested By" value={detail.requested_by || '—'} />
                  <DetailsField label="Decided At" value={detail.decided_at ? formatDate(detail.decided_at) : '—'} />
                  <DetailsField label="Description" value={detail.description || '—'} xl={12} />
                  <DetailsField label="Justification" value={detail.justification || '—'} xl={12} />
                </DetailsCard>
              </Col>

              {!isEditing && (
                <>
                  {/* VO Lines section */}
                  <Col xs={12}>
                    <Card className="border">
                      <CardBody className="p-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:list-broken" className="text-primary" />VO Lines
                          </h6>
                          {isDraft && can.update && (
                            <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={handleAddLine}>
                              Add Line
                            </AppButton>
                          )}
                        </div>
                        {lines.length === 0 ? (
                          <span className="text-muted small">No lines recorded.</span>
                        ) : (
                          <Table responsive bordered hover className="align-middle mb-0">
                            <thead className="bg-light-subtle">
                              <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
                                <th>Action</th>
                                <th>BOQ Code</th>
                                <th>New Item Payload</th>
                                <th className="text-end">Quantity</th>
                                <th className="text-end">Rate</th>
                                <th className="text-end">Amount</th>
                                <th style={{ width: '80px' }}>Applied</th>
                                <th style={{ width: '130px' }} />
                              </tr>
                            </thead>
                            <tbody>
                              {lines.map((l) => (
                                <tr key={l.id}>
                                  <td className="small">{voLineActionLabels[l.action] || l.action_display || l.action}</td>
                                  <td className="font-monospace small">{l.boq_code || '—'}</td>
                                  <td className="small">
                                    {l.new_item_payload ? (
                                      <div>
                                        <strong>Code:</strong> {l.new_item_payload.code || '—'}<br />
                                        <strong>Desc:</strong> {l.new_item_payload.description || '—'}
                                      </div>
                                    ) : '—'}
                                  </td>
                                  <td className="text-end font-monospace">{l.quantity != null ? Number(l.quantity).toFixed(3) : '—'}</td>
                                  <td className="text-end font-monospace">{l.rate != null ? formatAmount(l.rate) : '—'}</td>
                                  <td className="text-end font-monospace fw-semibold">{l.amount != null ? formatAmount(l.amount) : '—'}</td>
                                  <td>{l.applied ? <StatusBadge value="yes" status_display="Yes" /> : <StatusBadge value="no" status_display="No" />}</td>
                                  <td className="text-end">
                                    <div className="d-flex justify-content-end gap-1">
                                      {can.auditView && (
                                        <AppButton
                                          variant="soft-info"
                                          size="sm"
                                          icon="solar:history-broken"
                                          title="Line History"
                                          onClick={() => handleLineHistory(l)}
                                        />
                                      )}
                                      {isDraft && can.update && (
                                        <AppButton
                                          variant="soft-warning"
                                          size="sm"
                                          icon="solar:pen-broken"
                                          title="Edit Line"
                                          onClick={() => handleEditLine(l)}
                                        />
                                      )}
                                      {isDraft && can.update && (
                                        <AppButton
                                          variant="soft-danger"
                                          size="sm"
                                          icon="solar:trash-bin-trash-broken"
                                          title="Delete Line"
                                          loading={acting}
                                          onClick={() => handleDeleteLine(l.id)}
                                        />
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </Table>
                        )}
                      </CardBody>
                    </Card>
                  </Col>

                  {/* Signatories Section */}
                  {detail.signatory_details && Object.keys(detail.signatory_details).length > 0 && (
                    <Col xs={12}>
                      <SignatoryCard
                        signatory_details={detail.signatory_details}
                        signatory_history={detail.signatory_history}
                        objectId={detail.id}
                        modelName="VariationOrder"
                        status={detail.status}
                        uiPermissions={can}
                        onActionSuccess={() => {
                          loadDetail()
                          setRefreshKey((k) => k + 1)
                        }}
                      />
                    </Col>
                  )}
                </>
              )}
            </Row>

            <VoLineModal
              show={lineModal.open}
              onHide={lineModal.hide}
              voId={detail.id}
              project={detail.project}
              companyId={detail.company}
              line={activeLine}
              onSaved={loadDetail}
            />

            <LineHistoryModal
              show={lineHistoryModal.open}
              onHide={lineHistoryModal.hide}
              lineId={activeLine?.id}
            />
          </>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

function LineHistoryModal({ show, onHide, lineId }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (show && lineId) {
      setLoading(true)
      variationOrderApi.getLineHistory(lineId)
        .then((d) => setHistory(d?.results || d || []))
        .catch((err) => showToast(err.message || 'Failed to load line history.', 'danger'))
        .finally(() => setLoading(false))
    }
  }, [show, lineId])

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Line Audit History</Modal.Title>
      </Modal.Header>
      <Modal.Body style={{
 maxHeight: '400px',
overflowY: 'auto' 
}}>
        {loading ? (
          <div className="text-center py-4">
            <Spinner animation="border" size="sm" />
          </div>
        ) : history.length === 0 ? (
          <div className="text-muted text-center py-4">No audit logs found.</div>
        ) : (
          <Table responsive bordered hover className="align-middle mb-0">
            <thead className="bg-light-subtle">
              <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
                <th>Action</th>
                <th>User</th>
                <th>Timestamp</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h, i) => (
                <tr key={i}>
                  <td className="text-capitalize small">{h.action || '—'}</td>
                  <td>{h.actor_name || h.actor || '—'}</td>
                  <td className="small">{h.timestamp ? formatDate(h.timestamp) : '—'}</td>
                  <td className="small">
                    {h.changes_display || h.details || JSON.stringify(h.changes || {})}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Modal.Body>
    </Modal>
  )
}
