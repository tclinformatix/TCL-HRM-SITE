'use client'

import { useState, useEffect, useCallback } from 'react'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { resourceApi, skillApi } from '../../utils/resourceApi'
import useResourceSkillTableConfig from '../../hooks/useResourceSkillTableConfig'
import AddSkillModal from './AddSkillModal'

export default function SkillsTab({ resourceId, companyId, can }) {
  const [skills, setSkills] = useState([])
  const [skillOptions, setSkillOptions] = useState([])
  const skillModal = useModal()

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

  const loadSkills = useCallback(async () => {
    try {
      const d = await resourceApi.skills(resourceId)
      const data = d?.results || d?.data || d || []
      setSkills(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
    }
  }, [resourceId])

  useEffect(() => {
    loadSkills()
  }, [loadSkills])

  useEffect(() => {
    if (companyId) {
      skillApi.list(companyId)
        .then((d) => setSkillOptions((d?.results || []).map((s) => ({ value: String(s.id), label: s.name }))))
        .catch(() => {})
    }
  }, [companyId])

  const removeSkill = async (rs) => {
    try {
      await resourceApi.removeSkill(resourceId, rs.id)
      showToast('Skill removed.', 'success')
      loadSkills()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  const { columns, actions } = useResourceSkillTableConfig({
    can,
    onDelete: removeSkill,
    onHistory: (rs) => openHistory(() => resourceApi.skillHistory(rs.skill), `Skill Map: ${rs.skill_name || rs.name || 'Skill'}`)
  })

  return (
    <>
      <div className="d-flex justify-content-end gap-2 mb-2">
        {can.update && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={skillModal.show}>
            Add Skill
          </AppButton>
        )}
        {(can.auditView ?? true) && (
          <ModelHistoryButton
            size="sm"
            onClick={() => openHistory(() => resourceApi.skillModelHistory(), 'Skill Mapping History')}
          />
        )}
      </div>

      <TableView
        data={skills}
        columns={columns}
        actions={actions}
        showSerial={false}
        emptyText="No skills mapped."
      />

      <AddSkillModal
        show={skillModal.open}
        onHide={skillModal.hide}
        resourceId={resourceId}
        skillOptions={skillOptions}
        onSuccess={loadSkills}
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
