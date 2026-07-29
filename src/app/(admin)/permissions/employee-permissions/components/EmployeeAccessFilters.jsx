'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'

import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { directoryApi } from '../../utils/permissionApi'

/**
 * Company -> location -> department cascade for the employee list.
 *
 * Locations and departments narrow to the selected company, so the picker never
 * offers a combination that yields nothing.
 */
const EmployeeAccessFilters = ({ filters, onChange }) => {
  const [companies, setCompanies] = useState([])
  const [locations, setLocations] = useState([])
  const [departments, setDepartments] = useState([])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const [companyData, locationData, departmentData] = await Promise.all([
          directoryApi.getCompanies(),
          directoryApi.getLocations(),
          directoryApi.getDepartments(),
        ])
        if (cancelled) return
        setCompanies(Array.isArray(companyData) ? companyData : (companyData?.results ?? []))
        setLocations(Array.isArray(locationData) ? locationData : (locationData?.results ?? []))
        setDepartments(
          Array.isArray(departmentData) ? departmentData : (departmentData?.results ?? []),
        )
      } catch {
        // The filters are an optional narrowing aid; the list still works
        // unfiltered, so a lookup failure shouldn't surface as an error toast.
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const toOptions = (rows) => rows.map((row) => ({ value: String(row.id), label: row.name }))

  const companyOptions = useMemo(() => toOptions(companies), [companies])

  const locationOptions = useMemo(
    () =>
      toOptions(
        filters.company
          ? locations.filter((l) => String(l.company ?? l.company_id) === String(filters.company))
          : locations,
      ),
    [locations, filters.company],
  )

  const departmentOptions = useMemo(
    () =>
      toOptions(
        filters.company
          ? departments.filter((d) => String(d.company ?? d.company_id) === String(filters.company))
          : departments,
      ),
    [departments, filters.company],
  )

  const appliedFilters = useMemo(() => {
    const applied = []
    const labelFor = (options, value) => options.find((o) => o.value === String(value))?.label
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
            onChange={(value) => set('company', value ?? '')}
            placeholder="All companies"
            isClearable
          />
        </Col>
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Location"
            options={locationOptions}
            value={filters.location}
            onChange={(value) => set('location', value ?? '')}
            placeholder="All locations"
            isClearable
          />
        </Col>
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Department"
            options={departmentOptions}
            value={filters.department}
            onChange={(value) => set('department', value ?? '')}
            placeholder="All departments"
            isClearable
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default EmployeeAccessFilters
