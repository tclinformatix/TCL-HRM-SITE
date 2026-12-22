'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import { useQuery } from '@tanstack/react-query'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalMultiSelectDropdown from '@/components/form/UniversalMultiSelectDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import DateInput from '@/components/ui/DateInput'

const RemoteReportSelect = ({
  filter,
  companyId,
  parent,
  locked,
  parentValue,
  reportApi,
  value,
  initialLabel,
  onChange,
}) => {
  const extraParams = useMemo(
    () => (filter.dependsOnParam && parentValue ? { [filter.dependsOnParam]: parentValue } : {}),
    [filter.dependsOnParam, parentValue]
  )

  const canFetch = Boolean(!locked && companyId && reportApi?.lookup && filter.lookupPath)

  const { data, isLoading } = useQuery({
    queryKey: ['report-filter-lookup', filter.lookupPath, companyId, extraParams],
    queryFn: () => reportApi.lookup(filter.lookupPath, { company_id: companyId, ...extraParams }, '', 1),
    enabled: canFetch,
    staleTime: 5 * 60 * 1000,
  })

  const eagerOptions = useMemo(
    () => data?.results || (Array.isArray(data) ? data : []),
    [data]
  )

  const fetchOptions = useCallback(
    (search, page) => reportApi.lookup(filter.lookupPath, { company_id: companyId, ...extraParams }, search, page),
    [reportApi, filter.lookupPath, companyId, extraParams]
  )

  return (
    <UniversalSearchableDropdown
      className="w-100"
      valueKey="id"
      labelKey="label"
      options={eagerOptions}
      loading={isLoading}
      hasMore={Boolean(data?.next)}
      nextUrl={data?.next || null}
      fetchOptions={canFetch ? fetchOptions : undefined}
      value={value}
      initialLabel={initialLabel}
      label={filter.label}
      onChange={onChange}
      placeholder={locked ? `Select ${parent.label} first` : (filter.placeholder || 'Search…')}
      disabled={locked || !companyId}
      showIcon={false}
    />
  )
}

/**
 * ReportFilterPanel — renders whatever filters the backend registry declares for
 * the selected report. Nothing here is report-specific, so a new report needs no
 * frontend change.
 *
 * A filter with `remote: true` is backed by a paginated/searchable lookup
 * endpoint (`filter.lookupPath`, under `<basePath>/lookups/`) instead of the
 * full option list `options` carries — its options are never downloaded up
 * front, so `reportApi` (the same client the page already uses for preview/
 * export calls) must be passed in to reach that endpoint.
 */
