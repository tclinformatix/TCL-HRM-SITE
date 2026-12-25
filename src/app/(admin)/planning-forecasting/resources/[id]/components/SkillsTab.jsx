'use client'

import { useMemo, useRef } from 'react'
import {
  CrudTabTable,
  HistoryViewModal,
  ModelHistoryButton,
  useModal,
} from '@/core'
import { resourceApi } from '../../utils/resourceApi'
import useResourceSkillTableConfig from '../../hooks/useResourceSkillTableConfig'
import { RESOURCE_SKILLS_TAB } from '../config/module.config'
import { buildResourceSkillFormConfig } from '../config/form.config'

export default function SkillsTab({ record, can = {} }) {
  const resourceId = record?.id
  const companyId = record?.company?.id ?? record?.company ?? ''
  const modelHistoryModal = useModal()
  const skillByRowIdRef = useRef(new Map())
  const { columns } = useResourceSkillTableConfig()

  const tabCan = useMemo(
    () => ({
      ...can,
      create: Boolean(can?.update || can?.create),
    }),
    [can]
  )

  const formConfig = useMemo(
    () => buildResourceSkillFormConfig({ companyId }),
    [companyId]
  )

  const tabApi = useMemo(
    () => ({
      get: async () => {
        const res = await resourceApi.skills(resourceId)
        const rows = res?.results || res?.data || res || []
        const list = Array.isArray(rows) ? rows : []
        const map = new Map()
        list.forEach((row) => {
          if (row?.id != null) {
            map.set(String(row.id), row.skill ?? row.id)
          }
        })
        skillByRowIdRef.current = map
        return list
      },
      create: ({ resource_id, company_id, ...payload }) =>
        resourceApi.addSkill(resourceId, payload),
      update: (rsId, payload) => resourceApi.updateSkill(resourceId, rsId, payload),
      delete: (rsId) => resourceApi.removeSkill(resourceId, rsId),
      getHistory: (rsId) =>
        resourceApi.skillHistory(skillByRowIdRef.current.get(String(rsId)) ?? rsId),
    }),
    [resourceId]
  )

  return (
    <>
      <CrudTabTable
        config={RESOURCE_SKILLS_TAB}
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
        fetchData={resourceApi.skillModelHistory}
        modelName="Skill Mapping History"
      />
    </>
  )
}
