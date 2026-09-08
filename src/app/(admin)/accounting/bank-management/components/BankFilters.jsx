import React, { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

/**
 * Shared filter card for the Bank Management tabs.
 * Company is required (the backend returns 400 without it). The optional `bank`
 * filter is shown only when `bankOptions` is provided (Bank Accounts tab).
 */
const BankFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  statusOptions = [],
  status = '',
  onStatusChange = () => {},
  bankOptions = null,
  bank = '',
  onBankChange = () => {},
  onResetFilters = () => {},
  createLabel,
  onCreate,
  canCreate = false,
  canAuditViewModel = false,
  onOpenHistory = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    return [status, bank].filter(Boolean).length
  }, [status, bank])

  const appliedFilters = useMemo(() => {
    const fields = [
      { key: 'status', label: 'Status', value: status, options: statusOptions },
      ...(bankOptions ? [{ key: 'bank', label: 'Bank', value: bank, options: bankOptions }] : []),
    ]
    return fields
      .filter(({ value }) => value !== '' && value !== null && value !== undefined)
      .map(({ key, label, value, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(value))?.label ?? value,
      }))
  }, [status, statusOptions, bank, bankOptions])

  const handleRemoveFilter = (key) => {
    if (key === 'status') onStatusChange('')
    if (key === 'bank') onBankChange('')
  }

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={handleRemoveFilter}
      sticky={false}
    >
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={bankOptions ? 4 : 6} md={bankOptions ? 4 : 4} lg={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company…"
          />
        </Col>

        {bankOptions && (
          <Col xs={12} sm={4} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={bankOptions}
              value={bank}
              label="Bank"
              onChange={(e) => onBankChange(e.target.value)}
              placeholder="All banks"
              showIcon={false}
              disabled={!company}
            />
          </Col>
        )}

        <Col xs={12} sm={bankOptions ? 4 : 6} md={bankOptions ? 4 : 4} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={statusOptions}
            value={status}
            label="Status"
            onChange={(e) => onStatusChange(e.target.value)}
            placeholder="All statuses"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showCreate={!!(canCreate && createLabel)}
            onCreate={onCreate}
            createLabel={createLabel}
            createDisabled={!company}
            showReset={true}
            onReset={onResetFilters}
            resetDisabled={activeFilterCount === 0}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            historyDisabled={!company}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default BankFilters
