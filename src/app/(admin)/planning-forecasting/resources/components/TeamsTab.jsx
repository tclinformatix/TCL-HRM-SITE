'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Col, Form, Modal, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import { useTeamTableConfig } from '../hooks/useTeamTableConfig'
import { teamApi } from '../utils/resourceApi'
import useOpt from '@/hooks/useOpt'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

const PAGE_SIZE = 10

const TeamsTab = ({ companyId, can }) => {
  const { can: moduleCan } = useModulePermissions('resource-planning')
  const activeCan = useMemo(() => ({ ...moduleCan, ...can }), [moduleCan, can])

  const [detail, setDetail] = useState(null)
  const [addingMember, setAddingMember] = useState(false)
  const [removingMember, setRemovingMember] = useState(false)
  const [memberToRemove, setMemberToRemove] = useState(null)

  const [memberForm, setMemberForm] = useState({
    resource: '',
    role_in_team: '',
    allocation_default: '100',
    active_from: '',
    active_to: '',
  })

  const [utilsData, setUtilsData] = useState(null)

  // 1. Fetch Paginated List
  const {
    dataList: teams,
    pagination,
    loading: tableLoading,
    fetchList: fetchTeams,
  } = useFetchList(
    (compId, size, pageNum, activeFilters) => {
      return teamApi.list(compId, {
        page: pageNum,
        page_size: size,
        search: activeFilters.search || undefined,
      })
    },
    {
      errorMessage: 'Failed to fetch teams.',
    }
  )

  // 2. Sync Filters and Pagination with URL
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: [],
    urlCompanyKey: 'company_id',
    defaultPageSize: PAGE_SIZE,
  })

  // 3. Fetch list when parameters change
  useEffect(() => {
    if (companyId) {
      fetchTeams(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchTeams])

  // Load utils data
  useEffect(() => {
    if (companyId) {
      teamApi.utils(companyId)
        .then((d) => setUtilsData(d?.data || d))
        .catch(() => {})
    }
  }, [companyId])

  const employeeOptions = useOpt(utilsData?.employees, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)
  const departmentOptions = useOpt(utilsData?.department, 'employee_department_id', 'employee_department_name')
  const resourceOptions = useOpt(utilsData?.resource, 'id', (r) => `${r.name}${r.code ? ` (${r.code})` : ''}`)

  const editModal = useModal()
  const detailsModal = useModal()
  const membersModal = useModal()

  // 4. Row/Model Actions
  const recordActions = useRecordActions({
    modelName: 'Team',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: teamApi.remove,
    onDeleteSuccess: () => {
      setDetail(null)
      detailsModal.hide()
      membersModal.hide()
      fetchTeams(companyId, pageNo, pageSize, activeFilters)
    },
  })

  const loadDetail = useCallback(async (id) => {
    try {
      const d = await teamApi.get(id)
      const data = d?.data || d
      setDetail(data)
      return data
    } catch (err) {
      showToast(err.message || 'Failed to load team details.', 'danger')
      throw err
    }
  }, [])

  const openDetails = useCallback(async (t) => {
    recordActions.setSelectedRecord(t)
    try {
      await loadDetail(t.id)
      detailsModal.show()
    } catch (err) {
      // handled
    }
  }, [recordActions, loadDetail, detailsModal])

  const openMembers = useCallback(async (t) => {
    recordActions.setSelectedRecord(t)
    try {
      await loadDetail(t.id)
      membersModal.show()
    } catch (err) {
      // handled
    }
  }, [recordActions, loadDetail, membersModal])

  // 5. Config for TableColumns and RowActions
  const { columns, actions, searchPlaceholder } = useTeamTableConfig({
    can: activeCan,
    onView: openDetails,
    onMembers: openMembers,
    onEdit: (row) => {
      recordActions.setSelectedRecord(row)
      editModal.show()
    },
    onDelete: recordActions.deleteConfirmModal.show,
  })

  const addMember = async (e) => {
    e.preventDefault()
    if (!memberForm.resource) return showToast('Select a resource.', 'danger')
    setAddingMember(true)
    try {
      const payload = {
        resource: memberForm.resource,
        role_in_team: memberForm.role_in_team || null,
        allocation_default: Number(memberForm.allocation_default || 100),
        active_from: memberForm.active_from || null,
        active_to: memberForm.active_to || null,
      }
      await teamApi.addMember(detail.id, payload)
      showToast('Member added.', 'success')
      setMemberForm({
        resource: '',
        role_in_team: '',
        allocation_default: '100',
        active_from: '',
        active_to: '',
      })
      await loadDetail(detail.id)
    } catch (err) {
      showToast(err.message || 'Failed to add member.', 'danger')
    } finally {
      setAddingMember(false)
    }
  }

  const confirmRemoveMember = async () => {
    if (!memberToRemove) return
    setRemovingMember(true)
    try {
      await teamApi.removeMember(detail.id, memberToRemove.id)
      showToast('Member removed.', 'success')
      setMemberToRemove(null)
      await loadDetail(detail.id)
    } catch (err) {
      showToast(err.message || 'Failed to remove member.', 'danger')
    } finally {
      setRemovingMember(false)
    }
  }

  const members = detail?.members || []

  return (
    <Row>
      <Col lg={12}>
        <div className="d-flex justify-content-end mb-2">
          {activeCan.create && (
            <AppButton
              variant="primary"
              size="sm"
              onClick={() => {
                recordActions.setSelectedRecord(null)
                editModal.show()
              }}
              icon="solar:add-circle-broken"
              disabled={!companyId || tableLoading}
            >
              New Team
            </AppButton>
          )}
        </div>

        <SmartTableSection
          data={teams}
          columns={columns}
          actions={actions}
          searchPlaceholder={searchPlaceholder}
          pagination={pagination}
          tableLoading={tableLoading}
          searchText={searchText}
          onSearchChange={setSearchText}
          pageSize={pageSize}
          onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          company={companyId}
          onRowClick={openDetails}
          emptyText="No Teams Found."
          selectCompanyText="Select A Company To Load Teams."
        />
      </Col>

      {/* Team Details Modal */}
      {detail && (
        <Modal
          show={detailsModal.open}
          onHide={() => {
            setDetail(null)
            recordActions.setSelectedRecord(null)
            detailsModal.hide()
          }}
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
              onClick={() => {
                setDetail(null)
                recordActions.setSelectedRecord(null)
                detailsModal.hide()
              }}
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
                  <div className="border-top pt-2 mt-1">
                    <div className="d-flex justify-content-between text-muted fs-11 mb-1">
                      <span>Created At:</span>
                      <span className="font-monospace">
                        {detail.created_at ? new Date(detail.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—'}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between text-muted fs-11">
                      <span>Updated At:</span>
                      <span className="font-monospace">
                        {detail.updated_at ? new Date(detail.updated_at).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </Col>

              {/* Right Column: Members List (Read-only) */}
              <Col md={7}>
                <div className="d-flex justify-content-between align-items-center mb-3 pb-1 border-bottom">
                  <h6 className="fs-14 fw-semibold text-dark mb-0 d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:users-group-rounded-broken" className="text-muted fs-16" />
                    Members
                    <Badge bg="light" className="text-dark border border-light-subtle rounded-pill font-monospace fs-11 ms-1">
                      {members.length}
                    </Badge>
                  </h6>
                </div>

                <div style={{ maxHeight: '310px', overflowY: 'auto' }} className="pe-1">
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
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Col>
            </Row>
          </Modal.Body>
        </Modal>
      )}

      {/* Manage Members Modal */}
      {detail && (
        <Modal
          show={membersModal.open}
          onHide={() => {
            setDetail(null)
            recordActions.setSelectedRecord(null)
            setMemberForm({
              resource: '',
              role_in_team: '',
              allocation_default: '100',
              active_from: '',
              active_to: '',
            })
            membersModal.hide()
          }}
          centered
          backdrop="static"
          size="md"
        >
          <Modal.Header className="d-flex justify-content-between align-items-center">
            <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:users-group-rounded-broken" />
              Manage Members · {detail.name}
            </Modal.Title>
            <AppButton
              variant="soft-secondary"
              size="sm"
              icon="solar:close-circle-broken"
              onClick={() => {
                setDetail(null)
                recordActions.setSelectedRecord(null)
                setMemberForm({
                  resource: '',
                  role_in_team: '',
                  allocation_default: '100',
                  active_from: '',
                  active_to: '',
                })
                membersModal.hide()
              }}
              title="Close"
            />
          </Modal.Header>
          <Modal.Body className="p-3">
            {activeCan.update && (
              <Form onSubmit={addMember} className="border rounded p-3 mb-4 bg-light-subtle">
                <h6 className="fs-13 fw-semibold text-dark mb-3">Add New Member</h6>
                <Row className="g-3">
                  <Col md={12}>
                    <Form.Label className="fs-12 text-muted mb-1">Resource <span className="text-danger">*</span></Form.Label>
                    <UniversalSearchableDropdown
                      options={resourceOptions}
                      value={memberForm.resource}
                      onChange={(e) => setMemberForm(prev => ({ ...prev, resource: e.target.value }))}
                      placeholder="Select resource..."
                      showIcon={false}
                      compact
                    />
                  </Col>
                  <Col md={6}>
                    <Form.Label className="fs-12 text-muted mb-1">Role in Team</Form.Label>
                    <Form.Control
                      size="sm"
                      value={memberForm.role_in_team}
                      onChange={(e) => setMemberForm(prev => ({ ...prev, role_in_team: e.target.value }))}
                      placeholder="e.g. Site Engineer"
                    />
                  </Col>
                  <Col md={6}>
                    <Form.Label className="fs-12 text-muted mb-1">Allocation (%) <span className="text-danger">*</span></Form.Label>
                    <Form.Control
                      size="sm"
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={memberForm.allocation_default}
                      onChange={(e) => setMemberForm(prev => ({ ...prev, allocation_default: e.target.value }))}
                    />
                  </Col>
                  <Col md={6}>
                    <Form.Label className="fs-12 text-muted mb-1">Active From</Form.Label>
                    <Form.Control
                      size="sm"
                      type="date"
                      value={memberForm.active_from}
                      onChange={(e) => setMemberForm(prev => ({ ...prev, active_from: e.target.value }))}
                    />
                  </Col>
                  <Col md={6}>
                    <Form.Label className="fs-12 text-muted mb-1">Active To</Form.Label>
                    <Form.Control
                      size="sm"
                      type="date"
                      value={memberForm.active_to}
                      onChange={(e) => setMemberForm(prev => ({ ...prev, active_to: e.target.value }))}
                    />
                  </Col>
                  <Col md={12} className="d-flex justify-content-end mt-3">
                    <AppButton
                      variant="primary"
                      size="sm"
                      type="submit"
                      icon="solar:add-circle-broken"
                      loading={addingMember}
                      disabled={!memberForm.resource || !memberForm.allocation_default}
                    >
                      Add Member
                    </AppButton>
                  </Col>
                </Row>
              </Form>
            )}

            <div style={{ maxHeight: '250px', overflowY: 'auto' }} className="pe-1">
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
                          onClick={() => setMemberToRemove(m)}
                          title="Remove Member"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Modal.Body>
        </Modal>
      )}

      <TeamModal
        show={editModal.open}
        onHide={() => {
          editModal.hide()
          recordActions.setSelectedRecord(null)
        }}
        companyId={companyId}
        record={recordActions.selectedRecord}
        onSuccess={() => fetchTeams(companyId, pageNo, pageSize, activeFilters)}
        employeeOptions={employeeOptions}
        departmentOptions={departmentOptions}
      />

      <DeleteConfirmModal
        show={Boolean(memberToRemove)}
        onHide={() => setMemberToRemove(null)}
        onConfirm={confirmRemoveMember}
        title="Remove Member"
        message="Are you sure you want to remove this member from the team?"
        itemName={memberToRemove?.resource_name}
        submitting={removingMember}
      />

      {/* Global Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </Row>
  )
}

const TeamModal = ({ show, onHide, companyId, record, onSuccess, employeeOptions, departmentOptions }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        name: record?.name || '',
        code: record?.code || '',
        lead: record?.lead || '',
        department_ref: record?.department_ref || '',
        is_active: record?.is_active ?? true,
      })
    }
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: form.name.trim(),
        code: form.code || undefined,
        lead: form.lead || null,
        department_ref: form.department_ref || null,
        is_active: !!form.is_active,
      }
      if (isEdit) {
        await teamApi.update(record.id, body)
      } else {
        await teamApi.create({ company: companyId, ...body })
      }
      showToast(`Team ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save team.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {isEdit ? 'Edit Team' : 'Create Team'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Name <span className="text-danger">*</span></Form.Label>
              <Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <Form.Label>Code</Form.Label>
              <Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" />
            </Col>
            <Col md={6}>
              <Form.Label>Lead</Form.Label>
              <UniversalSearchableDropdown
                options={employeeOptions}
                value={form.lead}
                onChange={(e) => set('lead', e.target.value)}
                placeholder="Select lead employee..."
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Department</Form.Label>
              <UniversalSearchableDropdown
                options={departmentOptions}
                value={form.department_ref}
                onChange={(e) => set('department_ref', e.target.value)}
                placeholder="Select department..."
                showIcon={false}
              />
            </Col>
            <Col md={12} className="d-flex align-items-end">
              <Form.Check type="switch" id="team-active" label="Active" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" onClick={onHide} disabled={submitting}>Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting}>{isEdit ? 'Save' : 'Create'}</AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default TeamsTab
