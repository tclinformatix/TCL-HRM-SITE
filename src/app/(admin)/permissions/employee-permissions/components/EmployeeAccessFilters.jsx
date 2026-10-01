'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'

import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const EMPTY = []

/**
 * Company -> location -> department cascade for the employee list.
 *
 * Locations and departments narrow to the selected company, so the picker never
 * offers a combination that yields nothing. The options come with the
 * permission directory — derived from the employees actually listed — instead
 * of three lookup calls, one of which (departments) took ~2.7s on its own.
 *
 * @param {Object} options - { companies: [{id,name}], locations|departments: [{id,name,company_ids}] }
 */
const EmployeeAccessFilters = ({ filters, onChange, options = {} }) => {
  const companies = options.companies ?? EMPTY
  const locations = options.locations ?? EMPTY
  const departments = options.departments ?? EMPTY

  const toOptions = (rows) => rows.map((row) => ({ value: String(row.id), label: row.name }))

  const inCompany = (row) =>
    !filters.company || (row.company_ids || []).some((id) => String(id) === String(filters.company))

  const companyOptions = useMemo(() => toOptions(companies), [companies])

  const locationOptions = useMemo(
    () => toOptions(locations.filter(inCompany)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locations, filters.company],
  )

  const departmentOptions = useMemo(
    () => toOptions(departments.filter(inCompany)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [departments, filters.company],
  )

  const appliedFilters = useMemo(() => {
    const applied = []
    const labelFor = (list, value) => list.find((o) => o.value === String(value))?.label
    if (filters.company) applied.push({ key: 'company', label: `Company: ${labelFor(companyOptions, filters.company) ?? filters.company}` })
    if (filters.location) applied.push({ key: 'location', label: `Location: ${labelFor(locationOptions, filters.location) ?? filters.location}` })
    if (filters.department) applied.push({ key: 'department', label: `Department: ${labelFor(departmentOptions, filters.department) ?? filters.department}` })
    return applied
  }, [filters, companyOptions, locationOptions, departmentOptions])

  const set = (key, value) => {
    const next = { ...filters, [key]: value }
    // Changing company invalidates the narrower selections beneath it.
    if (key === 'company') {
      next.location = ''
      next.department = ''
    }
    onChange(next)
  }

  return (
    <FilterContainer
      activeFilterCount={appliedFilters.length}
      appliedFilters={appliedFilters}
      onRemoveFilter={(key) => set(key, '')}>
      <Row className="g-2">
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Company"
            options={companyOptions}
            value={filters.company}
            onChange={(event) => set('company', event?.target?.value ?? '')}
            placeholder="All companies"
            isClearable
          />
        </Col>
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Location"
            options={locationOptions}
            value={filters.location}
            onChange={(event) => set('location', event?.target?.value ?? '')}
            placeholder="All locations"
            isClearable
          />
        </Col>
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Department"
            options={departmentOptions}
            value={filters.department}
            onChange={(event) => set('department', event?.target?.value ?? '')}
            placeholder="All departments"
            isClearable
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default EmployeeAccessFilters
