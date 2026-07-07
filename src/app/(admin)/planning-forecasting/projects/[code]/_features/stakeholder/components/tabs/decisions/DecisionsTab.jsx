'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useActionConfirm from '@/hooks/useActionConfirm'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { decisionApi, meetingApi, stakeholderApi } from '../../../utils/stakeholderApi'
import DecisionModal from '../../modals/DecisionModal'
import DecisionDetailModal from '../../modals/DecisionDetailModal'
import useDecisionTableConfig from '../../../hooks/useDecisionTableConfig'

const DecisionsTab = ({ projectCode, companyId, can }) => {
  const [selected, setSelected] = useState(null)
  const modal = useModal()
  const detailModal = useModal()

  // Fetch lookups from utils
  const {
    decision_type_choice = {},
    decision_status_choice = {},
    risk_level = {},
    meetings = []
  } = useModuleUtils(
    decisionApi.utils,
    {
      decision_type_choice: { default: {}, deps: [projectCode] },
      decision_status_choice: { default: {}, deps: [projectCode] },
      risk_level: { default: {}, deps: [projectCode] },
      meetings: { default: [], deps: [projectCode] }
    },
    { skipMount: true }
  )

  const {
    portfolio = [],
    program = []
  } = useModuleUtils(
    meetingApi.utils,
    {
      portfolio: { default: [], deps: [projectCode] },
      program: { default: [], deps: [projectCode] }
    },
    { skipMount: true }
  )

  const {
    employee = []
  } = useModuleUtils(
    stakeholderApi.utils,
    {
      employee: { default: [], deps: [projectCode] }
    },
    { skipMount: true }
  )

  const decisionTypeOptions = useOpt(decision_type_choice)
  const decisionStatusOptions = useOpt(decision_status_choice)
  const levelOptions = useOpt(risk_level)
  const meetingsOptions = useOpt(meetings, 'id', 'title')
  const portfolioOptions = useOpt(portfolio, 'id', (p) => `${p.name} (${p.code})`)
  const programOptions = useOpt(program, 'id', (p) => `${p.name} (${p.code})`)
  const employeeOptions = useOpt(employee, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)

  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const [historyFetchData, setHistoryFetchData] = useState(null)
  const [historyModelName, setHistoryModelName] = useState('')

  const openHistory = useCallback((fetchData, modelName, isModel = false) => {
    setHistoryFetchData(() => fetchData)
    setHistoryModelName(modelName)
    if (isModel) {
      modelHistoryModal.show()
    } else {
      recordHistoryModal.show()
    }
  }, [modelHistoryModal, recordHistoryModal])

  const {
    pageNo: page,
    pageSize,
    patchUrl
  } = useModuleFilters({
    filterKeys: [],
    defaultPageSize: 20
  })

  const fetchDecisions = useCallback(
    (_, size, pageNum) => {
      return decisionApi.list(projectCode, {
        page: pageNum,
        page_size: size
      })
    },
    [projectCode]
  )

  const {
    dataList: rows,
    pagination,
    loading,
    fetchList
  } = useFetchList(fetchDecisions)

  const loadDecisions = useCallback(() => {
    if (projectCode) {
      fetchList(projectCode, page, pageSize)
    }
  }, [fetchList, projectCode, page, pageSize])

  useEffect(() => {
    loadDecisions()
  }, [loadDecisions])

  const remove = async (r) => {
    try {
      await decisionApi.remove(r.id)
      showToast('Decision removed.', 'success')
      loadDecisions()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  const submitDecision = async (r) => {
    try {
      await decisionApi.submit(r.id)
      showToast('Decision submitted for approval.', 'success')
      loadDecisions()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  const { columns, actions } = useDecisionTableConfig({
    can,
    employeeOptions,
    onView: (r) => {
      setSelected(r)
      detailModal.show()
    },
    onEdit: (r) => {
      setSelected(r)
      modal.show()
    },
    onDelete: (r) => {
      triggerConfirm({
        actionName: 'Delete',
        message: `Are you sure you want to permanently delete decision "${r.title}"?`,
        variant: 'danger',
        onConfirm: () => remove(r)
      })
    },
    onSubmit: (r) => {
      triggerConfirm({
        actionName: 'Submit',
        message: `Are you sure you want to submit decision "${r.title}" for approval?`,
        variant: 'warning',
        onConfirm: () => submitDecision(r)
      })
    },
    onHistory: (r) => openHistory(() => decisionApi.getHistory(r.id), `Decision: ${r.title}`, false)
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
          New Decision
        </AppButton>
      )}
      <ModelHistoryButton
        show={can.auditViewModel}
        onClick={() => openHistory(() => decisionApi.getModelHistory(projectCode), 'Decision Model History', true)}
      />
    </div>
  ), [can.create, can.auditViewModel, projectCode, modal, openHistory])

  return (
    <>
      <SmartTableSection
        title="Decisions"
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
        onRowClick={(r) => {
          setSelected(r)
          detailModal.show()
        }}
        emptyText="No decisions logged."
      />

      <DecisionModal
        show={modal.open}
        onHide={modal.hide}
        projectCode={projectCode}
        companyId={companyId}
        record={selected}
        onSuccess={loadDecisions}
        levelOptions={levelOptions}
        portfolioOptions={portfolioOptions}
        programOptions={programOptions}
        employeeOptions={employeeOptions}
        meetingsOptions={meetingsOptions}
        decisionTypeOptions={decisionTypeOptions}
        decisionStatusOptions={decisionStatusOptions}
      />

      <DecisionDetailModal
        show={detailModal.open}
        onHide={detailModal.hide}
        record={selected}
        employeeOptions={employeeOptions}
        portfolioOptions={portfolioOptions}
        programOptions={programOptions}
        meetingsOptions={meetingsOptions}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={historyFetchData}
        modelName={historyModelName}
      />
      
      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={recordHistoryModal.hide}
        fetchData={historyFetchData}
        modelName={historyModelName}
      />

      <ActionConfirmModal {...confirmModalProps} />
    </>
  )
}

export default DecisionsTab
