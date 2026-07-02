'use client'

import { useState, useEffect, useCallback } from 'react'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { resourceApi } from '../../utils/resourceApi'
import useResourceRateTableConfig from '../../hooks/useResourceRateTableConfig'
import useModuleUtils from '@/hooks/useModuleUtils'
import AddRateModal from './AddRateModal'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

export default function RatesTab({ resourceId, companyId, can }) {
  const [rates, setRates] = useState([])
  const rateModal = useModal()

  const {
    resource_rate: resourceRate = {},
    cost_basis_choice: costBasisChoice = {},
  } = useModuleUtils(
    resourceApi.rateUtils,
    {
      resource_rate: { default: {}, deps: [companyId] },
      cost_basis_choice: { default: {}, deps: [companyId] },
    },
    {
      companyId,
      setSelectedCompany: () => {},
      urlKey: 'company_id',
      skipMount: true,
    }
  )

  const [historyModalState, setHistoryModalState] = useState({
    open: false,
    fetchData: null,
    modelName: '',
  })

  const openHistory = (fetchData, modelName) => {
    setHistoryModalState({
      open: true,
      fetchData,
      modelName,
    })
  }

  const loadRates = useCallback(async () => {
    try {
      const d = await resourceApi.rates(resourceId)
      const data = d?.results || d?.data || d || []
      setRates(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
    }
  }, [resourceId])

  useEffect(() => {
    loadRates()
  }, [loadRates])

  const [editingRecord, setEditingRecord] = useState(null)
  const [deletingRecord, setDeletingRecord] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const deleteModal = useModal()

  const handleAddRate = () => {
    setEditingRecord(null)
    rateModal.show()
  }

  const editRate = (r) => {
    setEditingRecord(r)
    rateModal.show()
  }

  const initiateRemoveRate = (r) => {
    setDeletingRecord(r)
    deleteModal.show()
  }

  const handleConfirmDelete = async () => {
    if (!deletingRecord) return
    setIsDeleting(true)
    try {
      await resourceApi.deleteRate(resourceId, deletingRecord.id)
      showToast('Rate removed.', 'success')
      loadRates()
      deleteModal.hide()
      setDeletingRecord(null)
    } catch (err) {
      showToast(err.message || 'Failed to remove rate.', 'danger')
    } finally {
      setIsDeleting(false)
    }
  }

  const { columns, actions } = useResourceRateTableConfig({
    can,
    onEdit: editRate,
    onDelete: initiateRemoveRate,
    onHistory: (r) => openHistory(() => resourceApi.rateHistory(r.id), `Rate: ${r.rate_type || 'Rate'}`)
  })

  return (
    <>
      <div className="d-flex justify-content-end gap-2 mb-2">
        {can.update && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={handleAddRate}>
            Add Rate
          </AppButton>
        )}
        {(can.auditViewModel) && (
          <ModelHistoryButton
            size="sm"
            onClick={() => openHistory(() => resourceApi.rateModelHistory(), 'Rate Mapping History')}
          />
        )}
      </div>

      <TableView
        data={rates}
        columns={columns}
        actions={actions}
        showSerial={false}
        emptyText="No rates defined."
      />

      <AddRateModal
        show={rateModal.open}
        onHide={() => {
          rateModal.hide()
          setEditingRecord(null)
        }}
        resourceId={resourceId}
        resourceRate={resourceRate}
        costBasisChoice={costBasisChoice}
        editingRecord={editingRecord}
        onSuccess={loadRates}
      />

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={() => {
          deleteModal.hide()
          setDeletingRecord(null)
        }}
        onConfirm={handleConfirmDelete}
        submitting={isDeleting}
        itemName={deletingRecord ? `${deletingRecord.rate_type || 'Standard'} Rate` : ''}
      />

      {historyModalState.open && (
        <RecordHistoryModal
          show={historyModalState.open}
          onHide={() => setHistoryModalState({ open: false, fetchData: null, modelName: '' })}
          fetchData={historyModalState.fetchData}
          modelName={historyModalState.modelName}
        />
      )}
    </>
  )
}
