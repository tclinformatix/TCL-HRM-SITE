import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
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
import { stakeholderApi } from '../../../utils/stakeholderApi'
import StakeholderModal from '../../modals/StakeholderModal'
import useStakeholderTableConfig from '../../../hooks/useStakeholderTableConfig'

const RegisterTab = ({ projectCode, companyId, can }) => {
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
    pageNo: page,
    pageSize,
    patchUrl
  } = useModuleFilters({
    filterKeys: [],
    defaultPageSize: 20
  })

  const fetchStakeholders = useCallback(
    (cId, size, pageNum) => {
      return stakeholderApi.list(companyId, projectCode, {
        page: pageNum,
        page_size: size
      })
    },
    [companyId, projectCode]
  )

  const {
    dataList: rows,
    pagination,
    loading,
    fetchList
  } = useFetchList(fetchStakeholders)

  const loadStakeholders = useCallback(() => {
    if (projectCode) {
      fetchList(projectCode, page, pageSize)
    }
  }, [fetchList, projectCode, page, pageSize])

  useEffect(() => {
    loadStakeholders()
  }, [loadStakeholders])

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

  // Power & Interest Matrix grid calculation
  const grid = useMemo(() => {
    const order = { high: 2, medium: 1, low: 0 }
    const cells = {}
    rows.forEach((s) => {
      const key = `${order[s.influence] ?? 0}-${order[s.interest] ?? 0}`
      ;(cells[key] = cells[key] || []).push(s)
    })
    return cells
  }, [rows])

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
        <Col lg={8}>
          <SmartTableSection
            title="Stakeholder Register"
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
            emptyText="No stakeholders registered."
          />
        </Col>
        <Col lg={4}>
          <div className="card h-100 border p-3">
            <h6 className="fw-semibold d-flex align-items-center gap-2 mb-3">
              <IconifyIcon icon="solar:widget-5-broken" className="text-primary" />Power / Interest Grid
            </h6>
            <div className="d-flex">
              <div
                className="d-flex flex-column justify-content-around pe-1 text-muted"
                style={{ fontSize: 10, writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                Influence →
              </div>
              <div className="flex-grow-1">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
                  {[2, 1, 0].map((inf) =>
                    [0, 1, 2].map((intr) => {
                      const items = grid[`${inf}-${intr}`] || []
                      const isManage = inf === 2 && intr === 2
                      const isMonitor = inf === 0 && intr === 0
                      return (
                        <div
                          key={`${inf}-${intr}`}
                          className={`border rounded p-1 ${
                            isManage ? 'bg-danger-subtle' : isMonitor ? 'bg-light' : 'bg-warning-subtle bg-opacity-25'
                          }`}
                          style={{ minHeight: 70 }}
                        >
                          {items.map((s) => (
                            <Badge
                              key={s.id}
                              bg="primary"
                              className="d-block text-truncate mb-1"
                              style={{ fontSize: 9 }}
                            >
                              {s.display_name || s.external_name || s.employee_name}
                            </Badge>
                          ))}
                        </div>
                      )
                    })
                  )}
                </div>
                <div className="text-center text-muted mt-1" style={{ fontSize: 10 }}>Interest →</div>
              </div>
            </div>
          </div>
        </Col>
      </Row>

      <StakeholderModal
        show={editModal.open}
        onHide={editModal.hide}
        projectCode={projectCode}
        companyId={companyId}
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
