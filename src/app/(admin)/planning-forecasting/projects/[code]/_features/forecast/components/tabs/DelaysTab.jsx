'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useModal } from '@/hooks/useModalView'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import { showToast } from '@/utils/toast'
import { delayEventApi } from '../../utils/forecastApi'
import useDelaysTableConfig from '../../hooks/useDelaysTableConfig'
import DelayModal from '../modals/DelayModal'

export default function DelaysTab({ scheduleId, companyId, can, triggerConfirm }) {
  const [editingRow, setEditingRow] = useState(null)
  const modal = useModal()

  const {
    pageNo: page,
    pageSize,
    patchUrl,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    defaultPageSize: 20,
  })

  const {
    dataList: rows,
    pagination,
    loading,
    fetchList,
  } = useFetchList(
    async (cId, size, pageNum) => {
      return delayEventApi.list(scheduleId, {
        page: pageNum,
        page_size: size,
      })
    },
    {
      mapData: (data) => data?.delay_events?.results || [],
      mapPagination: (data) => {
        const pag = data?.delay_events
        return {
          currentPage: pag?.current_page ?? 1,
          totalPage: pag?.total_pages ?? 1,
          previousPage: pag?.previous,
          nextPage: pag?.next,
          totalRecords: pag?.count ?? 0,
        }
      },
    }
  )

  const load = useCallback(() => {
    if (scheduleId && companyId) {
      fetchList(companyId, page, pageSize)
    }
  }, [fetchList, companyId, scheduleId, page, pageSize])

  useEffect(() => {
    load()
  }, [load])

  const {
    delay_type = {},
    schedule_task = [],
  } = useModuleUtils(
    delayEventApi.utils,
    {
      delay_type: { default: {}, deps: [companyId, scheduleId] },
      schedule_task: { default: [], deps: [companyId, scheduleId] },
    },
    {
      companyId: companyId,
      skipMount: true,
    }
  )

  const delayTypeOptions = useOpt(delay_type)
  const taskOptions = useOpt(schedule_task, 'id', 'task_name')

  const edit = (r) => {
    setEditingRow(r)
    modal.show()
  }

  const remove = (r) => {
    triggerConfirm({
      actionName: 'Delete Delay Event',
      message: `Are you sure you want to delete this delay event?`,
      variant: 'danger',
      onConfirm: async () => {
        try {
          await delayEventApi.remove(r.id)
          showToast('Delay removed.', 'success')
          load()
        } catch (err) {
          showToast(err.message, 'danger')
        }
      }
    })
  }

  const handleLogDelayClick = () => {
    setEditingRow(null)
    modal.show()
  }

  const handleHideModal = () => {
    setEditingRow(null)
    modal.hide()
  }

  const [historyModalState, setHistoryModalState] = useState({
    open: false,
    fetchData: null,
    modelName: '',
  })

  const openHistory = useCallback((fetchData, modelName) => {
    setHistoryModalState({
      open: true,
      fetchData,
      modelName,
    })
  }, [])

  const { columns, actions } = useDelaysTableConfig({
    can,
    edit,
    remove,
    onHistory: (r) => openHistory(() => delayEventApi.history(r.id), `Delay Event: ${r.task_name || 'General'}`),
  })

  const headerActions = useMemo(() => (
    <div className="d-flex align-items-center gap-2">
      {can.update && (
        <AppButton
          variant="primary"
          size="sm"
          icon="solar:add-circle-broken"
          onClick={handleLogDelayClick}
          title="Log a new delay event"
        >
          Log Delay
        </AppButton>
      )}
      <ModelHistoryButton
        show={can.auditViewModel}
        size="sm"
        onClick={() => openHistory(() => delayEventApi.modelHistory(), 'Delay Event Model History')}
        title="View Delay Event Audit History"
      />
    </div>
  ), [can.update, can.auditViewModel, handleLogDelayClick, openHistory])

  return (
    <>
      <SmartTableSection
        data={rows}
        columns={columns}
        actions={actions}
        tableLoading={loading}
        emptyText="No delay events."
        showSerial={false}
        company={companyId || 'all'}
        title="Delay Events"
        titleIcon="solar:hourglass-broken"
        titleBadge={pagination.totalRecords || 0}
        headerActions={headerActions}
        hideSubHeader={true}
        pagination={pagination}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
      />
      <DelayModal show={modal.open} onHide={handleHideModal} editingRow={editingRow} scheduleId={scheduleId} onSuccess={load} delayTypeOptions={delayTypeOptions} taskOptions={taskOptions} />
      <RecordHistoryModal
        show={historyModalState.open}
        onHide={() => setHistoryModalState({ open: false, fetchData: null, modelName: '' })}
        fetchData={historyModalState.fetchData}
        modelName={historyModalState.modelName}
      />
    </>
  )
}

