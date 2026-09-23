'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState, useMemo } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { portfolioApi, programApi } from '../../../utils/structureApi'

/**
 * Reusable modal for creating/editing Portfolios and Programs.
 * @param {'portfolio' | 'program'} type
 */
const StructureModal = ({
  show,
  onHide,
  companyId,
  type = 'portfolio',
  record = null,
  portfolioOptions = [],
  defaultPortfolio = '',
  onSuccess = () => {},
}) => {
  const isPortfolio = type === 'portfolio'
  const isEdit = Boolean(record)

  // Common fields
  const [name, setName] = useState('')
  const [manager, setManager] = useState('') // owner for portfolio, manager for program
  const [status, setStatus] = useState('draft')

  // Portfolio-specific fields
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [description, setDescription] = useState('')

  // Program-specific fields
  const [portfolio, setPortfolio] = useState('')
  const [strategicIntent, setStrategicIntent] = useState('')

  const [submitting, setSubmitting] = useState(false)

  const {
    status: statusData = {},
    initLoading: utilsLoading,
    fetchEmployees,
    fetchPortfolios,
  } = useModuleUtils(
    isPortfolio ? portfolioApi.utils : programApi.utils,
    {
      status: { default: {}, deps: [show, 'static'] },
      employees: {
        default: {},
        deps: [show, companyId],
        paginated: true,
      },
      portfolios: {
        default: {},
        deps: [show && !isPortfolio, companyId],
        paginated: true,
        singularKey: 'portfolio',
        searchParam: 'portfolio_search',
      },
    },
    { skipMount: true, companyId, useParamsObject: true }
  )

  const statusOptions = useOpt(statusData)



  useEffect(() => {
    if (!show) return
    setName(record?.name || '')
    setStatus(record?.status || 'draft')

    if (isPortfolio) {
      setManager(record?.owner || '')
      setStartDate(record?.start_date || '')
      setEndDate(record?.end_date || '')
      setDescription(record?.description || '')
    } else {
      setManager(record?.manager || '')
      setPortfolio(record?.portfolio ? String(record.portfolio) : (defaultPortfolio ? String(defaultPortfolio) : ''))
      setStrategicIntent(record?.strategic_intent || '')
    }
  }, [show, record, isPortfolio, defaultPortfolio])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return showToast('Name is required.', 'danger')
    // Portfolio.owner and Program.manager are both non-null FKs, so submitting
    // without one 400s on the serializer. Say so here rather than letting the
    // request fail on a field the form presented as optional.
    if (!manager) {
      return showToast(
        isPortfolio ? 'Portfolio Manager is required.' : 'Program Manager is required.', 'danger')
    }
    setSubmitting(true)

    try {
      let res
      if (isPortfolio) {
        const body = {
          name: name.trim(),
          owner: manager,
          status,
          start_date: startDate || null,
          end_date: endDate || null,
          description,
        }
        if (isEdit) {
          res = await portfolioApi.update(record.id, body)
        } else {
          res = await portfolioApi.create({ company: companyId, ...body })
        }
      } else {
        const body = {
          name: name.trim(),
          portfolio: portfolio || null,
          status,
          strategic_intent: strategicIntent,
          manager: manager,
        }
        if (isEdit) {
          res = await programApi.update(record.id, body)
        } else {
          res = await programApi.create({ company: companyId, ...body })
        }
      }

      const entityName = isPortfolio ? 'Portfolio' : 'Program'
      showToast(`${entityName} ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      const entityName = isPortfolio ? 'portfolio' : 'program'
      showToast(err.message || `Failed to save ${entityName}.`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const modalTitle = isEdit
    ? `Edit ${isPortfolio ? 'Portfolio' : 'Program'}`
    : `Create ${isPortfolio ? 'Portfolio' : 'Program'}`

  const iconName = isPortfolio ? 'solar:folder-with-files-broken' : 'solar:folder-broken'

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon={iconName} />
          {modalTitle}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <div className="mb-3">
            <Form.Label>Name <span className="text-danger">*</span></Form.Label>
            <Form.Control value={name} onChange={(e) => setName(e.target.value)} placeholder={isPortfolio ? "e.g. Infrastructure" : "e.g. Bridges 2026"} autoFocus />
          </div>
          <div className="mb-3">
            <UniversalSearchableDropdown
              value={manager}
              onChange={(e) => setManager(e.target.value)}
              placeholder={isPortfolio ? "Select portfolio manager..." : "Select program manager..."}
              emptyPlaceholder="Type to search employees..."
              label={isPortfolio ? "Portfolio Manager" : "Program Manager"}
              required
              showIcon={false}
              fetchOptions={fetchEmployees}
              initialLabel={isPortfolio ? record?.owner_name : record?.manager_name}
              valueKey="employee_id"
              labelKey="{employee_full_name} ({employee_id})"
            />
          </div>

          {isPortfolio ? (
            <Row className="g-3">
              <Col md={12}>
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
              <Col md={6}>
                <Form.Label>Start Date</Form.Label>
                <UniversalDatePicker type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </Col>
              <Col md={6}>
                <Form.Label>End Date</Form.Label>
                <UniversalDatePicker type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </Col>
            </Row>
          ) : (
            <Row className="g-3">
              <Col md={6}>
                <UniversalSearchableDropdown
                  fetchOptions={fetchPortfolios}
                  initialLabel={record?.portfolio_name || portfolioOptions.find(o => String(o.value) === String(portfolio))?.label}
                  value={portfolio}
                  label="Portfolio"
                  onChange={(e) => setPortfolio(e.target.value)}
                  placeholder="Unassigned"
                  showIcon={false}
                  valueKey="id"
                  labelKey="{name} ({code})"
                />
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
          )}

          <div className="mt-3">
            <Form.Label>{isPortfolio ? 'Description' : 'Strategic Intent'}</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={isPortfolio ? description : strategicIntent}
              onChange={(e) => isPortfolio ? setDescription(e.target.value) : setStrategicIntent(e.target.value)}
            />
          </div>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          cancelVariant="light"
          submitLabel={isEdit ? 'Save Changes' : (isPortfolio ? 'Create Portfolio' : 'Create Program')}
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default StructureModal
