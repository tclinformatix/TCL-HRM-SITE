'use client'

import { useEffect, useState } from 'react'
import { Form } from 'react-bootstrap'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  CrudModal,
  GlobalDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core'
import { programApi } from '../../../utils/structureApi'

const attachProjectSchema = z.object({
  project_code: z.string().trim().min(1, 'Select a project.'),
})

/**
 * Attach a company project to a program. Rejects projects already in another program with the
 * backend's clear message ("Project is already attached to this program." / one-program rule).
 */
const AttachProjectModal = ({ show, onHide, program, companyId, onSuccess = () => {} }) => {
  const [submitting, setSubmitting] = useState(false)

  const form = useForm({
    resolver: zodResolver(attachProjectSchema),
    defaultValues: { project_code: '' },
  })

  useEffect(() => {
    if (show) {
      form.reset({ project_code: '' })
    }
  }, [show, form])

  const handleValidSubmit = async ({ project_code }) => {
    setSubmitting(true)
    try {
      await programApi.attachProject(program.id, project_code)
      showToast('Project attached.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      handleFormError(err, form, 'Failed to attach project.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Attach Project ${program?.name ? `to ${program.name}` : ''}`}
      icon="solar:link-broken"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Attach Project"
    >
      <Controller
        control={form.control}
        name="project_code"
        render={({ field, fieldState }) => (
          <GlobalDropdown
            type="project"
            utilsApi={programApi.utils}
            apiKey="project"
            responseKey="projects"
            searchParam="project_search"
            pageParam="projects_page"
            requiresCompany
            companyId={companyId}
            enabled={show}
            value={field.value}
            label="Project"
            onChange={(e) => field.onChange(readEventValue(e))}
            placeholder="Select a project"
            required
            valueKey="project_code"
            labelKey={(p) =>
              p?.project_code ? `${p.project_name} (${p.project_code})` : p?.project_name || ''
            }
            isInvalid={Boolean(fieldState.error)}
            errorMessage={fieldState.error?.message}
            disabled={submitting}
          />
        )}
      />
      <Form.Text muted>A project can belong to at most one program.</Form.Text>
    </CrudModal>
  )
}

export default AttachProjectModal
