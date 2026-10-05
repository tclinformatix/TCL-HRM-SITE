'use client'

import { useEffect, useState } from 'react'
import { Alert, Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { guideAnchor } from '@/guidance/anchor';

/**
 * Move every direct report of one manager to another -- the leaver workflow.
 *
 * The reporting lines are rewritten rather than recreated, so the record ids
 * that existing leave and loan approvals were raised against stay valid.
 */
const ReassignManagerModal = ({
  show,
  onHide,
  onSubmit,
  submitting = false,
  apiError = null,
  presetFromManagerId = '',
  managerField,
}) => {
  const [fromManager, setFromManager] = useState('')
  const [toManager, setToManager] = useState('')
  const [leaveUnassigned, setLeaveUnassigned] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!show) return
    setFromManager(presetFromManagerId || '')
    setToManager('')
    setLeaveUnassigned(false)
    setErrors({})
  }, [show, presetFromManagerId])

  const handleSubmit = () => {
    const next = {}
    if (!fromManager) next.fromManager = 'Select the manager whose reports are moving.'
    if (!leaveUnassigned && !toManager) next.toManager = 'Select the new manager, or choose to leave the reports unassigned.'
    if (!leaveUnassigned && toManager && toManager === fromManager) {
      next.toManager = 'The new manager must be different from the current one.'
    }
    setErrors(next)
    if (Object.keys(next).length) return

    onSubmit({
      from_manager_id: fromManager,
      to_manager_id: leaveUnassigned ? null : toManager,
    })
  }

  return (
    <AppModal
      guideId="employee-hierarchy.reassign"
      show={show}
      onHide={onHide}
      title="Reassign Direct Reports"
      size="lg"
      onSubmit={handleSubmit}
      submitLabel="Reassign"
      submitting={submitting}
      submitIcon="solar:transfer-horizontal-broken"
    >
      {apiError && (
        <Alert variant="danger" className="d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="flex-shrink-0 mt-1" />
          <span>{apiError}</span>
        </Alert>
      )}

      <Alert variant="light" className="border d-flex gap-2 fs-13">
        <IconifyIcon icon="solar:info-circle-broken" className="text-info flex-shrink-0 mt-1" />
        <span>
          Only <strong>direct</strong> reports move. Anyone reporting to them keeps
          their existing manager, so the shape of the team below is preserved.
        </span>
      </Alert>

      <Row className="g-3">
        <Col md={6} {...guideAnchor('employee-hierarchy.reassign.field.current_manager')}>
          <Form.Label>
            Current Manager <span className="text-danger">*</span>
          </Form.Label>
          <UniversalSearchableDropdown
            options={managerField?.options || []}
            value={fromManager}
            onChange={(e) => setFromManager(e?.target?.value ?? '')}
            placeholder="Select the departing manager"
            name="from_manager"
            labelKey="label"
            valueKey="value"
            isInvalid={!!errors.fromManager}
            serverSearch
            fetchOptions={managerField?.fetchOptions}
            hasMore={managerField?.hasMore}
            nextUrl={managerField?.nextUrl}
          />
          {errors.fromManager && (
            <div className="text-danger mt-1 small fw-semibold">{errors.fromManager}</div>
          )}
        </Col>

        <Col md={6} {...guideAnchor('employee-hierarchy.reassign.field.new_manager')}>
          <Form.Label>
            New Manager {!leaveUnassigned && <span className="text-danger">*</span>}
          </Form.Label>
          <UniversalSearchableDropdown
            options={managerField?.options || []}
            value={toManager}
            onChange={(e) => setToManager(e?.target?.value ?? '')}
            placeholder="Select the new manager"
            name="to_manager"
            labelKey="label"
            valueKey="value"
            disabled={leaveUnassigned}
            isInvalid={!!errors.toManager}
            serverSearch
            fetchOptions={managerField?.fetchOptions}
            hasMore={managerField?.hasMore}
            nextUrl={managerField?.nextUrl}
          />
          {errors.toManager && (
            <div className="text-danger mt-1 small fw-semibold">{errors.toManager}</div>
          )}
        </Col>

        <Col xs={12} {...guideAnchor('employee-hierarchy.reassign.field.leave_unassigned')}>
          <Form.Check
            type="switch"
            id="reassign-leave-unassigned"
            label="Leave the reports with no manager for now"
            checked={leaveUnassigned}
            onChange={(e) => setLeaveUnassigned(e.target.checked)}
          />
          {leaveUnassigned && (
            <Form.Text className="text-warning fs-12">
              Their leave and loan requests will have no line-manager approver until a
              new manager is assigned.
            </Form.Text>
          )}
        </Col>
      </Row>
    </AppModal>
  )
}

export default ReassignManagerModal
