'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { strategicGoalApi } from '../../../utils/structureApi'

const GoalsModal = ({ show, onHide, companyId, record = null, onSuccess = () => {} }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    status: statusData = {},
    initLoading: utilsLoading,
    fetchPortfolios,
  } = useModuleUtils(
    strategicGoalApi.utils,
    {
      status: {
        default: {},
        deps: [show, 'static'],
      },
      portfolios: {
        default: {},
        deps: [
          show,
          companyId,
        ],
        paginated: true,
        singularKey: 'portfolio',
        searchParam: 'portfolio_search',
      },
    },
    {
      skipMount: true,
      companyId,
      useParamsObject: true,
    }
  )

  const statusOptions = useOpt(statusData)

  useEffect(() => {
    if (!show) return
    setForm({
      title: record?.title || '',
      description: record?.description || '',
      target_metric: record?.target_metric || '',
      target_value: record?.target_value ?? '',
      unit: record?.unit || '',
      target_date: record?.target_date || '',
      status: record?.status || 'active',
      portfolio: record?.portfolio ? String(record.portfolio) : '',
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        title: form.title.trim(),
        description: form.description?.trim() || null,
        target_metric: form.target_metric || null,
        target_value: form.target_value === '' ? null : Number(form.target_value),
        unit: form.unit || null,
        target_date: form.target_date || null,
        status: form.status,
        portfolio: form.portfolio || null,
      }
      const res = isEdit
        ? await strategicGoalApi.update(record.id, body)
        : await strategicGoalApi.create({
          company: companyId,
          ...body,
        })
      showToast(`Strategic Goal ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save strategic goal.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static" className="animate__animated animate__fadeIn">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:target-broken" className="fs-22" />
          {isEdit ? 'Edit Strategic Goal' : 'Create Strategic Goal'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="py-3">
          <Row className="g-3">
            <Col md={8}>
              <Form.Label className="fw-medium text-dark">
                Title <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                value={form.title || ''}
                onChange={(e) => set('title', e.target.value)}
                placeholder="e.g. PF-SEED Margin Protection"
                autoFocus
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                options={statusOptions}
                value={form.status || 'active'}
                label="Status"
                onChange={(e) => set('status', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
                disabled={utilsLoading}
              />
            </Col>

            <Col md={12}>
              <Form.Label className="fw-medium text-dark">
                Description
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={form.description || ''}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Provide details about the strategic goal, scope, and objectives..."
              />
            </Col>

            <Col md={6}>
              <Form.Label className="fw-medium text-dark">
                Target Metric
              </Form.Label>
              <Form.Control
                value={form.target_metric || ''}
                onChange={(e) => set('target_metric', e.target.value)}
                placeholder="e.g. Gross margin %, Sales growth"
              />
            </Col>

            <Col md={3}>
              <Form.Label className="fw-medium text-dark">
                Target Value
              </Form.Label>
              <Form.Control
                type="number"
                step="any"
                value={form.target_value || ''}
                onChange={(e) => set('target_value', e.target.value)}
                placeholder="e.g. 12"
              />
            </Col>

            <Col md={3}>
              <Form.Label className="fw-medium text-dark">
                Unit
              </Form.Label>
              <Form.Control
                value={form.unit || ''}
                onChange={(e) => set('unit', e.target.value)}
                placeholder="e.g. %, USD, Qty"
              />
            </Col>

            <Col md={6}>
              <Form.Label className="fw-medium text-dark">
                Target Date
              </Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.target_date || ''}
                onChange={(e) => set('target_date', e.target.value)}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                fetchOptions={fetchPortfolios}
                initialLabel={record?.portfolio_name || (record?.portfolio ? `Portfolio (ID: ${record.portfolio})` : '')}
                value={form.portfolio || ''}
                label="Portfolio"
                onChange={(e) => set('portfolio', e.target.value)}
                placeholder="Select portfolio to associate (optional)"
                showIcon={false}
                valueKey="id"
                labelKey="{name} ({code})"
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          cancelVariant="light"
          submitLabel={isEdit ? 'Save Changes' : 'Create Strategic Goal'}
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default GoalsModal
