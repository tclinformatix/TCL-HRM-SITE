'use client';

import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import {
  GlobalDropdown,
  UniversalSearchableDropdown,
  guideAnchor,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import { readDropdownVal } from '../../_shared/accountingApiUtils';

const BankFilters = ({
  showCompany = false,
  companies = [],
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
  guideId = 'bank-management',
}) => {
  const activeFilterCount = useMemo(
    () => [status, bank].filter(Boolean).length,
    [status, bank]
  );

  const appliedFilters = useMemo(() => {
    const fields = [
      { key: 'status', label: 'Status', value: status, options: statusOptions },
      ...(bankOptions ? [{ key: 'bank', label: 'Bank', value: bank, options: bankOptions }] : []),
    ];
    return fields
      .filter(({ value }) => value !== '' && value !== null && value !== undefined)
      .map(({ key, label, value, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(value))?.label ?? value,
      }));
  }, [status, statusOptions, bank, bankOptions]);

  const handleRemoveFilter = (key) => {
    if (key === 'status') onStatusChange('');
    if (key === 'bank') onBankChange('');
  };

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={handleRemoveFilter}
      sticky={false}
      {...guideAnchor(`${guideId}.filters`)}
    >
      <Row className="g-2 align-items-stretch">
        {showCompany && (
          <Col
            xs={12}
            sm={bankOptions ? 4 : 6}
            md={4}
            lg={3}
            className="d-flex"
            {...guideAnchor(`${guideId}.filters.company`)}
          >
            <GlobalDropdown
              type="company"
              options={companies}
              value={company}
              onChange={(e) => onCompanyChange(readDropdownVal(e))}
            />
          </Col>
        )}

        {bankOptions && (
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={bankOptions}
              value={bank}
              label="Bank"
              onChange={(e) => onBankChange(readDropdownVal(e))}
              placeholder="All banks"
              showIcon={false}
              disabled={!company}
            />
          </Col>
        )}

        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={statusOptions}
            value={status}
            label="Status"
            onChange={(e) => onStatusChange(readDropdownVal(e))}
            placeholder="All statuses"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showCreate={Boolean(canCreate && createLabel)}
            onCreate={onCreate}
            createLabel={createLabel}
            createDisabled={!company}
            showReset
            onReset={onResetFilters}
            resetDisabled={activeFilterCount === 0}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            historyDisabled={!company}
          />
        </Col>
      </Row>
    </FilterContainer>
  );
};

export default BankFilters;