const ReportFilterPanel = ({
  report,
  companyId,
  companyOptions,
  onCompanyChange,
  options = {},
  values = {},
  onChange,
  reportApi,
}) => {
  const filters = report?.filters || []

  const optionsFor = (source) =>
    (options[source] || []).map((entry) => ({
      value: String(entry.id ?? entry.value ?? ''),
      label: entry.name || entry.label || entry.code || String(entry.id ?? ''),
    }))

  // Remote-loaded filters hold no local options array, so the applied-filter
  // chip label can't be looked up from one — remember the label picked for
  // each, same idiom as MaterialIssueFilters' `pickedLabels`.
  const [pickedLabels, setPickedLabels] = useState({})

  useEffect(() => {
    setPickedLabels({})
  }, [report?.slug, companyId])

  const applied = filters
    .filter((filter) => values[filter.key] !== undefined && values[filter.key] !== '' && values[filter.key] !== false)
    .map((filter) => {
      const raw = values[filter.key]
      let label = String(raw)
      if (filter.type === 'multiselect') {
        // The stored value is a comma-separated id list, which is meaningless as a chip —
        // show how many are picked and let the open list show which.
        const picked = String(raw).split(',').filter(Boolean)
        const names = optionsFor(filter.source)
        label = picked.length === 1
          ? (names.find((option) => option.value === picked[0])?.label || picked[0])
          : `${picked.length} selected`
      } else if (filter.remote) {
        label = pickedLabels[filter.key] || label
      } else if (filter.source) {
        label = optionsFor(filter.source).find((option) => option.value === String(raw))?.label || label
      } else if (filter.type === 'boolean') {
        label = 'Yes'
      }
      return { key: filter.key, label: filter.label, value: label }
    })

  // A filter with `dependsOn` (e.g. cost_center/project_work depending on
  // project) is meaningless until its parent has a value — its option list
  // comes back empty from the backend either way, but disabling it here also
  // makes the reason visible instead of just showing "no results".
  const changeValue = (key, value) => {
    onChange(key, value)
    filters
      .filter((entry) => entry.dependsOn === key)
      .forEach((dependent) => onChange(dependent.key, dependent.type === 'boolean' ? false : ''))
  }

  const clearFilter = (key) => {
    const filter = filters.find((entry) => entry.key === key)
    changeValue(key, filter?.type === 'boolean' ? false : '')
  }

  const renderFilter = (filter) => {
    if (filter.type === 'multiselect') {
      const picked = String(values[filter.key] || '').split(',').filter(Boolean)
      const items = optionsFor(filter.source).map((option) => ({
        id: option.value, name: option.label,
      }))
      return (
        <UniversalMultiSelectDropdown
          items={items}
          selectedIds={picked}
          onChange={(nextIds) => changeValue(filter.key, nextIds.join(','))}
          label={filter.label}
          placeholder={filter.placeholder || 'All'}
          searchPlaceholder="Search…"
          emptyText="No options available"
          className="w-100"
        />
      )
    }
    if (filter.type === 'select' && filter.remote) {
      const parent = filter.dependsOn && filters.find((entry) => entry.key === filter.dependsOn)
      const parentValue = filter.dependsOn ? values[filter.dependsOn] : ''
      const locked = Boolean(parent) && !parentValue
      return (
        <RemoteReportSelect
          key={`${filter.key}-${companyId}-${parentValue || ''}`}
          filter={filter}
          companyId={companyId}
          parent={parent}
          locked={locked}
          parentValue={parentValue}
          reportApi={reportApi}
          value={values[filter.key] || ''}
          initialLabel={pickedLabels[filter.key]}
          onChange={(e, picked) => {
            setPickedLabels((prev) => ({ ...prev, [filter.key]: picked?.label || '' }))
            changeValue(filter.key, e.target.value)
          }}
        />
      )
    }
    if (filter.type === 'select') {
      const parent = filter.dependsOn && filters.find((entry) => entry.key === filter.dependsOn)
      const locked = Boolean(parent) && !values[filter.dependsOn]
      return (
        <UniversalSearchableDropdown
          className="w-100"
          options={locked ? [] : optionsFor(filter.source)}
          value={values[filter.key] || ''}
          label={filter.label}
          onChange={(e) => changeValue(filter.key, e.target.value)}
          placeholder={locked ? `Select ${parent.label} first` : (filter.placeholder || 'All')}
          disabled={locked}
          showIcon={false}
        />
      )
    }
    // DD-MM-YYYY, not the browser's locale — see `DateInput`. The value it
    // reads and writes is still ISO, which is what the backend parses.
    if (filter.type === 'date') {
      return (
        <DateInput
          id={`report-filter-${filter.key}`}
          label={filter.label}
          value={values[filter.key] || ''}
          onChange={(iso) => changeValue(filter.key, iso)}
        />
      )
    }
    if (filter.type === 'boolean') {
      return (
        <Form.Check
          type="switch"
          id={`report-filter-${filter.key}`}
          className="mt-2 mt-sm-4"
          label={filter.label}
          checked={Boolean(values[filter.key])}
          onChange={(e) => changeValue(filter.key, e.target.checked)}
        />
      )
    }
    return (
      <Form.Group>
        <Form.Label className="fs-13 fw-semibold text-muted mb-1">{filter.label}</Form.Label>
        <Form.Control
          type="text"
          size="sm"
          placeholder={filter.placeholder || ''}
          value={values[filter.key] || ''}
          onChange={(e) => changeValue(filter.key, e.target.value)}
        />
      </Form.Group>
    )
  }

  const isCompanyFilterVisible = companyOptions && companyOptions.length > 1;

  return (
    <FilterContainer
      sticky={false}
      activeFilterCount={applied.length}
      appliedFilters={applied}
      onRemoveFilter={clearFilter}>
      <Row className="g-2 align-items-end">
        {isCompanyFilterVisible && (
          <Col xs={12} sm={6} md={4} lg={3}>
            <UniversalSearchableDropdown
              className="w-100"
              options={companyOptions}
              value={companyId}
              label="Company"
              placeholder="Select company…"
              onChange={(e) => onCompanyChange(e.target.value)}
              showIcon={false}
              isClearable={false}
            />
          </Col>
        )}
        {filters.map((filter) => (
          <Col key={filter.key} xs={12} sm={6} md={4} lg={3}>
            {renderFilter(filter)}
          </Col>
        ))}
      </Row>
    </FilterContainer>
  )
}

export default ReportFilterPanel
