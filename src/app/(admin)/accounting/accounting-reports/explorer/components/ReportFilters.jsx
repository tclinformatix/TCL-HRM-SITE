import { useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import {
  AppButton,
  IconifyIcon,
  UniversalDatePicker,
  UniversalSearchableDropdown,
  readEventValue,
} from '@/core'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

/**
 * Filter card for the GL / Financial Reporting screen.
 * Company + reporting date window + account (trial-balance root) picker.
 * Same layout language as RequisitionFilters / JournalEntryTab filters.
 */
const ReportFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  accountOptions = [],
  account = '',
  onAccountChange = () => {},
  accountsLoading = false,
  startDate = '',
  endDate = '',
  onDateChange = () => {},
  onExport,
  exporting = false,
  canExport = false,
}) => {
  const filterFieldMeta = [
    { key: 'start_date', label: 'Date From', value: startDate },
    { key: 'end_date', label: 'Date To', value: endDate },
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ value }) => value !== '' && value !== null && value !== undefined)
      .map(({ key, label, value }) => ({ key, label, value }))
  }, [startDate, endDate])

  const activeFilterCount = appliedFilters.length

  const handleRemoveFilter = (key) => onDateChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        {companyOptions.length > 1 && (
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={companyOptions}
              value={company}
              label="Company"
              required
              isClearable={false}
              showIcon={false}
              data-company-filter="true"
              onChange={(e) => onCompanyChange(readEventValue(e))}
              placeholder="Select company…"
            />
          </Col>
        )}

        {/* Account (trial-balance root) */}
        <Col xs={12} sm={6} md={4} lg={5} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={accountOptions}
            value={account}
            label="Account"
            required
            onChange={(e) => onAccountChange(e.target.value)}
            placeholder={accountsLoading ? 'Loading accounts…' : 'Select a control account…'}
            showIcon={false}
            disabled={!company || accountsLoading}
          />
        </Col>

        {/* Date window — From must not exceed To and vice-versa */}
        {[
          ['start_date', 'Date From', startDate, { max: endDate || undefined }],
          ['end_date', 'Date To', endDate, { min: startDate || undefined }],
        ].map(([key, label, value, bounds]) => (
          <Col key={key} xs={6} sm={6} md={2} lg={2} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">{label}</Form.Label>
              <UniversalDatePicker
                type="date"
                value={value}
                min={bounds.min}
                max={bounds.max}
                onChange={(e) => onDateChange(key, e.target.value)}
                disabled={!company}
                style={{ height: 38 }}
              />
            </div>
          </Col>
        ))}
      </Row>

      <FilterActionButtons
        className="mt-2"
        showReset={false}
      >
        {canExport && (
          <AppButton
            variant="success"
            size="sm"
            onClick={onExport}
            disabled={!company || !account || exporting}
            className="d-inline-flex align-items-center gap-1"
            style={{ height: 38 }}
          >
            <IconifyIcon icon={exporting ? 'solar:refresh-broken' : 'solar:download-broken'} className={exporting ? 'spin' : ''} />
            {exporting ? 'Preparing…' : 'Export PDF'}
          </AppButton>
        )}
      </FilterActionButtons>
    </FilterContainer>
  )
}

export default ReportFilters
