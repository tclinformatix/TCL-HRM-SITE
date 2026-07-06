'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Modal, Row, Col, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useModal } from '@/hooks/useModalView'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import { showToast } from '@/utils/toast'
import { delayEventApi } from '../../utils/forecastApi'
import useDelaysTableConfig from '../../hooks/useDelaysTableConfig'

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

const DelayModal = ({ show, onHide, editingRow, scheduleId, onSuccess, delayTypeOptions, taskOptions }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      if (editingRow) {
        setForm({
          delay_type: editingRow.delay_type || 'weather',
          task: editingRow.task || '',
          start_date: editingRow.start_date || '',
          expected_days: editingRow.expected_days ?? '',
          actual_days: editingRow.actual_days ?? '',
          description: editingRow.description || '',
        })
      } else {
        setForm({
          delay_type: delayTypeOptions?.[0]?.value || 'weather',
          task: '',
          start_date: '',
          expected_days: '',
          actual_days: '',
          description: '',
        })
      }
    }
  }, [show, editingRow, delayTypeOptions])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        schedule: scheduleId,
        task: form.task || null,
        delay_type: form.delay_type,
        start_date: form.start_date || null,
        expected_days: form.expected_days === '' ? null : Number(form.expected_days),
        actual_days: form.actual_days === '' ? null : Number(form.actual_days),
        description: form.description,
      }

      if (editingRow) {
        await delayEventApi.update(editingRow.id, payload)
        showToast('Delay updated.', 'success')
      } else {
        await delayEventApi.create(payload)
        showToast('Delay logged.', 'success')
      }
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || `Failed to ${editingRow ? 'update' : 'log'} delay.`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {editingRow ? 'Edit Delay Event' : 'Log Delay Event'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Delay Type</Form.Label>
              <UniversalSearchableDropdown
                options={delayTypeOptions}
                value={form.delay_type || ''}
                onChange={(e) => set('delay_type', e.target.value)}
                placeholder="Select delay type"
                showIcon={false}
                compact={true}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <Form.Label>Task</Form.Label>
              <UniversalSearchableDropdown
                options={taskOptions}
                value={form.task || ''}
                onChange={(e) => set('task', e.target.value)}
                placeholder="Select task"
                showIcon={false}
                compact={true}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
              <Form.Control type="date" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} required />
            </Col>
            <Col md={6}>
              <Form.Label>Expected Days</Form.Label>
              <Form.Control type="number" value={form.expected_days} onChange={(e) => set('expected_days', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Actual Days</Form.Label>
              <Form.Control type="number" value={form.actual_days || ''} onChange={(e) => set('actual_days', e.target.value)} placeholder="e.g. 5" />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="soft-secondary" onClick={onHide} disabled={submitting} icon="solar:close-circle-broken">Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting} icon="solar:diskette-broken">Save</AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
