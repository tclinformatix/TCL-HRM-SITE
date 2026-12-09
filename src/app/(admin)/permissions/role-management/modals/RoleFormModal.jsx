'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  CrudModal,
  RHFSwitch,
  RHFTextarea,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core'
import { roleApi } from '../../utils/permissionApi'

const roleSchema = z.object({
  name: z.string().trim().min(1, 'Role name is required.'),
  description: z.string().optional().default(''),
  is_active: z.boolean().default(true),
})

/**
 * Create / edit a role via standard CrudModal + RHF + Zod.
 */
const RoleFormModal = ({ show, onHide, role, onSaved }) => {
  const isEdit = Boolean(role?.id)

  const form = useForm({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      name: '',
      description: '',
      is_active: true,
    },
  })

  useEffect(() => {
    if (!show) return
    form.reset({
      name: role?.name ?? '',
      description: role?.description ?? '',
      is_active: role?.is_active ?? true,
    })
  }, [show, role, form])

  const onSubmit = async (values) => {
    try {
      const payload = {
        name: values.name.trim(),
        description: values.description ?? '',
        is_active: Boolean(values.is_active),
      }
      let saved
      if (isEdit) {
        saved = await roleApi.update(role.id, payload)
        showToast('Role updated successfully.', 'success')
      } else {
        saved = await roleApi.create(payload)
        showToast('Role created. Now choose what it can do.', 'success')
      }
      onSaved?.(saved, { created: !isEdit })
      onHide()
    } catch (err) {
      handleFormError(err, form.setError, {
        fallbackMessage: 'Failed to save role.',
      })
    }
  }

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit Role — ${role?.name}` : 'Create Role'}
      form={form}
      onSubmit={onSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create Role'}
      size="md">
      <div className="mb-3">
        <RHFTextInput
          name="name"
          label="Role Name"
          required
          placeholder="e.g. Finance Manager"
          autoFocus
        />
      </div>

      <div className="mb-3">
        <RHFTextarea
          name="description"
          label="Description"
          rows={3}
          placeholder="What is this role for? Who should have it?"
        />
      </div>

      <RHFSwitch
        name="is_active"
        id="role-is-active"
        label="Active"
      />
    </CrudModal>
  )
}

export default RoleFormModal
