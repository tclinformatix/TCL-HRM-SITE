'use client'

import { useCallback, useState } from 'react'
import {
  AppButton,
  ModelHistoryButton,
  SmartTableSection,
  showToast,
  useModal,
  useWorkspaceList,
  useWorkspaceScope,
} from '@/core'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import { useSkillTableConfig } from '../hooks/useSkillTableConfig'
import { skillApi } from '../utils/resourceApi'
import SkillModal from './modals/SkillModal'
import SkillDetailsModal from './modals/SkillDetailsModal'

const PAGE_SIZE = 10

const SkillsTab = () => {
  const { companyId, can: activeCan } = useWorkspaceScope()

  const [detail, setDetail] = useState(null)

  const {
    rows: skills,
    pagination,
    loading: tableLoading,
    reload: reloadSkills,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
  } = useWorkspaceList({
    queryKey: ['pf-skills', companyId],
    queryFn: ({ page, pageSize: size, search }) =>
      skillApi.list(companyId, {
        page,
        page_size: size,
        search: search || undefined,
      }),
    enabled: Boolean(companyId),
    defaultPageSize: PAGE_SIZE,
    errorMessage: 'Failed to fetch skills.',
  })

  const editModal = useModal()
  const detailsModal = useModal()

  // 4. Row/Model Actions
  const recordActions = useRecordActions({
    modelName: 'Skill',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: skillApi.remove,
    historyApiFn: skillApi.history,
    modelHistoryApiFn: skillApi.modelHistory,
    onDeleteSuccess: () => {
      setDetail(null)
      detailsModal.hide()
      reloadSkills()
    },
  })

  const loadDetail = useCallback(async (id) => {
    try {
      const d = await skillApi.get(id)
      const data = d?.data || d
      setDetail(data)
      return data
    } catch (err) {
      showToast(err.message || 'Failed to load skill details.', 'danger')
      throw err
    }
  }, [])

  const openDetails = useCallback(async (s) => {
    recordActions.setSelectedRecord(s)
    try {
      await loadDetail(s.id)
      detailsModal.show()
    } catch (err) {
      // handled
    }
  }, [recordActions, loadDetail, detailsModal])

  // 5. Config for TableColumns and RowActions
  const { columns, actions, searchPlaceholder } = useSkillTableConfig({
    can: activeCan,
    onView: openDetails,
    onEdit: (row) => {
      recordActions.setSelectedRecord(row)
      editModal.show()
    },
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  return (
    <>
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
            New Skill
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
        title="Skills List"
        data={skills}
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
        emptyText="No Skills Found."
        selectCompanyText="Select A Company To Load Skills."
      />

      <SkillDetailsModal
        show={detailsModal.open}
        onHide={() => {
          setDetail(null)
          recordActions.setSelectedRecord(null)
          detailsModal.hide()
        }}
        detail={detail}
      />

      <SkillModal
        show={editModal.open}
        onHide={() => {
          editModal.hide()
          recordActions.setSelectedRecord(null)
        }}
        record={recordActions.selectedRecord}
        onSuccess={() => reloadSkills()}
      />

      {/* Global Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </>
  )
}

export default SkillsTab
