'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useModal } from '@/hooks/useModalView'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import useActionConfirm from '@/hooks/useActionConfirm'
import { showToast } from '@/utils/toast'
import { issueApi } from '../../utils/riskApi'
import IssueModal from '../modals/IssueModal'
import useIssueTableConfig from '../../hooks/useIssueTableConfig'

export default function IssuesTab({ projectCode, can }) {
  const [selected, setSelected] = useState(null)
  const modal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const [historyModalState, setHistoryModalState] = useState({
    open: false,
    fetchData: null,
    modelName: '',
    isModel: false,
  })

  const openHistory = useCallback((fetchData, modelName, isModel = false) => {
    setHistoryModalState({
      open: true,
      fetchData,
      modelName,
      isModel,
    })
  }, [])

  const {
    pageNo: page,
    pageSize,
    patchUrl,
  } = useModuleFilters({
    filterKeys: [],
    defaultPageSize: 20,
  })

  const fetchIssues = useCallback(
    (cId, size, pageNum) => {
      return issueApi.list(projectCode, {
        page: pageNum,
        page_size: size,
      })
    },
    [projectCode]
  )

  const {
    dataList: rows,
    pagination,
    loading,
    fetchList,
  } = useFetchList(fetchIssues)

  const loadIssues = useCallback(() => {
    if (projectCode) {
      fetchList(projectCode, page, pageSize)
    }
  }, [fetchList, projectCode, page, pageSize])

  useEffect(() => {
    loadIssues()
  }, [loadIssues])

  const { columns, actions } = useIssueTableConfig({
    can,
    onEdit: (r) => {
      setSelected(r)
      modal.show()
    },
    onDelete: (r) => {
      triggerConfirm({
        actionName: 'Delete',
        message: `Are you sure you want to permanently delete issue "${r.title || r.risk_ref}"?`,
        variant: 'danger',
        onConfirm: async () => {
          try {
            await issueApi.remove(r.id)
            showToast('Issue deleted.', 'success')
            loadIssues()
          } catch (err) {
            showToast(err.message || 'Failed to delete issue.', 'danger')
          }
        },
      })
    },
    onHistory: (r) => openHistory(() => issueApi.getHistory(r.id), `Issue: ${r.title}`, false),
  })

  const headerActions = useMemo(() => (
    <div className="d-flex align-items-center gap-2">
      {can.create && (
        <AppButton
          variant="primary"
          size="sm"
          icon="solar:add-circle-broken"
          onClick={() => {
            setSelected(null)
            modal.show()
          }}
        >
          New Issue
        </AppButton>
      )}
      <ModelHistoryButton
        show={can.auditViewModel}
        onClick={() => openHistory(() => issueApi.getModelHistory(), 'Issue Model History', true)}
      />
    </div>
  ), [can.create, can.auditViewModel, modal, openHistory])

  return (
    <>
      <SmartTableSection
        title="Issues List"
        titleBadge={pagination.totalRecords || 0}
        headerActions={headerActions}
        hideSubHeader={true}
        data={rows}
        columns={columns}
        actions={actions}
        pagination={pagination}
        tableLoading={loading}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={projectCode}
        emptyText="No issues logged."
      />

      <IssueModal
        show={modal.open}
        onHide={modal.hide}
        projectCode={projectCode}
        record={selected}
        onSuccess={loadIssues}
      />

      {historyModalState.isModel ? (
        <HistoryViewModal
          show={historyModalState.open}
          onHide={() => setHistoryModalState({ open: false, fetchData: null, modelName: '', isModel: false })}
          fetchData={historyModalState.fetchData}
          modelName={historyModalState.modelName}
        />
      ) : (
        <RecordHistoryModal
          show={historyModalState.open}
          onHide={() => setHistoryModalState({ open: false, fetchData: null, modelName: '', isModel: false })}
          fetchData={historyModalState.fetchData}
          modelName={historyModalState.modelName}
        />
      )}

      <ActionConfirmModal {...confirmModalProps} />
    </>
  )
}

