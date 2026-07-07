'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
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
import { escalationApi } from '../../../utils/stakeholderApi'
import EscalationModal from '../../modals/EscalationModal'
import useEscalationTableConfig from '../../../hooks/useEscalationTableConfig'

const EscalationsTab = ({ projectCode, companyId, can }) => {
  const router = useRouter()
  const [selected, setSelected] = useState(null)
  const modal = useModal()

  // Fetch lookups from utils
  const {
    risk_level = {},
    escalation_severity_choice = {},
    employee = [],
    meeting = [],
    portfolio = [],
    program = []
  } = useModuleUtils(
    escalationApi.utils,
    {
      risk_level: { default: {}, deps: [projectCode] },
      escalation_severity_choice: { default: {}, deps: [projectCode] },
      employee: { default: [], deps: [projectCode] },
      meeting: { default: [], deps: [projectCode] },
      portfolio: { default: [], deps: [projectCode] },
      program: { default: [], deps: [projectCode] }
    },
    { skipMount: true }
  )

  const levelOptions = useOpt(risk_level)
  const severityOptions = useOpt(escalation_severity_choice)
  const employeeOptions = useOpt(employee, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)
  const meetingOptions = useOpt(meeting, 'id', 'title')
  const portfolioOptions = useOpt(portfolio, 'id', (p) => `${p.name} (${p.code})`)
  const programOptions = useOpt(program, 'id', (p) => `${p.name} (${p.code})`)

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

  const fetchEscalations = useCallback(
    (_, size, pageNum) => {
      return escalationApi.list(projectCode, {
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
  } = useFetchList(fetchEscalations)

  const loadEscalations = useCallback(() => {
    if (projectCode) {
      fetchList(projectCode, page, pageSize)
    }
  }, [fetchList, projectCode, page, pageSize])

  useEffect(() => {
    loadEscalations()
  }, [loadEscalations])

  const handleAction = async (apiCall, successMessage) => {
    try {
      await apiCall()
      showToast(successMessage, 'success')
      loadEscalations()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    }
  }

  const { columns, actions } = useEscalationTableConfig({
    can,
    employeeOptions,
    meetingOptions,
    portfolioOptions,
    programOptions,
    onView: (r) => {
      router.push(`/planning-forecasting/projects/${projectCode}/escalations/${r.id}`)
    },
    onAcknowledge: (r) => {
      triggerConfirm({
        actionName: 'Acknowledge',
        message: 'Are you sure you want to acknowledge this escalation?',
        variant: 'info',
        onConfirm: () => handleAction(() => escalationApi.acknowledge(r.id), 'Escalation acknowledged.')
      })
    },
    onResolve: (r) => {
      triggerConfirm({
        actionName: 'Resolve',
        message: 'Are you sure you want to resolve this escalation?',
        variant: 'success',
        onConfirm: () => handleAction(() => escalationApi.resolve(r.id, { resolution: 'Resolved' }), 'Escalation resolved.')
      })
    },
    onEdit: (r) => {
      setSelected(r)
      modal.show()
    },
    onDelete: (r) => {
      triggerConfirm({
        actionName: 'Delete',
        message: 'Are you sure you want to permanently delete this escalation?',
        variant: 'danger',
        onConfirm: () => handleAction(() => escalationApi.remove(r.id), 'Escalation deleted.')
      })
    },
    onHistory: (r) => openHistory(() => escalationApi.getHistory(r.id), `Escalation History`, false)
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
          New Escalation
        </AppButton>
      )}
      <ModelHistoryButton
        show={can.auditViewModel}
        onClick={() => openHistory(() => escalationApi.getModelHistory(projectCode), 'Escalation Model History', true)}
      />
    </div>
  ), [can.create, can.auditViewModel, projectCode, modal, openHistory])

  return (
    <>
      <SmartTableSection
        title="Escalations"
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
        emptyText="No escalations logged."
      />

      <EscalationModal
        show={modal.open}
        onHide={modal.hide}
        projectCode={projectCode}
        record={selected}
        onSuccess={(saved) => {
          loadEscalations()
          const id = saved?.data?.id || saved?.id
          if (!selected && id) {
            router.push(`/planning-forecasting/projects/${projectCode}/escalations/${id}`)
          }
        }}
        levelOptions={levelOptions}
        severityOptions={severityOptions}
        employeeOptions={employeeOptions}
        meetingOptions={meetingOptions}
        portfolioOptions={portfolioOptions}
        programOptions={programOptions}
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

export default EscalationsTab
