'use client'

import { useEffect, useState } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'
import useOpt from '@/hooks/useOpt'
import { assumptionApi, constraintApi } from '../../utils/riskApi'

export default function ScopedLogModal({
  show,
  onHide,
  kind,
  projectCode,
  onSuccess,
}) {
  const isAssumption = kind === 'assumption'
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [utilsData, setUtilsData] = useState(null)
  const [utilsLoading, setUtilsLoading] = useState(false)

  useEffect(() => {
    if (show) {
      setForm(
        isAssumption
          ? { statement: '', validity: '', impact_if_false: '', status: '', level: '' }
          : { constraint_type: '', description: '', severity: '', status: '', level: '' }
      )

      setUtilsLoading(true)
      const api = isAssumption ? assumptionApi : constraintApi
      api
        .utils()
        .then((res) => {
          setUtilsData(res)
          if (res) {
            const companies = res.companies || []
            const firstCompanyId = companies[0]?.id || ''
            
            // Map keys dynamically if API returned options exist
            const validityDefault = res.validity ? Object.keys(res.validity)[0] : ''
            const statusDefault = res.status ? Object.keys(res.status)[0] : ''
            const levelDefault = res.level ? Object.keys(res.level)[0] : ''
            const typeDefault = res.constraint_types || res.constraint_type ? Object.keys(res.constraint_types || res.constraint_type)[0] : ''
            const severityDefault = res.severity || res.severities ? Object.keys(res.severity || res.severities)[0] : ''

            setForm((prev) => ({
              ...prev,
              company: prev.company || firstCompanyId,
              validity: prev.validity || validityDefault,
              status: prev.status || statusDefault,
              level: prev.level || levelDefault,
              constraint_type: prev.constraint_type || typeDefault,
              severity: prev.severity || severityDefault,
            }))
          }
        })
        .catch(() => {
          /* Fall back to standard defaults if utils fail or are not implemented */
        })
        .finally(() => {
          setUtilsLoading(false)
        })
    } else {
      setUtilsData(null)
    }
  }, [show, isAssumption])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  // Convert options with useOpt
  const companyOptions = useOpt(utilsData?.companies, 'id', 'company_name')
  const levelOptions = useOpt(utilsData?.level)
  const validityOptions = useOpt(utilsData?.validity)
  const statusOptions = useOpt(utilsData?.status)
  const constraintTypeOptions = useOpt(utilsData?.constraint_types || utilsData?.constraint_type)
  const severityOptions = useOpt(utilsData?.severity || utilsData?.severities)

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const api = isAssumption ? assumptionApi : constraintApi
      
      const payload = {
        level: form.level || 'project',
        project: projectCode,
        ...form,
      }
      
      if (!payload.company) {
        delete payload.company
      }

      await api.create(payload)
      showToast(`${isAssumption ? 'Assumption' : 'Constraint'} added.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          Add {isAssumption ? 'Assumption' : 'Constraint'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {isAssumption ? (
            <Row className="g-3">
              <Col md={12}>
                <Form.Label>Statement</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.statement || ''}
                  onChange={(e) => set('statement', e.target.value)}
                  autoFocus
                />
              </Col>
              {companyOptions.length > 0 && (
                <Col md={6}>
                  <UniversalSearchableDropdown
                    options={companyOptions}
                    value={form.company || ''}
                    label="Company"
                    onChange={(e) => set('company', e.target.value)}
                    showIcon={false}
                    hidePlaceholderOption
                  />
                </Col>
              )}
              <Col md={companyOptions.length > 0 ? 6 : 12}>
                <UniversalSearchableDropdown
                  options={levelOptions}
                  value={form.level || 'project'}
                  label="Level"
                  onChange={(e) => set('level', e.target.value)}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>
              <Col md={6}>
                <UniversalSearchableDropdown
                  options={validityOptions}
                  value={form.validity || 'pending'}
                  label="Validity"
                  onChange={(e) => set('validity', e.target.value)}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>
              <Col md={6}>
                <UniversalSearchableDropdown
                  options={statusOptions}
                  value={form.status || 'open'}
                  label="Status"
                  onChange={(e) => set('status', e.target.value)}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>
              <Col md={12}>
                <Form.Label>Impact if false</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.impact_if_false || ''}
                  onChange={(e) => set('impact_if_false', e.target.value)}
                />
              </Col>
            </Row>
          ) : (
            <Row className="g-3">
              <Col md={6}>
                <UniversalSearchableDropdown
                  options={constraintTypeOptions}
                  value={form.constraint_type || 'time'}
                  label="Type"
                  onChange={(e) => set('constraint_type', e.target.value)}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>
              <Col md={6}>
                <UniversalSearchableDropdown
                  options={severityOptions}
                  value={form.severity || 'medium'}
                  label="Severity"
                  onChange={(e) => set('severity', e.target.value)}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>
              {companyOptions.length > 0 && (
                <Col md={6}>
                  <UniversalSearchableDropdown
                    options={companyOptions}
                    value={form.company || ''}
                    label="Company"
                    onChange={(e) => set('company', e.target.value)}
                    showIcon={false}
                    hidePlaceholderOption
                  />
                </Col>
              )}
              {companyOptions.length > 0 && (
                <Col md={6}>
                  <UniversalSearchableDropdown
                    options={statusOptions}
                    value={form.status || 'active'}
                    label="Status"
                    onChange={(e) => set('status', e.target.value)}
                    showIcon={false}
                    hidePlaceholderOption
                  />
                </Col>
              )}
              <Col md={12}>
                <Form.Label>Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.description || ''}
                  onChange={(e) => set('description', e.target.value)}
                  autoFocus
                />
              </Col>
            </Row>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" onClick={onHide} disabled={submitting || utilsLoading}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" loading={submitting} disabled={utilsLoading}>
            Add
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
