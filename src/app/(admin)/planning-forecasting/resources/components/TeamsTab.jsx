'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Modal, Row } from 'react-bootstrap'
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
import { teamApi, resourceApi } from '../utils/resourceApi'

const PAGE_SIZE = 10

const TeamsTab = ({ companyId, can }) => {
  const { can: moduleCan } = useModulePermissions('resource-planning')
  const activeCan = useMemo(() => ({ ...moduleCan, ...can }), [moduleCan, can])

  const [detail, setDetail] = useState(null)
  const [resourceOptions, setResourceOptions] = useState([])
  const memberModal = useModal()
  const [memberResource, setMemberResource] = useState('')
  const [addingMember, setAddingMember] = useState(false)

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

  // Load resource options for member assignment
  useEffect(() => {
    if (companyId) {
      resourceApi.list(companyId)
        .then((d) =>
          setResourceOptions(
            (d?.results || []).map((r) => ({
              value: String(r.id),
              label: `${r.name}${r.code ? ` (${r.code})` : ''}`,
            }))
          )
        )
        .catch(() => {})
    }
  }, [companyId])

  const editModal = useModal()

  // 4. Row/Model Actions
  const recordActions = useRecordActions({
    modelName: 'Team',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: teamApi.remove,
    onDeleteSuccess: () => {
      setDetail(null)
      fetchTeams(companyId, pageNo, pageSize, activeFilters)
    },
  })

  const openDetail = useCallback(async (t) => {
    recordActions.setSelectedRecord(t)
    try {
      const d = await teamApi.get(t.id)
      setDetail(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Failed to load team details.', 'danger')
    }
  }, [recordActions])

  // 5. Config for TableColumns and RowActions
  const { columns, actions, searchPlaceholder } = useTeamTableConfig({
    can: activeCan,
    onOpen: openDetail,
    onEdit: (row) => {
      recordActions.setSelectedRecord(row)
      editModal.show()
    },
    onDelete: recordActions.deleteConfirmModal.show,
  })

  const addMember = async (e) => {
    e.preventDefault()
    if (!memberResource) return showToast('Select a resource.', 'danger')
    setAddingMember(true)
    try {
      await teamApi.addMember(detail.id, { resource: memberResource })
      showToast('Member added.', 'success')
      setMemberResource('')
      memberModal.hide()
      openDetail(detail)
    } catch (err) {
      showToast(err.message || 'Failed to add member.', 'danger')
    } finally {
      setAddingMember(false)
    }
  }

  const removeMember = async (m) => {
    try {
      await teamApi.removeMember(detail.id, m.id)
      showToast('Member removed.', 'success')
      openDetail(detail)
    } catch (err) {
      showToast(err.message || 'Failed to remove member.', 'danger')
    }
  }

  const members = detail?.members || []

  return (
    <Row>
      <Col lg={detail ? 7 : 12}>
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
          onRowClick={openDetail}
          emptyText="No Teams Found."
          selectCompanyText="Select A Company To Load Teams."
        />
      </Col>

      {detail && (
        <Col lg={5}>
          <Card className="border">
            <CardBody>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:users-group-rounded-broken" className="text-primary" />
                  {detail.name} · Members
                </h6>
                <div className="d-flex gap-1">
                  {activeCan.update && (
                    <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={memberModal.show}>
                      Add
                    </AppButton>
                  )}
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:close-circle-broken"
                    onClick={() => {
                      setDetail(null)
                      recordActions.setSelectedRecord(null)
                    }}
                    title="Close"
                  />
                </div>
              </div>
              {members.length === 0 ? (
                <span className="text-muted small">No members.</span>
              ) : (
                <div className="d-flex flex-column gap-1">
                  {members.map((m) => (
                    <div key={m.id} className="d-flex justify-content-between align-items-center border rounded px-2 py-1">
                      <div>
                        <span className="fw-medium fs-13">{m.resource_name || m.resource}</span>
                        {m.resource_type && (
                          <Badge bg="light" className="text-dark border ms-2 text-capitalize">
                            {m.resource_type}
                          </Badge>
                        )}
                      </div>
                      {activeCan.update && (
                        <AppButton
                          variant="soft-danger"
                          size="sm"
                          icon="solar:trash-bin-trash-broken"
                          onClick={() => removeMember(m)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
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
      />

      <Modal show={memberModal.open} onHide={memberModal.hide} centered backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title className="fs-16 fw-semibold text-primary">Add Team Member</Modal.Title>
        </Modal.Header>
        <Form onSubmit={addMember}>
          <Modal.Body>
            <UniversalSearchableDropdown
              options={resourceOptions}
              value={memberResource}
              label="Resource"
              onChange={(e) => setMemberResource(e.target.value)}
              placeholder="Select resource"
              required
              showIcon={false}
            />
          </Modal.Body>
          <Modal.Footer className="bg-light py-2">
            <AppButton variant="light" onClick={memberModal.hide} disabled={addingMember}>
              Cancel
            </AppButton>
            <AppButton variant="primary" type="submit" loading={addingMember}>
              Add
            </AppButton>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Global Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </Row>
  )
}

const TeamModal = ({ show, onHide, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        name: record?.name || '',
        code: record?.code || '',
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
