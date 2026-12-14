import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import {
  ActionConfirmModal,
  AppButton,
  HistoryViewModal,
  ModelHistoryButton,
  RecordHistoryModal,
  SmartTableSection,
  showToast,
  useActionConfirm,
  useModal,
  useWorkspaceList,
} from '@/core'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { stakeholderApi } from '../../../utils/stakeholderApi'
import StakeholderModal from '../../modals/StakeholderModal'
import useStakeholderTableConfig from '../../../hooks/useStakeholderTableConfig'
import PowerInterestGrid from './PowerInterestGrid'

const RegisterTab = ({ projectCode, can }) => {
  const [selected, setSelected] = useState(null)
  
  // Dynamic drop-down lookup options from API utils
  const {
    stakeholder_kind = {},
    stakeholder_role = {},
    stakeholder_influence = {},
    stakeholder_interest = {},
    stakeholder_engagement = {},
    stakeholder_sentiment = {},
    employee = []
  } = useModuleUtils(
    stakeholderApi.utils,
    {
      stakeholder_kind: { default: {}, deps: [projectCode] },
      stakeholder_role: { default: {}, deps: [projectCode] },
      stakeholder_influence: { default: {}, deps: [projectCode] },
      stakeholder_interest: { default: {}, deps: [projectCode] },
      stakeholder_engagement: { default: {}, deps: [projectCode] },
      stakeholder_sentiment: { default: {}, deps: [projectCode] },
      employee: { default: [], deps: [projectCode] }
    },
    {
      skipMount: true
    }
  )

  const kindOptions = useOpt(stakeholder_kind)
  const roleOptions = useOpt(stakeholder_role)
  const influenceOptions = useOpt(stakeholder_influence)
  const interestOptions = useOpt(stakeholder_interest)
  const engagementOptions = useOpt(stakeholder_engagement)
  const sentimentOptions = useOpt(stakeholder_sentiment)
  const employeeOptions = useOpt(employee, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)

  const editModal = useModal()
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
    rows,
    pagination,
    loading,
    reload: reloadStakeholders,
    pageSize,
    patchUrl,
  } = useWorkspaceList({
    queryKey: ['pf-stakeholder-register', projectCode],
    queryFn: ({ page, pageSize: size }) =>
      stakeholderApi.list(projectCode, {
        page,
        page_size: size,
      }),
    enabled: Boolean(projectCode),
    defaultPageSize: 20,
    errorMessage: 'Failed to load stakeholders.',
  })

  const [metrics, setMetrics] = useState([])

  const fetchMetricsData = useCallback(async () => {
    if (!projectCode) return
    try {
      const data = await stakeholderApi.fetchMetrics(projectCode)
      setMetrics(data || [])
    } catch (err) {
      console.error('Failed to fetch stakeholder metrics:', err)
    }
  }, [projectCode])

  const loadStakeholders = useCallback(() => {
    if (projectCode) {
      reloadStakeholders()
      fetchMetricsData()
    }
  }, [reloadStakeholders, projectCode, fetchMetricsData])

  useEffect(() => {
    fetchMetricsData()
  }, [fetchMetricsData])

  const remove = async (r) => {
    try {
      await stakeholderApi.remove(r.id)
      showToast('Stakeholder removed.', 'success')
      loadStakeholders()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  const { columns, actions } = useStakeholderTableConfig({
    can,
    onEdit: (r) => {
      setSelected(r)
      editModal.show()
    },
    onDelete: (r) => {
      triggerConfirm({
        actionName: 'Delete',
        message: `Are you sure you want to permanently delete stakeholder "${r.display_name || r.external_name}"?`,
        variant: 'danger',
        onConfirm: () => remove(r)
      })
    },
    onHistory: (r) => openHistory(() => stakeholderApi.getHistory(r.id), `Stakeholder: ${r.display_name || r.external_name}`, false)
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
          New Stakeholder
        </AppButton>
      )}
      <ModelHistoryButton
        show={can.auditViewModel}
        onClick={() => openHistory(() => stakeholderApi.getModelHistory(projectCode), 'Stakeholder Model History', true)}
      />
    </div>
  ), [can.create, can.auditViewModel, projectCode, editModal, openHistory])

  return (
    <>
      <Row className="g-3">
        <Col xs={12}>
          <SmartTableSection
            title="Register & Matrix List"
            headerActions={headerActions}
            hideSubHeader={true}
            data={rows}
            columns={columns}
            actions={actions}
            can={can}
            pagination={pagination}
            tableLoading={loading}
            pageSize={pageSize}
            onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
            onPageChange={(p) => patchUrl({ page: String(p) })}
            company={projectCode}
            emptyText="No stakeholders registered."
          />
        </Col>
        <Col xs={12}>
          <PowerInterestGrid rows={metrics} />
        </Col>
      </Row>

      <StakeholderModal
        show={editModal.open}
        onHide={editModal.hide}
        projectCode={projectCode}
        record={selected}
        onSuccess={loadStakeholders}
        kindOptions={kindOptions}
        roleOptions={roleOptions}
        influenceOptions={influenceOptions}
        interestOptions={interestOptions}
        engagementOptions={engagementOptions}
        sentimentOptions={sentimentOptions}
        employeeOptions={employeeOptions}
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

export default RegisterTab
