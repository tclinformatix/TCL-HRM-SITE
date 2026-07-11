'use client'

import { useCallback, useEffect, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useModal } from '@/hooks/useModalView'
import useActionConfirm from '@/hooks/useActionConfirm'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { showToast } from '@/utils/toast'
import { assumptionApi, constraintApi } from '../../utils/riskApi'
import ScopedLogModal from '../modals/ScopedLogModal'
import useAssumptionTableConfig from '../../hooks/useAssumptionTableConfig'
import useConstraintTableConfig from '../../hooks/useConstraintTableConfig'

export default function LogsTab({ projectCode, can }) {
  const [assumptions, setAssumptions] = useState([])
  const [constraints, setConstraints] = useState([])
  const [loadingA, setLoadingA] = useState(false)
  const [loadingC, setLoadingC] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [modalKind, setModalKind] = useState('assumption')

  const logModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  // History Modals State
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

  const loadA = useCallback(async () => {
    setLoadingA(true)
    try {
      const d = await assumptionApi.list(projectCode)
      setAssumptions(d?.results || d || [])
    } catch {
      /* ignore */
    } finally {
      setLoadingA(false)
    }
  }, [projectCode])

  const loadC = useCallback(async () => {
    setLoadingC(true)
    try {
      const d = await constraintApi.list(projectCode)
      setConstraints(d?.results || d || [])
    } catch {
      /* ignore */
    } finally {
      setLoadingC(false)
    }
  }, [projectCode])

  useEffect(() => {
    loadA()
    loadC()
  }, [loadA, loadC])

  // Assumptions Config Hooks
  const { columns: aColumns, actions: aActions } = useAssumptionTableConfig({
    can,
    onEdit: (r) => {
      setSelectedRecord(r)
      setModalKind('assumption')
      logModal.show()
    },
    onDelete: (r) => {
      triggerConfirm({
        actionName: 'Delete',
        message: `Are you sure you want to permanently delete this assumption?`,
        variant: 'danger',
        onConfirm: async () => {
          try {
            await assumptionApi.remove(r.id)
            showToast('Assumption deleted.', 'success')
            loadA()
          } catch (err) {
            showToast(err.message || 'Failed to delete assumption.', 'danger')
          }
        },
      })
    },
    onHistory: (r) => openHistory(() => assumptionApi.getHistory(r.id), `Assumption: ${r.statement}`, false),
  })

  // Constraints Config Hooks
  const { columns: cColumns, actions: cActions } = useConstraintTableConfig({
    can,
    onEdit: (r) => {
      setSelectedRecord(r)
      setModalKind('constraint')
      logModal.show()
    },
    onDelete: (r) => {
      triggerConfirm({
        actionName: 'Delete',
        message: `Are you sure you want to permanently delete this constraint?`,
        variant: 'danger',
        onConfirm: async () => {
          try {
            await constraintApi.remove(r.id)
            showToast('Constraint deleted.', 'success')
            loadC()
          } catch (err) {
            showToast(err.message || 'Failed to delete constraint.', 'danger')
          }
        },
      })
    },
    onHistory: (r) => openHistory(() => constraintApi.getHistory(r.id), `Constraint: ${r.description}`, false),
  })

  return (
    <>
      <Row className="g-3">
        <Col xs={12} className="mb-4">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="mb-0 fw-semibold">Assumptions List</h6>
            <div className="d-flex gap-2">
              {can.create && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:add-circle-broken"
                  onClick={() => {
                    setSelectedRecord(null)
                    setModalKind('assumption')
                    logModal.show()
                  }}
                >
                  Add
                </AppButton>
              )}
              <ModelHistoryButton
                show={can.auditViewModel}
                onClick={() => openHistory(() => assumptionApi.getModelHistory(), 'Assumption Model History', true)}
              />
            </div>
          </div>
          <TableView
            data={assumptions}
            columns={aColumns}
            actions={aActions}
            can={can}
            loading={loadingA}
            emptyText="No assumptions logged."
            showSerial={true}
            bordered={true}
          />
        </Col>

        <Col xs={12}>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="mb-0 fw-semibold">Constraints List</h6>
            <div className="d-flex gap-2">
              {can.create && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:add-circle-broken"
                  onClick={() => {
                    setSelectedRecord(null)
                    setModalKind('constraint')
                    logModal.show()
                  }}
                >
                  Add
                </AppButton>
              )}
              <ModelHistoryButton
                show={can.auditViewModel}
                onClick={() => openHistory(() => constraintApi.getModelHistory(), 'Constraint Model History', true)}
              />
            </div>
          </div>
          <TableView
            data={constraints}
            columns={cColumns}
            actions={cActions}
            can={can}
            loading={loadingC}
            emptyText="No constraints logged."
            showSerial={true}
            bordered={true}
          />
        </Col>
      </Row>

      <ScopedLogModal
        show={logModal.open}
        onHide={logModal.hide}
        kind={modalKind}
        projectCode={projectCode}
        record={selectedRecord}
        onSuccess={modalKind === 'assumption' ? loadA : loadC}
      />

      <ActionConfirmModal {...confirmModalProps} />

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
