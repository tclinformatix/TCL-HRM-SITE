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
import { meetingApi, stakeholderApi } from '../../../utils/stakeholderApi'
import MeetingModal from '../../modals/MeetingModal'
import ActionItemsModal from '../../modals/ActionItemsModal'
import useMeetingTableConfig from '../../../hooks/useMeetingTableConfig'

const MeetingsTab = ({ projectCode, companyId, can }) => {
  const router = useRouter()
  const [selected, setSelected] = useState(null)
  const modal = useModal()
  const aiModal = useModal()

  // Fetch lookups from utils
  const {
    meeting_type = {},
    meeting_status = {},
    risk_level = {},
    portfolio = [],
    program = []
  } = useModuleUtils(
    meetingApi.utils,
    {
      meeting_type: { default: {}, deps: [projectCode] },
      meeting_status: { default: {}, deps: [projectCode] },
      risk_level: { default: {}, deps: [projectCode] },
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

  const meetingTypeOptions = useOpt(meeting_type)
  const meetingStatusOptions = useOpt(meeting_status)
  const levelOptions = useOpt(risk_level)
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

  const fetchMeetings = useCallback(
    (_, size, pageNum) => {
      return meetingApi.list(projectCode, {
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
  } = useFetchList(fetchMeetings)

  const loadMeetings = useCallback(() => {
    if (projectCode) {
      fetchList(projectCode, page, pageSize)
    }
  }, [fetchList, projectCode, page, pageSize])

  useEffect(() => {
    loadMeetings()
  }, [loadMeetings])

  const remove = async (r) => {
    try {
      await meetingApi.remove(r.id)
      showToast('Meeting removed.', 'success')
      loadMeetings()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  const { columns, actions } = useMeetingTableConfig({
    can,
    onView: (r) => router.push(`/planning-forecasting/projects/${projectCode}/meetings/${r.id}`),
    onEdit: (r) => {
      setSelected(r)
      modal.show()
    },
    onDelete: (r) => {
      triggerConfirm({
        actionName: 'Delete',
        message: `Are you sure you want to permanently delete meeting "${r.title}"?`,
        variant: 'danger',
        onConfirm: () => remove(r)
      })
    },
    onActionItems: (r) => {
      setSelected(r)
      aiModal.show()
    },
    onHistory: (r) => openHistory(() => meetingApi.getHistory(r.id), `Meeting: ${r.title}`, false)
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
          New Meeting
        </AppButton>
      )}
      <ModelHistoryButton
        show={can.auditViewModel}
        onClick={() => openHistory(() => meetingApi.getModelHistory(projectCode), 'Meeting Model History', true)}
      />
    </div>
  ), [can.create, can.auditViewModel, projectCode, modal, openHistory])

  return (
    <>
      <SmartTableSection
        title="Meetings"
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
        onRowClick={(r) => router.push(`/planning-forecasting/projects/${projectCode}/meetings/${r.id}`)}
        emptyText="No meetings."
      />

      <MeetingModal
        show={modal.open}
        onHide={modal.hide}
        projectCode={projectCode}
        companyId={companyId}
        record={selected}
        onSuccess={loadMeetings}
        meetingTypeOptions={meetingTypeOptions}
        meetingStatusOptions={meetingStatusOptions}
        levelOptions={levelOptions}
        portfolioOptions={portfolioOptions}
        programOptions={programOptions}
        employeeOptions={employeeOptions}
      />

      <ActionItemsModal
        show={aiModal.open}
        onHide={aiModal.hide}
        meeting={selected}
        projectCode={projectCode}
        can={can}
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

export default MeetingsTab
