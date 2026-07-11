'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { Modal, Form, Row, Col, Button, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { portfolioApi } from '../../../utils/structureApi'

/** Create / Edit Portfolio. Pass `record` to edit; omit to create. Code auto-generates when blank. */
const CreatePortfolioModal = ({ show, onHide, companyId, record = null, onSuccess = () => {} }) => {
  const isEdit = Boolean(record)
  const [name, setName] = useState('')
  const [owner, setOwner] = useState('')
  const [status, setStatus] = useState('draft')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [description, setDescription] = useState('')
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
    const id = record?.owner
    const nameStr = record?.owner_name
    if (!id) return null
    return { value: String(id), label: nameStr ? `${nameStr} (${id})` : String(id) }
  }, [record])

  useEffect(() => {
    if (!show) return
    setName(record?.name || '')
    setOwner(record?.owner || '')
    setStatus(record?.status || 'draft')
    setStartDate(record?.start_date || '')
    setEndDate(record?.end_date || '')
    setDescription(record?.description || '')
  }, [show, record])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: name.trim(),
        owner: owner || null,
        status,
        start_date: startDate || null,
        end_date: endDate || null,
        description,
      }
      let res
      if (isEdit) res = await portfolioApi.update(record.id, body)
      else res = await portfolioApi.create({ company: companyId, ...body })
      showToast(`Portfolio ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save portfolio.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:folder-with-files-broken" />
          {isEdit ? 'Edit Portfolio' : 'Create Portfolio'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Name <span className="text-danger">*</span></Form.Label>
            <Form.Control value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Infrastructure" autoFocus />
          </div>
          <div className="mb-3">
            <UniversalSearchableDropdown
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="Select portfolio manager..."
              emptyPlaceholder="Type to search employees..."
              label="Portfolio Manager"
              showIcon={false}
              fetchOptions={fetchEmployees}
              initialOption={initialOpt}
              valueKey="employee_id"
              labelKey={(e) => `${e.employee_full_name} (${e.employee_id})`}
            />
          </div>
          <Row className="g-3">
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
            <Col md={3}>
              <Form.Label>Start Date</Form.Label>
              <Form.Control type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </Col>
            <Col md={3}>
              <Form.Label>End Date</Form.Label>
              <Form.Control type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </Col>
          </Row>
          <div className="mt-3">
            <Form.Label>Description</Form.Label>
            <Form.Control as="textarea" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save Changes' : 'Create Portfolio'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreatePortfolioModal
