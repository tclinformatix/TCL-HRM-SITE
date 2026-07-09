'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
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

export default function DelaysTab({ scheduleId, can, triggerConfirm }) {
  const [editingRow, setEditingRow] = useState(null)
  const modal = useModal()

  const {
    pageNo: page,
    pageSize,
    patchUrl,
  } = useModuleFilters({
    defaultPageSize: 20,
  })

  const {
    dataList: rows,
    pagination,
    loading,
    fetchList,
  } = useFetchList(
    async (cId, size, pageNum) => {
      return delayEventApi.list(cId, {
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
    if (scheduleId) {
      fetchList(scheduleId, page, pageSize)
    }
  }, [fetchList, scheduleId, page, pageSize])

  useEffect(() => {
    load()
  }, [load])

  const {
    delay_type = {},
    schedule_task = [],
  } = useModuleUtils(
    delayEventApi.utils,
    {
      delay_type: { default: {}, deps: [scheduleId] },
      schedule_task: { default: [], deps: [scheduleId] },
    },
    {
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

  const { columns, actions } = useDelaysTableConfig({
    can,
    edit,
    remove,
    tasks: schedule_task,
    onHistory: (r) => {
      const tName = r.task_name || schedule_task.find((t) => t.id === r.task)?.task_name || 'General'
      openHistory(() => delayEventApi.history(r.id), `Delay Event: ${tName}`)
    },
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
        onClick={() => openHistory(() => delayEventApi.modelHistory(), 'Delay Event Model History', true)}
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
        company="true"
        title="Delays List"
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
    </>
  )
}

