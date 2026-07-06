'use client'

import { useEffect, useState, useCallback } from 'react'
import { Modal, Form, Button, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { lineApi } from '../../utils/budgetApi'

export default function LoadResourceCostsModal({
  show,
  onHide,
  companyId,
  projectCode,
  onConfirm,
  loading,
}) {
  const [scheduleId, setScheduleId] = useState('')

  // Fetch utilities from lineApi.utils
  const fetchUtils = useCallback(async (...args) => {
    const [cId, pCode] = args
    return lineApi.utils({
      company_id: cId,
      project_code: pCode || '',
    })
  }, [])

  const {
    project_schedule = [],
  } = useModuleUtils(
    fetchUtils,
    {
      project_schedule: { default: [], deps: [companyId, projectCode] },
    },
    { companyId, skipMount: true }
  )

  const scheduleOptions = useOpt(project_schedule, 'id', 'title')

  useEffect(() => {
    if (show) {
      setScheduleId('')
    }
  }, [show])

  const submit = (e) => {
    e.preventDefault()
    onConfirm({ schedule: scheduleId || null })
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Load Resource Costs</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <UniversalSearchableDropdown
              options={scheduleOptions}
              value={scheduleId}
              label="Project Schedule (Optional)"
              onChange={(e) => setScheduleId(e.target.value)}
              placeholder="Select Project Schedule (All)"
              showIcon={false}
            />
            <Form.Text className="text-muted fs-11 mt-1 d-block">
              Select a specific project schedule to load its resource costs, or leave empty to load all.
            </Form.Text>
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={loading}>
            {loading ? (
              <>
                <Spinner size="sm" className="me-2" />
                Loading…
              </>
            ) : (
              'Load'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
