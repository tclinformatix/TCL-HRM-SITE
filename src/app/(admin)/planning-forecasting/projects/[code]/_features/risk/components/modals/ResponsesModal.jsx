'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import { showToast } from '@/utils/toast'
import { riskResponseApi } from '../../utils/riskApi'
import TableView from '@/components/table/TableView'
import { useResponsesTableConfig } from '../../hooks/useResponsesTableConfig'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'



export default function ResponsesModal({
  show,
  onHide,
  risk,
  can,
  projectCode: propProjectCode,
}) {
  const params = useParams()
  const projectCode = propProjectCode || (params?.code ? decodeURIComponent(params.code) : '')

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState(false)
  
  const [utilsData, setUtilsData] = useState({
    response_kinds: {},
    effectiveness: {},
    status: {},
    companies: [],
    employee: [],
  })
  const [utilsLoading, setUtilsLoading] = useState(false)

  const router = useRouter()

  // Load responses list
  const load = useCallback(async () => {
    if (!risk?.id) return
    setLoading(true)
    try {
      const d = await riskResponseApi.list(risk.id)
      setRows(d?.results || d || [])
    } catch (err) {
      showToast(err.message || 'Failed to load responses.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [risk])

  // Delete response
  const remove = useCallback(async (r) => {
    try {
      await riskResponseApi.remove(r.id)
      showToast('Response removed.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to remove response.', 'danger')
    }
  }, [load])

  const handleView = useCallback(
    (row) => {
      router.push(`/planning-forecasting/projects/${projectCode}/risks/${risk?.id}/responses/${row.id}`)
    },
    [router, projectCode, risk?.id]
  )

  // Lookup helper for owner
  const getOwnerLabel = useCallback((ownerId) => {
    if (!ownerId) return '—'
    const emp = (utilsData.employee || []).find((e) => e.employee_id === ownerId)
    return emp ? `${emp.employee_full_name} (${emp.employee_id})` : ownerId
  }, [utilsData.employee])

  const [historyModalState, setHistoryModalState] = useState({
    open: false,
    fetchData: null,
    modelName: '',
  })

  const openHistory = useCallback((fetchData, modelName) => {
    setHistoryModalState({
      open: true,
      fetchData,
      modelName,
    })
  }, [])

  const { columns, actions } = useResponsesTableConfig({
    can,
    utilsData,
    getOwnerLabel,
    onView: handleView,
    onDelete: remove,
    onHistory: (r) => openHistory(() => riskResponseApi.getHistory(r.id), `Risk Response: ${r.action_description}`),
  })


  const [form, setForm] = useState({
    response_kind: 'mitigation',
    action_description: '',
    owner: '',
    due_date: '',
    status: 'planned',
    cost_estimate: '',
    effectiveness: 'medium',
    trigger_condition: '',
  })



  // Fetch response utilities / dropdowns
  useEffect(() => {
    if (show && projectCode) {
      setUtilsLoading(true)
      riskResponseApi
        .utils(projectCode)
        .then((res) => {
          if (res) {
            setUtilsData(res)
            // Apply defaults if available
            const kinds = Object.keys(res.response_kinds || {})
            const defaultKind = kinds.includes('mitigation') ? 'mitigation' : kinds[0] || 'mitigation'
            
            const effs = Object.keys(res.effectiveness || {})
            const defaultEff = effs.includes('medium') ? 'medium' : effs[0] || 'medium'

            const statuses = Object.keys(res.status || {})
            const defaultStatus = statuses.includes('planned') ? 'planned' : statuses[0] || 'planned'
            
            setForm((f) => ({
              ...f,
              response_kind: defaultKind,
              effectiveness: defaultEff,
              status: defaultStatus,
            }))
          }
        })
        .catch((err) => {
          showToast(err.message || 'Failed to load response options.', 'danger')
        })
        .finally(() => {
          setUtilsLoading(false)
        })
    }
  }, [show, projectCode])

  useEffect(() => {
    if (show) load()
  }, [show, load])

  // Map options for dropdown select
  const kindOptions = useMemo(() => {
    return Object.entries(utilsData.response_kinds || {}).map(([k, v]) => ({
      value: k,
      label: v,
    }))
  }, [utilsData.response_kinds])

  const effectivenessOptions = useMemo(() => {
    return Object.entries(utilsData.effectiveness || {}).map(([k, v]) => ({
      value: k,
      label: v,
    }))
  }, [utilsData.effectiveness])

  const employeeOptions = useMemo(() => {
    return (utilsData.employee || []).map((e) => ({
      value: e.employee_id,
      label: `${e.employee_full_name} (${e.employee_id})`,
    }))
  }, [utilsData.employee])

  const statusOptions = useMemo(() => {
    return Object.entries(utilsData.status || {}).map(([k, v]) => ({
      value: k,
      label: v,
    }))
  }, [utilsData.status])



  // Create response
  const add = async (e) => {
    e.preventDefault()
    if (!form.action_description.trim()) {
      return showToast('Describe the action.', 'danger')
    }
    const isContingencyOrFallback = ['contingency', 'fallback'].includes(form.response_kind)
    if (isContingencyOrFallback && !form.trigger_condition.trim()) {
      return showToast('Trigger condition is required for contingency/fallback responses.', 'danger')
    }

    if (form.cost_estimate === '' || form.cost_estimate == null || isNaN(Number(form.cost_estimate))) {
      return showToast('Cost estimate is required.', 'danger')
    }

    setAdding(true)
    try {
      const payload = {
        risk: risk.id,
        response_kind: form.response_kind,
        action_description: form.action_description.trim(),
        owner: form.owner || null,
        due_date: form.due_date || null,
        status: form.status,
        cost_estimate: Number(form.cost_estimate),
        effectiveness: form.effectiveness,
      }
      
      if (isContingencyOrFallback) {
        payload.trigger_condition = form.trigger_condition.trim()
      }

      await riskResponseApi.create(payload)
      showToast('Response added.', 'success')
      
      // Reset form keeping the defaults
      const kinds = Object.keys(utilsData.response_kinds || {})
      const defaultKind = kinds.includes('mitigation') ? 'mitigation' : kinds[0] || 'mitigation'
      const effs = Object.keys(utilsData.effectiveness || {})
      const defaultEff = effs.includes('medium') ? 'medium' : effs[0] || 'medium'
      const statuses = Object.keys(utilsData.status || {})
      const defaultStatus = statuses.includes('planned') ? 'planned' : statuses[0] || 'planned'

      setForm({
        response_kind: defaultKind,
        action_description: '',
        owner: '',
        due_date: '',
        status: defaultStatus,
        cost_estimate: '',
        effectiveness: defaultEff,
        trigger_condition: '',
      })
      load()
    } catch (err) {
      showToast(err.message || 'Failed to add response.', 'danger')
    } finally {
      setAdding(false)
    }
  }



  return (
    <>
      <Modal show={show && !historyModalState.open} onHide={onHide} centered backdrop="static" size="xl">
        <Modal.Header closeButton>
          <Modal.Title className="fs-16 fw-semibold text-primary">
            Responses · {risk?.risk_ref} ({risk?.title})
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="mb-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h6 className="fw-semibold text-secondary mb-0">Planned Responses</h6>
              <ModelHistoryButton
                show={can?.auditViewModel}
                onClick={() => openHistory(() => riskResponseApi.getModelHistory(), 'Risk Response Model History')}
              />
            </div>
            {loading || utilsLoading ? (
              <div className="text-muted small py-3">
                <Spinner size="sm" animation="border" className="me-2" />Loading responses…
              </div>
            ) : rows.length === 0 ? (
              <div className="text-muted small py-3 border rounded text-center bg-light-subtle">
                No responses registered for this risk.
              </div>
            ) : (
              <div className="border rounded" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                <TableView
                  data={rows}
                  columns={columns}
                  actions={actions}
                  emptyText="No responses registered for this risk."
                  bordered
                  showSerial={false}
                />
              </div>
            )}
          </div>

          {can.create && (
            <Form onSubmit={add} className="border-top pt-4">
              <h6 className="fw-semibold text-secondary mb-3">Add Response Action</h6>
              <Row className="g-3">
                <Col md={3}>
                  <UniversalSearchableDropdown
                    options={kindOptions}
                    value={form.response_kind || ''}
                    label="Kind"
                    onChange={(e) => setForm((f) => ({ ...f, response_kind: e.target.value }))}
                    showIcon={false}
                    hidePlaceholderOption
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Action Description <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={form.action_description || ''}
                    onChange={(e) => setForm((f) => ({ ...f, action_description: e.target.value }))}
                    placeholder="Describe the action to be taken..."
                  />
                </Col>
                <Col md={3}>
                  <UniversalSearchableDropdown
                    options={employeeOptions}
                    value={form.owner || ''}
                    label="Owner"
                    onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))}
                    placeholder="Select Owner"
                    showIcon={false}
                  />
                </Col>

                <Col md={3}>
                  <Form.Label>Due Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={form.due_date || ''}
                    onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
                  />
                </Col>
                <Col md={3}>
                  <UniversalSearchableDropdown
                    options={statusOptions}
                    value={form.status || ''}
                    label="Status"
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    showIcon={false}
                    hidePlaceholderOption
                  />
                </Col>
                <Col md={3}>
                  <Form.Label>Cost Estimate <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    value={form.cost_estimate || ''}
                    onChange={(e) => setForm((f) => ({ ...f, cost_estimate: e.target.value }))}
                    placeholder="0.000"
                  />
                </Col>
                <Col md={3}>
                  <UniversalSearchableDropdown
                    options={effectivenessOptions}
                    value={form.effectiveness || ''}
                    label="Effectiveness"
                    onChange={(e) => setForm((f) => ({ ...f, effectiveness: e.target.value }))}
                    showIcon={false}
                    hidePlaceholderOption
                  />
                </Col>

                {['contingency', 'fallback'].includes(form.response_kind) && (
                  <Col md={12}>
                    <Form.Label>Trigger Condition <span className="text-danger">*</span></Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      value={form.trigger_condition || ''}
                      onChange={(e) => setForm((f) => ({ ...f, trigger_condition: e.target.value }))}
                      placeholder="e.g. Vendor delay confirmed > 7 days"
                    />
                  </Col>
                )}

                <Col md={12} className="text-end mt-4">
                  <AppButton
                    variant="primary"
                    type="submit"
                    icon="solar:add-circle-broken"
                    loading={adding}
                  >
                    Add Response
                  </AppButton>
                </Col>
              </Row>
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" onClick={onHide}>Close</AppButton>
        </Modal.Footer>
      </Modal>

      <RecordHistoryModal
        show={show && historyModalState.open}
        onHide={() => setHistoryModalState({ open: false, fetchData: null, modelName: '' })}
        fetchData={historyModalState.fetchData}
        modelName={historyModalState.modelName}
      />
    </>
  )
}

