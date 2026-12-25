'use client'

import { useCallback, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useQuery } from '@tanstack/react-query'
import {
  ActionConfirmModal,
  AppButton,
  ModelHistoryButton,
  SmartTableSection,
  showToast,
  useModal,
  useWorkspaceList,
  useWorkspaceScope,
  ModuleActionModals,
  useRecordActions,
} from '@/core'
import { useTeamTableConfig } from '../hooks/useTeamTableConfig'
import { teamApi } from '../utils/resourceApi'
import useOpt from '@/hooks/useOpt'
import TeamDetailsModal from './modals/TeamDetailsModal'
import AddMemberModal from './modals/AddMemberModal'
import TeamModal from './modals/TeamModal'

const PAGE_SIZE = 10

const TeamsTab = () => {
  const { companyId, can: activeCan } = useWorkspaceScope()

  const [detail, setDetail] = useState(null)

  const [removingMember, setRemovingMember] = useState(false)
  const [memberToRemove, setMemberToRemove] = useState(null)

  const {
    rows: teams,
    pagination,
    loading: tableLoading,
    reload: reloadTeams,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
  } = useWorkspaceList({
    queryKey: ['pf-teams', companyId],
    queryFn: ({ page, pageSize: size, search }) =>
      teamApi.list(companyId, {
        page,
        page_size: size,
        search: search || undefined,
      }),
    enabled: Boolean(companyId),
    defaultPageSize: PAGE_SIZE,
    errorMessage: 'Failed to fetch teams.',
  })

  const { data: utilsData = null } = useQuery({
    queryKey: ['pf-teams-utils', companyId],
    queryFn: async () => {
      const d = await teamApi.utils(companyId)
      return d?.data || d
    },
    enabled: Boolean(companyId),
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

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
    historyApiFn: teamApi.history,
    modelHistoryApiFn: teamApi.modelHistory,
    onDeleteSuccess: () => {
      setDetail(null)
      detailsModal.hide()
      membersModal.hide()
      reloadTeams()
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

  const openAddMember = useCallback(async (t) => {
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
    onAddMember: openAddMember,
    onEdit: (row) => {
      recordActions.setSelectedRecord(row)
      editModal.show()
    },
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })


  const confirmRemoveMember = async () => {
    if (!memberToRemove) return
    setRemovingMember(true)
    try {
      await teamApi.removeMember(detail.id, memberToRemove.id)
      showToast('Member removed.', 'success')
      setMemberToRemove(null)
      await loadDetail(detail.id)
      reloadTeams()
    } catch (err) {
      showToast(err.message || 'Failed to remove member.', 'danger')
    } finally {
      setRemovingMember(false)
    }
  }

  return (
    <Row>
      <Col lg={12}>
        <div className="d-flex justify-content-end mb-2 gap-2">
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

          {activeCan.auditViewModel && (
            <ModelHistoryButton
              show={activeCan.auditViewModel}
              onClick={recordActions.modelHistoryModal.show}
              disabled={!companyId || tableLoading}
            />
          )}
        </div>

        <SmartTableSection
          title="Teams List"
          data={teams}
          columns={columns}
          actions={actions}
          can={activeCan}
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

      <TeamDetailsModal
        show={detailsModal.open}
        onHide={() => {
          setDetail(null)
          recordActions.setSelectedRecord(null)
          detailsModal.hide()
        }}
        detail={detail}
        activeCan={activeCan}
        onAddMemberClick={() => {
          detailsModal.hide()
          membersModal.show()
        }}
        onRemoveMemberClick={(m) => setMemberToRemove(m)}
      />

      <AddMemberModal
        show={membersModal.open}
        onHide={() => {
          setDetail(null)
          recordActions.setSelectedRecord(null)
          membersModal.hide()
        }}
        detail={detail}
        resourceOptions={resourceOptions}
        onSuccess={() => reloadTeams()}
      />

      <TeamModal
        show={editModal.open}
        onHide={() => {
          editModal.hide()
          recordActions.setSelectedRecord(null)
        }}
        record={recordActions.selectedRecord}
        onSuccess={() => reloadTeams()}
        employeeOptions={employeeOptions}
        departmentOptions={departmentOptions}
      />

      <ActionConfirmModal
        show={Boolean(memberToRemove)}
        onHide={() => setMemberToRemove(null)}
        onConfirm={confirmRemoveMember}
        actionName="Remove"
        actionTimeName="Removing..."
        variant="danger"
        icon="solar:trash-bin-minimalistic-broken"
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

export default TeamsTab
