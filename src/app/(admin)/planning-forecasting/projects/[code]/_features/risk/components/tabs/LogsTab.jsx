'use client'

import { useCallback, useEffect, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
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
  })

  return (
    <>
      <Row className="g-3">
        <Col lg={6}>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="mb-0 fw-semibold">Assumptions</h6>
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
          </div>
          <TableView
            data={assumptions}
            columns={aColumns}
            actions={aActions}
            loading={loadingA}
            emptyText="No assumptions logged."
            showSerial={true}
            bordered={true}
          />
        </Col>

        <Col lg={6}>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="mb-0 fw-semibold">Constraints</h6>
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
          </div>
          <TableView
            data={constraints}
            columns={cColumns}
            actions={cActions}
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
    </>
  )
}
