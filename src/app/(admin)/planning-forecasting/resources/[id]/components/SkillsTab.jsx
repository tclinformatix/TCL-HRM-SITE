'use client'

import { useState, useEffect, useCallback } from 'react'
import { Badge, Modal, Form, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { resourceApi, skillApi } from '../../utils/resourceApi'

const PROFICIENCY = ['beginner', 'intermediate', 'advanced', 'expert'].map((v) => ({
  value: v,
  label: v.charAt(0).toUpperCase() + v.slice(1)
}))

export default function SkillsTab({ resourceId, companyId, can }) {
  const [skills, setSkills] = useState([])
  const [skillOptions, setSkillOptions] = useState([])
  const skillModal = useModal()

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

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.update && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={skillModal.show}>
            Add Skill
          </AppButton>
        )}
      </div>

      {skills.length === 0 ? (
        <span className="text-muted small">No skills mapped.</span>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Skill</th>
              <th>Category</th>
              <th className="text-center">Proficiency</th>
              <th className="text-center">Certified</th>
              {can.update && <th className="text-end">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {skills.map((s) => (
              <tr key={s.id}>
                <td className="fw-medium">{s.skill_name || s.name || '—'}</td>
                <td>{s.skill_category || s.category || '—'}</td>
                <td className="text-center">
                  <Badge bg="info" className="text-capitalize">
                    {s.proficiency}
                  </Badge>
                  {s.proficiency_score != null && (
                    <span className="text-muted small ms-1">({s.proficiency_score})</span>
                  )}
                </td>
                <td className="text-center">
                  {s.certified ? (
                    <Badge bg="success">
                      Yes{s.certified_until ? ` · ${formatDate(s.certified_until)}` : ''}
                    </Badge>
                  ) : (
                    '—'
                  )}
                </td>
                {can.update && (
                  <td className="text-end">
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      icon="solar:trash-bin-trash-broken"
                      onClick={() => removeSkill(s)}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <AddSkillModal
        show={skillModal.open}
        onHide={skillModal.hide}
        resourceId={resourceId}
        skillOptions={skillOptions}
        onSuccess={loadSkills}
      />
    </>
  )
}

const AddSkillModal = ({ show, onHide, resourceId, skillOptions, onSuccess }) => {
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
    try {
      await resourceApi.addSkill(resourceId, { skill, proficiency, certified })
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
