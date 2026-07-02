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
import AddRateModal from './AddRateModal'

export default function RatesTab({ resourceId, can }) {
  const [rates, setRates] = useState([])
  const rateModal = useModal()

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

  const removeRate = async (r) => {
    try {
      await resourceApi.deleteRate(resourceId, r.id)
      showToast('Rate removed.', 'success')
      loadRates()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  const { columns, actions } = useResourceRateTableConfig({
    can,
    onDelete: removeRate,
    onHistory: (r) => openHistory(() => resourceApi.rateHistory(r.id), `Rate: ${r.rate_type || 'Rate'}`)
  })

  return (
    <>
      <div className="d-flex justify-content-end gap-2 mb-2">
        {can.update && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={rateModal.show}>
            Add Rate
          </AppButton>
        )}
        {(can.auditView ?? true) && (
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
        onHide={rateModal.hide}
        resourceId={resourceId}
        onSuccess={loadRates}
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
