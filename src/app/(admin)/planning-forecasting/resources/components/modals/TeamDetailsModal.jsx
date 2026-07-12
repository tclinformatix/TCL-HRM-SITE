'use client'

import { Modal, Row, Col, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'

export default function TeamDetailsModal({
  show,
  onHide,
  detail,
  activeCan,
  onAddMemberClick,
  onRemoveMemberClick,
}) {
  if (!detail) return null

  const members = detail.members || []

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      backdrop="static"
      size="lg"
    >
      <Modal.Header className="d-flex justify-content-between align-items-center">
        <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:document-text-broken" />
          Team Details · {detail.name}
        </Modal.Title>
        <AppButton
          variant="soft-secondary"
          size="sm"
          icon="solar:close-circle-broken"
          onClick={onHide}
          title="Close"
        />
      </Modal.Header>
      <Modal.Body className="p-3">
        <Row className="gy-3 gx-4">
          {/* Left Column: Team Metadata */}
          <Col md={5} className="border-end">
            <h6 className="fs-14 fw-semibold text-dark mb-3 pb-1 border-bottom d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:document-text-broken" className="text-muted fs-16" />
              Team Information
            </h6>
            <div className="d-flex flex-column gap-3">
              <div>
                <span className="text-muted fs-12 mb-1 d-block select-none">Team Name</span>
                <span className="text-dark fw-semibold fs-13">{detail.name || '—'}</span>
              </div>
              <div>
                <span className="text-muted fs-12 mb-1 d-block select-none">Code</span>
                <span className="text-dark fw-semibold fs-13 font-monospace">{detail.code || '—'}</span>
              </div>
              <div>
                <span className="text-muted fs-12 mb-1 d-block select-none">Company</span>
                <span className="text-dark fw-semibold fs-13">{detail.company_name || '—'}</span>
              </div>
              <div>
                <span className="text-muted fs-12 mb-1 d-block select-none">Department</span>
                <span className="text-dark fw-semibold fs-13">{detail.department_name || detail.department_ref || '—'}</span>
              </div>
              <div>
                <span className="text-muted fs-12 mb-1 d-block select-none">Team Lead</span>
                <span className="text-dark fw-semibold fs-13">
                  {detail.lead_name ? (
                    <>
                      {detail.lead_name}
                      {detail.lead && <span className="text-muted font-monospace fs-12 ms-1">({detail.lead})</span>}
                    </>
                  ) : (
                    detail.lead || '—'
                  )}
                </span>
              </div>
              <div>
                <span className="text-muted fs-12 mb-1 d-block select-none">Status</span>
                <Badge bg={detail.is_active ? 'success' : 'secondary'} className="fw-semibold">
                  {detail.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </div>
          </Col>

          {/* Right Column: Members List */}
          <Col md={7}>
            <div className="d-flex justify-content-between align-items-center mb-3 pb-1 border-bottom">
              <h6 className="fs-14 fw-semibold text-dark mb-0 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:users-group-rounded-broken" className="text-muted fs-16" />
                Members
                <Badge bg="light" className="text-dark border border-light-subtle rounded-pill font-monospace fs-11 ms-1">
                  {members.length}
                </Badge>
              </h6>
              {activeCan.update && (
                <AppButton
                  variant="primary"
                  size="sm"
                  icon="solar:user-plus-broken"
                  onClick={onAddMemberClick}
                >
                  Add Member
                </AppButton>
              )}
            </div>

            <div style={{
 maxHeight: '310px',
overflowY: 'auto' 
}} className="pe-1">
              {members.length === 0 ? (
                <div className="text-center py-4 border border-dashed rounded bg-light-subtle">
                  <span className="text-muted small">No members assigned to this team.</span>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {members.map((m) => (
                    <div key={m.id} className="d-flex justify-content-between align-items-center border rounded p-2 bg-light-subtle transition-all">
                      <div className="d-flex flex-column">
                        <span className="fw-semibold fs-13 text-dark">{m.resource_name || m.resource}</span>
                        <div className="d-flex align-items-center gap-2 mt-1">
                          {m.resource_type && (
                            <Badge bg="light" className="text-dark border text-capitalize font-monospace fs-10">
                              {m.resource_type}
                            </Badge>
                          )}
                          {m.role_in_team && (
                            <Badge bg="soft-primary" className="text-primary text-capitalize fs-10">
                              {m.role_in_team}
                            </Badge>
                          )}
                          {m.allocation_default && (
                            <span className="text-muted fs-11">
                              Allocated: <span className="font-monospace fw-semibold">{Number(m.allocation_default).toFixed(0)}%</span>
                            </span>
                          )}
                        </div>
                      </div>
                      {activeCan.update && (
                        <AppButton
                          variant="soft-danger"
                          size="sm"
                          icon="solar:trash-bin-trash-broken"
                          onClick={() => onRemoveMemberClick(m)}
                          title="Remove Member"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Col>
        </Row>
      </Modal.Body>
    </Modal>
  )
}
