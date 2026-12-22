'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  CrudModal,
  GlobalDropdown,
  RHFDatePicker,
  RHFTextInput,
  RHFTextarea,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core'
import { portfolioApi, programApi } from '../../../utils/structureApi'

function buildStructureSchema(isPortfolio) {
  return z.object({
    name: z.string().trim().min(1, 'Name is required.'),
    manager: z
      .union([z.string(), z.number()])
      .refine((v) => String(v ?? '').trim().length > 0, {
        message: isPortfolio ? 'Portfolio Manager is required.' : 'Program Manager is required.',
      }),
    status: z.string().default('draft'),
    start_date: z.string().optional().default(''),
    end_date: z.string().optional().default(''),
    description: z.string().optional().default(''),
    portfolio: z.union([z.string(), z.number()]).optional().default(''),
    strategic_intent: z.string().optional().default(''),
  })
}

/**
 * Reusable RHF/Zod modal for creating/editing Portfolios and Programs.
 * @param {'portfolio' | 'program'} type
 */
const StructureModal = ({
  show,
  onHide,
  companyId,
  type = 'portfolio',
  record = null,
  portfolioOptions = [],
  defaultPortfolio = '',
  onSuccess = () => {},
}) => {
  const isPortfolio = type === 'portfolio'
  const isEdit = Boolean(record)
  const [submitting, setSubmitting] = useState(false)

  const schema = useMemo(() => buildStructureSchema(isPortfolio), [isPortfolio])

  const defaultValues = useMemo(
    () => ({
      name: record?.name || '',
      manager: isPortfolio ? record?.owner || '' : record?.manager || '',
      status: record?.status || 'draft',
      start_date: isPortfolio ? record?.start_date || '' : '',
      end_date: isPortfolio ? record?.end_date || '' : '',
      description: isPortfolio ? record?.description || '' : '',
      portfolio: !isPortfolio
        ? record?.portfolio
          ? String(record.portfolio)
          : defaultPortfolio
          ? String(defaultPortfolio)
          : ''
        : '',
      strategic_intent: !isPortfolio ? record?.strategic_intent || '' : '',
    }),
    [record, isPortfolio, defaultPortfolio]
  )

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues,
  })

  useEffect(() => {
    if (show) {
      form.reset(defaultValues)
    }
  }, [show, defaultValues, form])

  const activeUtilsApi = isPortfolio ? portfolioApi.utils : programApi.utils
  const watchedPortfolio = form.watch('portfolio')

  const handleValidSubmit = async (values) => {
    setSubmitting(true)
    try {
      let res
      if (isPortfolio) {
        const body = {
          name: values.name.trim(),
          owner: values.manager,
          status: values.status,
          start_date: values.start_date || null,
          end_date: values.end_date || null,
          description: values.description || '',
        }
        res = isEdit
          ? await portfolioApi.update(record.id, body)
          : await portfolioApi.create({ company: companyId, ...body })
      } else {
        const body = {
          name: values.name.trim(),
          portfolio: values.portfolio || null,
          status: values.status,
          strategic_intent: values.strategic_intent || '',
          manager: values.manager,
        }
        res = isEdit
          ? await programApi.update(record.id, body)
          : await programApi.create({ company: companyId, ...body })
      }

      const entityName = isPortfolio ? 'Portfolio' : 'Program'
      showToast(`${entityName} ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      const entityName = isPortfolio ? 'portfolio' : 'program'
      handleFormError(err, form, `Failed to save ${entityName}.`)
    } finally {
      setSubmitting(false)
    }
  }

  const modalTitle = isEdit
    ? `Edit ${isPortfolio ? 'Portfolio' : 'Program'}`
    : `Create ${isPortfolio ? 'Portfolio' : 'Program'}`

  const iconName = isPortfolio ? 'solar:folder-with-files-broken' : 'solar:folder-broken'

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={modalTitle}
      icon={iconName}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : isPortfolio ? 'Create Portfolio' : 'Create Program'}
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="name"
            label="Name"
            required
            placeholder={isPortfolio ? 'e.g. Infrastructure' : 'e.g. Bridges 2026'}
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <Controller
            control={form.control}
            name="manager"
            render={({ field, fieldState }) => (
              <GlobalDropdown
                type="employee"
                utilsApi={activeUtilsApi}
                companyId={companyId}
                enabled={show}
                value={field.value}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder={
                  isPortfolio ? 'Select portfolio manager...' : 'Select program manager...'
                }
                emptyPlaceholder="Type to search employees..."
                label={isPortfolio ? 'Portfolio Manager' : 'Program Manager'}
                required
                initialLabel={isPortfolio ? record?.owner_name : record?.manager_name}
                valueKey="employee_id"
                labelKey={(emp) =>
                  emp?.employee_full_name
                    ? `${emp.employee_full_name} (${emp.employee_id})`
                    : emp?.employee_id || ''
                }
                isInvalid={Boolean(fieldState.error)}
                errorMessage={fieldState.error?.message}
                disabled={submitting}
              />
            )}
          />
        </Col>

        {isPortfolio ? (
          <>
            <Col md={12}>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <GlobalDropdown
                    type="status"
                    utilsApi={activeUtilsApi}
                    isStatic
                    enabled={show}
                    value={field.value}
                    label="Status"
                    onChange={(e) => field.onChange(readEventValue(e))}
                    hidePlaceholderOption
                    isClearable={false}
                    disabled={submitting}
                  />
                )}
              />
            </Col>
            <Col md={6}>
              <RHFDatePicker
                control={form.control}
                name="start_date"
                label="Start Date"
                disabled={submitting}
              />
            </Col>
            <Col md={6}>
              <RHFDatePicker
                control={form.control}
                name="end_date"
                label="End Date"
                disabled={submitting}
              />
            </Col>
          </>
        ) : (
          <>
            <Col md={6}>
              <Controller
                control={form.control}
                name="portfolio"
                render={({ field }) => (
                  <GlobalDropdown
                    type="portfolio"
                    utilsApi={programApi.utils}
                    apiKey="portfolio"
                    responseKey="portfolios"
                    searchParam="portfolio_search"
                    pageParam="portfolios_page"
                    requiresCompany
                    companyId={companyId}
                    enabled={show && !isPortfolio}
                    initialLabel={
                      record?.portfolio_name ||
                      portfolioOptions.find((o) => String(o.value) === String(watchedPortfolio))
                        ?.label
                    }
                    value={field.value}
                    label="Portfolio"
                    onChange={(e) => field.onChange(readEventValue(e))}
                    placeholder="Unassigned"
                    valueKey="id"
                    labelKey={(p) => (p?.code ? `${p.name} (${p.code})` : p?.name || '')}
                    disabled={submitting}
                  />
                )}
              />
            </Col>
            <Col md={6}>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <GlobalDropdown
                    type="status"
                    utilsApi={programApi.utils}
                    isStatic
                    enabled={show}
                    value={field.value}
                    label="Status"
                    onChange={(e) => field.onChange(readEventValue(e))}
                    hidePlaceholderOption
                    isClearable={false}
                    disabled={submitting}
                  />
                )}
              />
            </Col>
          </>
        )}

        <Col md={12}>
          <RHFTextarea
            control={form.control}
            name={isPortfolio ? 'description' : 'strategic_intent'}
            label={isPortfolio ? 'Description' : 'Strategic Intent'}
            rows={2}
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  )
}

export default StructureModal
