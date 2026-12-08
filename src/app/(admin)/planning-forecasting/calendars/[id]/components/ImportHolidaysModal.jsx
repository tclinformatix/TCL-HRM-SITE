'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import {
  CrudModal,
  RHFSwitch,
  RHFTextarea,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core'
import InfoAlert from '@/components/ui/InfoAlert'
import { calendarApi } from '../../utils/calendarApi'
import { importHolidaysSchema } from '../../config/form.config'
import { parseImportHolidaysCsv } from '../../utils/calendarUtils'

export default function ImportHolidaysModal({ show, onHide, calendarId, onSuccess }) {
  const form = useForm({
    resolver: zodResolver(importHolidaysSchema),
    defaultValues: {
      from_hrm: true,
      raw: '',
    },
  })

  const { watch, reset } = form
  const fromHrm = watch('from_hrm')

  useEffect(() => {
    if (show) {
      reset({ from_hrm: true, raw: '' })
    }
  }, [show, reset])

  const importMutation = useMutation({
    mutationFn: (holidays) => calendarApi.importHolidays(calendarId, holidays),
    onSuccess: (res) => {
      const d = res?.data ?? res
      showToast(`Imported ${d?.created ?? 0}, skipped ${d?.skipped ?? 0}.`, 'success')
      onSuccess?.()
      onHide?.()
    },
    onError: (err) => {
      handleFormError(err, form, 'Import failed.')
    },
  })

  const handleSubmit = (values) => {
    const holidays = values.from_hrm ? null : parseImportHolidaysCsv(values.raw)
    importMutation.mutate(holidays)
  }

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Import Holidays"
      icon="solar:import-broken"
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={importMutation.isPending}
      submitLabel="Import"
      submitIcon="solar:import-broken"
    >
      <RHFSwitch name="from_hrm" label="Pull from HRM" className="mb-3" />

      {!fromHrm ? (
        <RHFTextarea
          name="raw"
          label="Paste list (one per line: YYYY-MM-DD, Name)"
          rows={5}
          required
          placeholder={'2026-12-16, Victory Day\n2026-03-26, Independence Day'}
        />
      ) : (
        <InfoAlert variant="info" className="mb-0">
          Holidays will be fetched from HRM for this company. Existing dates are skipped.
        </InfoAlert>
      )}
    </CrudModal>
  )
}
