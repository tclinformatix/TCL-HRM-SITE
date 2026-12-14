'use client'

import { useEffect, useState } from 'react'
import { Form } from 'react-bootstrap'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  CrudModal,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core'
import useModuleUtils from '@/hooks/useModuleUtils'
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

  const { fetchProjects } = useModuleUtils(
    programApi.utils,
    {
      projects: {
        default: {},
        deps: [show, companyId],
        paginated: true,
      },
    },
    { skipMount: true, companyId, useParamsObject: true }
  )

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
          <UniversalSearchableDropdown
            fetchOptions={fetchProjects}
            value={field.value}
            label="Project"
            onChange={(e) => field.onChange(readEventValue(e))}
            placeholder="Select a project"
            required
            showIcon={false}
            valueKey="project_code"
            labelKey="{project_name} ({project_code})"
            error={fieldState.error?.message}
            disabled={submitting}
          />
        )}
      />
      <Form.Text muted>A project can belong to at most one program.</Form.Text>
    </CrudModal>
  )
}

export default AttachProjectModal
