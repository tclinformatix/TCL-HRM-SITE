'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useState, useEffect, useMemo } from 'react'
import { Modal, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { resourceApi } from '../../utils/resourceApi'

import useOpt from '@/hooks/useOpt'

export default function AddSkillModal({ show, onHide, resourceId, skillOptions, proficiencyChoice, editingRecord = null, onSuccess }) {
  const [skill, setSkill] = useState('')
  const [proficiency, setProficiency] = useState('intermediate')
  const [certified, setCertified] = useState(false)
  const [certifiedUntil, setCertifiedUntil] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const proficiencyOptions = useOpt(proficiencyChoice)

  const todayStr = useMemo(() => {
    const today = new Date()
    const yyyy = today.getFullYear()
    const mm = String(today.getMonth() + 1).padStart(2, '0')
    const dd = String(today.getDate()).padStart(2, '0')
    return `${yyyy}-${mm}-${dd}`
  }, [])

  useEffect(() => {
    if (show) {
      if (editingRecord) {
        setSkill(String(editingRecord.skill || ''))
        setProficiency(editingRecord.proficiency || 'intermediate')
        setCertified(!!editingRecord.certified)
        setCertifiedUntil(editingRecord.certified_until ? editingRecord.certified_until.split('T')[0] : '')
      } else {
        setSkill('')
        setProficiency('intermediate')
        setCertified(false)
        setCertifiedUntil('')
      }
    }
  }, [show, editingRecord])

  const submit = async (e) => {
    e.preventDefault()
    if (!skill) return showToast('Select a skill.', 'danger')
    
    if (certified) {
      if (!certifiedUntil) {
        return showToast('Certified Until date is required when certified.', 'danger')
      }
      if (certifiedUntil < todayStr) {
        return showToast('Certified Until date must be today or later.', 'danger')
      }
    }

    setSubmitting(true)

    try {
      if (editingRecord) {
        await resourceApi.updateSkill(resourceId, editingRecord.id, {
          proficiency,
          certified,
          certified_until: certified ? certifiedUntil : null,
          source: 'manual'
        })
        showToast('Skill updated.', 'success')
      } else {
        await resourceApi.addSkill(resourceId, {
          skill,
          proficiency,
          certified,
          certified_until: certified ? certifiedUntil : null,
          source: 'manual'
        })
        showToast('Skill added.', 'success')
      }
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || `Failed to ${editingRecord ? 'update' : 'add'} skill.`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">{editingRecord ? 'Edit Skill' : 'Add Skill'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <UniversalSearchableDropdown
              options={skillOptions}
              value={skill}
              label="Skill"
              onChange={(e) => setSkill(e.target.value)}
              placeholder="Select skill"
              required
              showIcon={false}
              disabled={!!editingRecord}
            />
          </div>
          <div className="mb-3">
            <UniversalSearchableDropdown
              options={proficiencyOptions}
              value={proficiency}
              label="Proficiency"
              onChange={(e) => setProficiency(e.target.value)}
              showIcon={false}
              hidePlaceholderOption
            />
          </div>
          <div className="mb-3">
            <Form.Check
              type="switch"
              id="sk-cert"
              label="Certified"
              checked={certified}
              onChange={(e) => setCertified(e.target.checked)}
            />
          </div>
          {certified && (
            <div className="mb-3">
              <Form.Label>Certified Until <span className="text-danger">*</span></Form.Label>
              <UniversalDatePicker
                type="date"
                value={certifiedUntil}
                min={todayStr}
                required
                onChange={(e) => setCertifiedUntil(e.target.value)}
              />
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" loading={submitting}>
            {editingRecord ? 'Save' : 'Add'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
