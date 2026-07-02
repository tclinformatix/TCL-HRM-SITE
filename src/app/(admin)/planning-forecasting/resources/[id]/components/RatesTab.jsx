'use client'

import { useState, useEffect, useCallback } from 'react'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { resourceApi } from '../../utils/resourceApi'
import useResourceRateTableConfig from '../../hooks/useResourceRateTableConfig'
import AddRateModal from './AddRateModal'

export default function RatesTab({ resourceId, can }) {
  const [rates, setRates] = useState([])
  const rateModal = useModal()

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

  const { columns, actions } = useResourceRateTableConfig({ can, onDelete: removeRate })

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.update && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={rateModal.show}>
            Add Rate
          </AppButton>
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
    </>
  )
}
