'use client'

import { useState, useEffect, useCallback } from 'react'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { resourceApi } from '../../utils/resourceApi'
import useResourceSkillTableConfig from '../../hooks/useResourceSkillTableConfig'
import AddSkillModal from './AddSkillModal'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

export default function SkillsTab({ resourceId, companyId, can }) {
  const [skills, setSkills] = useState([])
  const skillModal = useModal()

  const {
    proficiency_choice: proficiencyChoice = {},
    skill: utilsSkills = [],
  } = useModuleUtils(
    resourceApi.skillUtils,
    {
      proficiency_choice: {
 default: {},
deps: [companyId] 
},
      skill: {
 default: [],
deps: [companyId] 
},
    },
    {
      companyId,
      setSelectedCompany: () => {},
      urlKey: 'company_id',
      skipMount: true,
    }
  )

  const skillOptions = useOpt(utilsSkills, 'id', 'name')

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
  const [deletingRecord, setDeletingRecord] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const deleteModal = useModal()

  const handleAddSkill = () => {
    setEditingRecord(null)
    skillModal.show()
  }

  const editSkill = (rs) => {
    setEditingRecord(rs)
    skillModal.show()
  }

  const initiateRemoveSkill = (rs) => {
    setDeletingRecord(rs)
    deleteModal.show()
  }

  const handleConfirmDelete = async () => {
    if (!deletingRecord) return
    setIsDeleting(true)
    try {
      await resourceApi.removeSkill(resourceId, deletingRecord.id)
      showToast('Skill removed.', 'success')
      loadSkills()
      deleteModal.hide()
      setDeletingRecord(null)
    } catch (err) {
      showToast(err.message || 'Failed to remove skill.', 'danger')
    } finally {
      setIsDeleting(false)
    }
  }

  const { columns, actions } = useResourceSkillTableConfig({
    can,
    onEdit: editSkill,
    onDelete: initiateRemoveSkill,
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
            onClick={() => openHistory(() => resourceApi.skillModelHistory(), 'Skill Mapping History', true)}
          />
        )}
      </div>

      <TableView
        data={skills}
        columns={columns}
        actions={actions}
        can={can}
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

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={() => {
          deleteModal.hide()
          setDeletingRecord(null)
        }}
        onConfirm={handleConfirmDelete}
        submitting={isDeleting}
        itemName={deletingRecord ? deletingRecord.skill_name || deletingRecord.name || 'Skill' : ''}
      />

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
