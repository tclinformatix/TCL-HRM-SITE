'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import SmartTableSection from '@/components/table/SmartTableSection'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { showToast } from '@/utils/toast'
import { riskApi } from '../../utils/riskApi'
import RiskModal from '../modals/RiskModal'
import ResponsesModal from '../modals/ResponsesModal'
import useRiskTableConfig from '../../hooks/useRiskTableConfig'
import { useModal } from '@/hooks/useModalView'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import useActionConfirm from '@/hooks/useActionConfirm'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

export default function RegisterTab({
  projectCode,
  can,
  threatTypeOptions,
  responseStrategyOptions,
  riskStatusOptions,
  probabilityLevelOptions,
  impactLevelOptions,
  riskCategoryOptions,
  employeeOptions,
  projectScheduleOptions,
  scheduleTaskOptions,
  setScheduleId,
}) {
  const router = useRouter()
  const [selected, setSelected] = useState(null)
  const editModal = useModal()
  const respModal = useModal()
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

  const fetchRisks = useCallback(
    (cId, size, pageNum) => {
      return riskApi.list(projectCode, {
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
  } = useFetchList(fetchRisks)

  const loadRisks = useCallback(() => {
    if (projectCode) {
      fetchList(projectCode, page, pageSize)
    }
  }, [fetchList, projectCode, page, pageSize])

  useEffect(() => {
    loadRisks()
  }, [loadRisks])

  const act = async (fn, msg) => {
    try {
      await fn()
      showToast(msg, 'success')
      loadRisks()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    }
  }

  const handleView = useCallback(
    (row) => {
      router.push(`/planning-forecasting/projects/${projectCode}/risks/${row.id}`)
    },
    [router, projectCode]
  )

  const { columns, actions } = useRiskTableConfig({
    can,
    onView: handleView,
    onAssess: (r) => {
      triggerConfirm({
        actionName: 'Assess',
        message: `Are you sure you want to assess risk "${r.title || r.risk_ref}"?`,
        variant: 'info',
        onConfirm: () => act(() => riskApi.assess(r.id), 'Risk assessed successfully.'),
      })
    },
    onResponses: (r) => {
      setSelected(r)
      respModal.show()
    },
    onEdit: (r) => {
      setSelected(r)
      editModal.show()
    },
    onClose: (r) => {
      triggerConfirm({
        actionName: 'Close',
        message: `Are you sure you want to close risk "${r.title || r.risk_ref}"?`,
        variant: 'success',
        onConfirm: () =>
          act(
            () => riskApi.close(r.id, { closure_reason: 'Closed from register' }),
            'Risk closed.'
          ),
      })
    },
    onDelete: (r) => {
      triggerConfirm({
        actionName: 'Delete',
        message: `Are you sure you want to permanently delete risk "${r.title || r.risk_ref}"?`,
        variant: 'danger',
        onConfirm: () => act(() => riskApi.remove(r.id), 'Risk deleted.'),
      })
    },
    onHistory: (r) => openHistory(() => riskApi.getHistory(r.id), `Risk: ${r.title}`, false),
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
            editModal.show()
          }}
        >
          New Risk
        </AppButton>
      )}
      <ModelHistoryButton
        show={can.auditViewModel}
        onClick={() => openHistory(() => riskApi.getModelHistory(), 'Risk Model History', true)}
      />
    </div>
  ), [can.create, can.auditViewModel, editModal, openHistory])

  return (
    <>
      <SmartTableSection
        title="Risks List"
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
        onRowClick={handleView}
        company={projectCode}
        emptyText="No risks logged."
      />

      <RiskModal
        show={editModal.open}
        onHide={editModal.hide}
        projectCode={projectCode}
        record={selected}
        onSuccess={(saved) => {
          loadRisks()
          const id = saved?.data?.id || saved?.id
          if (!selected && id) {
            router.push(`/planning-forecasting/projects/${projectCode}/risks/${id}`)
          }
        }}
        threatTypeOptions={threatTypeOptions}
        responseStrategyOptions={responseStrategyOptions}
        riskStatusOptions={riskStatusOptions}
        probabilityLevelOptions={probabilityLevelOptions}
        impactLevelOptions={impactLevelOptions}
        riskCategoryOptions={riskCategoryOptions}
        employeeOptions={employeeOptions}
        projectScheduleOptions={projectScheduleOptions}
        scheduleTaskOptions={scheduleTaskOptions}
        setScheduleId={setScheduleId}
      />
      <ResponsesModal
        show={respModal.open}
        onHide={respModal.hide}
        risk={selected}
        can={can}
        responseStrategyOptions={responseStrategyOptions}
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
