'use client'

import { useState, useEffect } from 'react'
import { Modal, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { resourceApi } from '../../utils/resourceApi'

const PROFICIENCY = ['beginner', 'intermediate', 'advanced', 'expert'].map((v) => ({
  value: v,
  label: v.charAt(0).toUpperCase() + v.slice(1)
}))

export default function AddSkillModal({ show, onHide, resourceId, skillOptions, onSuccess }) {
  const [skill, setSkill] = useState('')
  const [proficiency, setProficiency] = useState('intermediate')
  const [certified, setCertified] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setSkill('')
      setProficiency('intermediate')
      setCertified(false)
    }
  }, [show])

  const submit = async (e) => {
    e.preventDefault()
    if (!skill) return showToast('Select a skill.', 'danger')
    setSubmitting(true)

    const scoreMap = {
      beginner: 1,
      intermediate: 2,
      advanced: 3,
      expert: 4
    }

    try {
      await resourceApi.addSkill(resourceId, {
        skill,
        proficiency,
        proficiency_score: scoreMap[proficiency] || 2,
        certified,
        certified_until: null,
        source: 'manual'
      })
      showToast('Skill added.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add skill.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Add Skill</Modal.Title>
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
            />
          </div>
          <div className="mb-3">
            <UniversalSearchableDropdown
              options={PROFICIENCY}
              value={proficiency}
              label="Proficiency"
              onChange={(e) => setProficiency(e.target.value)}
              showIcon={false}
              hidePlaceholderOption
            />
          </div>
          <Form.Check
            type="switch"
            id="sk-cert"
            label="Certified"
            checked={certified}
            onChange={(e) => setCertified(e.target.checked)}
          />
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" loading={submitting}>
            Add
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
