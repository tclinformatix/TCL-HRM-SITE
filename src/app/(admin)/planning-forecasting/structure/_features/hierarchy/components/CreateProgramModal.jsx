'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { portfolioApi, programApi } from '../../../utils/structureApi'

/**
 * Create / Edit Program. Pass `record` to edit. `portfolioOptions` lets the user place the program
 * under a portfolio (optional). `defaultPortfolio` pre-selects when adding from a portfolio node.
 */
const CreateProgramModal = ({ show, onHide, companyId, record = null, portfolioOptions = [], defaultPortfolio = '', onSuccess = () => {} }) => {
  const isEdit = Boolean(record)
  const [name, setName] = useState('')
  const [manager, setManager] = useState('')
  const [portfolio, setPortfolio] = useState('')
  const [status, setStatus] = useState('draft')
  const [strategicIntent, setStrategicIntent] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const {
    status: statusData = {},
    initLoading: utilsLoading,
    fetchEmployees,
  } = useModuleUtils(
    portfolioApi.utils,
    {
      status: { default: {}, deps: [show, 'static'] },
      employees: {
        default: {},
        deps: [show, companyId],
        paginated: true,
      },
    },
    { skipMount: true, companyId }
  )

  const statusOptions = useOpt(statusData)

  const initialOpt = useMemo(() => {
    const id = record?.manager
    const nameStr = record?.manager_name
    if (!id) return null
    return { value: String(id), label: nameStr ? `${nameStr} (${id})` : String(id) }
  }, [record])

  useEffect(() => {
    if (!show) return
    setName(record?.name || '')
    setManager(record?.manager || '')
    setPortfolio(record?.portfolio ? String(record.portfolio) : (defaultPortfolio ? String(defaultPortfolio) : ''))
    setStatus(record?.status || 'draft')
    setStrategicIntent(record?.strategic_intent || '')
  }, [show, record, defaultPortfolio])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: name.trim(),
        portfolio: portfolio || null,
        status,
        strategic_intent: strategicIntent,
        manager: manager || null,
      }
      let res
      if (isEdit) res = await programApi.update(record.id, body)
      else res = await programApi.create({ company: companyId, ...body })
      showToast(`Program ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save program.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:folder-broken" />
          {isEdit ? 'Edit Program' : 'Create Program'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Name <span className="text-danger">*</span></Form.Label>
            <Form.Control value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bridges 2026" autoFocus />
          </div>
          <div className="mb-3">
            <UniversalSearchableDropdown
              value={manager}
              onChange={(e) => setManager(e.target.value)}
              placeholder="Select program manager..."
              emptyPlaceholder="Type to search employees..."
              label="Program Manager"
              showIcon={false}
              fetchOptions={fetchEmployees}
              initialOption={initialOpt}
              valueKey="employee_id"
              labelKey={(e) => `${e.employee_full_name} (${e.employee_id})`}
            />
          </div>
          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown options={portfolioOptions} value={portfolio} label="Portfolio" onChange={(e) => setPortfolio(e.target.value)} placeholder="Unassigned" showIcon={false} />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={statusOptions}
                value={status}
                label="Status"
                onChange={(e) => setStatus(e.target.value)}
                showIcon={false}
                hidePlaceholderOption
                disabled={utilsLoading}
              />
            </Col>
          </Row>
          <div className="mt-3">
            <Form.Label>Strategic Intent</Form.Label>
            <Form.Control as="textarea" rows={2} value={strategicIntent} onChange={(e) => setStrategicIntent(e.target.value)} />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save Changes' : 'Create Program'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateProgramModal
