'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import { useSkillTableConfig } from '../hooks/useSkillTableConfig'
import { skillApi } from '../utils/resourceApi'
import SkillModal from './modals/SkillModal'
import SkillDetailsModal from './modals/SkillDetailsModal'

const PAGE_SIZE = 10

const SkillsTab = ({ companyId, can }) => {
  const { can: moduleCan } = useModulePermissions('resource-skill')
  const activeCan = useMemo(() => ({ ...moduleCan, ...can }), [moduleCan, can])

  const [detail, setDetail] = useState(null)

  // 1. Fetch Paginated List
  const {
    dataList: skills,
    pagination,
    loading: tableLoading,
    fetchList: fetchSkills,
  } = useFetchList(
    (compId, size, pageNum, activeFilters) => {
      return skillApi.list(compId, {
        page: pageNum,
        page_size: size,
        search: activeFilters.search || undefined,
      })
    },
    {
      errorMessage: 'Failed to fetch skills.',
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
      fetchSkills(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchSkills])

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
      fetchSkills(companyId, pageNo, pageSize, activeFilters)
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

  if (!activeCan.view) return <AccessDeniedView />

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
        companyId={companyId}
        record={recordActions.selectedRecord}
        onSuccess={() => fetchSkills(companyId, pageNo, pageSize, activeFilters)}
      />

      {/* Global Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </>
  )
}

export default SkillsTab
