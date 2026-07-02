'use client'

import { useState, useEffect, useCallback } from 'react'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { resourceApi } from '../../utils/resourceApi'
import useResourceSkillTableConfig from '../../hooks/useResourceSkillTableConfig'
import AddSkillModal from './AddSkillModal'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'

export default function SkillsTab({ resourceId, companyId, can }) {
  const [skills, setSkills] = useState([])
  const skillModal = useModal()

  const {
    proficiency_choice: proficiencyChoice = {},
    skill: utilsSkills = [],
  } = useModuleUtils(
    resourceApi.skillUtils,
    {
      proficiency_choice: { default: {}, deps: [companyId] },
      skill: { default: [], deps: [companyId] },
    },
    {
      companyId,
      setSelectedCompany: () => {},
      urlKey: 'company_id',
      skipMount: true,
    }
  )

  const skillOptions = useOpt(utilsSkills, 'id', 'name')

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

  const [editingRecord, setEditingRecord] = useState(null)

  const handleAddSkill = () => {
    setEditingRecord(null)
    skillModal.show()
  }

  const editSkill = (rs) => {
    setEditingRecord(rs)
    skillModal.show()
  }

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
    onEdit: editSkill,
    onDelete: removeSkill,
    onHistory: (rs) => openHistory(() => resourceApi.skillHistory(rs.skill), `Skill Map: ${rs.skill_name || rs.name || 'Skill'}`)
  })

  return (
    <>
      <div className="d-flex justify-content-end gap-2 mb-2">
        {can.update && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={handleAddSkill}>
            Add Skill
          </AppButton>
        )}
        {(can.auditViewModel) && (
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
        onHide={() => {
          skillModal.hide()
          setEditingRecord(null)
        }}
        resourceId={resourceId}
        skillOptions={skillOptions}
        proficiencyChoice={proficiencyChoice}
        editingRecord={editingRecord}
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
