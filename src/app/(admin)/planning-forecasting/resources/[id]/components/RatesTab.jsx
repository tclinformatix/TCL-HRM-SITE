'use client'

import { useMemo } from 'react'
import {
  CrudTabTable,
  HistoryViewModal,
  ModelHistoryButton,
  useModal,
} from '@/core'
import { resourceApi } from '../../utils/resourceApi'
import useResourceRateTableConfig from '../../hooks/useResourceRateTableConfig'
import { RESOURCE_RATES_TAB } from '../config/module.config'
import { buildResourceRateFormConfig } from '../config/form.config'

export default function RatesTab({ record, can = {} }) {
  const resourceId = record?.id
  const companyId = record?.company?.id ?? record?.company ?? ''
  const modelHistoryModal = useModal()
  const { columns } = useResourceRateTableConfig()

  const tabCan = useMemo(
    () => ({
      ...can,
      create: Boolean(can?.update || can?.create),
    }),
    [can]
  )

  const formConfig = useMemo(
    () => buildResourceRateFormConfig({ companyId }),
    [companyId]
  )

  const tabApi = useMemo(
    () => ({
      get: async () => {
        const res = await resourceApi.rates(resourceId)
        const rows = res?.results || res?.data || res || []
        return Array.isArray(rows) ? rows : []
      },
      create: ({ resource_id, company_id, ...payload }) =>
        resourceApi.addRate(resourceId, payload),
      update: (rateId, payload) => resourceApi.updateRate(resourceId, rateId, payload),
      delete: (rateId) => resourceApi.deleteRate(resourceId, rateId),
      getHistory: (rateId) => resourceApi.rateHistory(rateId),
    }),
    [resourceId]
  )

  return (
    <>
      <CrudTabTable
        config={RESOURCE_RATES_TAB}
        api={tabApi}
        parentRecord={record}
        columns={columns}
        can={tabCan}
        formConfig={formConfig}
        showIndex={false}
        colProps={false}
        headerActions={
          can?.auditViewModel ? (
            <ModelHistoryButton size="sm" onClick={modelHistoryModal.show} />
          ) : null
        }
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={resourceApi.rateModelHistory}
        modelName="Rate Mapping History"
      />
    </>
  )
}
