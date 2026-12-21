'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Form, InputGroup } from 'react-bootstrap';
import {
  AppButton as Button,
  IconifyIcon,
  PaginationBar,
  TableView,
} from '@/core';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import { StepHeaderActions } from '../shared/ConfigPanel';

const CurrencyTableSection = ({
  data = [],
  columns = [],
  actions = [],
  loading = false,
  searchTerm = '',
  onSearchChange = () => {},
  onClearSearch = () => {},
  can = {},
  submitting = false,
  onAddClick = () => {},
  onHistoryClick = () => {},
  totalRecords = 0,
  companyId = '',
  pagination = { currentPage: 1, totalPage: 1, totalRecords: 0 },
  pageSize = 20,
  onPageChange = () => {},
  onPageSizeChange = () => {},
  onRowClick,
}) => {
  return (
    <>
      <StepHeaderActions>
        <FilterActionButtons
          showCreate={can.create}
          onCreate={onAddClick}
          createLabel="Add Currency"
          createDisabled={submitting || !companyId}
          showReset={Boolean(searchTerm)}
          onReset={onClearSearch}
          resetDisabled={!searchTerm || !companyId}
          showHistory={can.auditViewModel}
          onHistory={onHistoryClick}
          historyDisabled={submitting || !companyId}
        />
      </StepHeaderActions>

      <Card className="border">
        <CardHeader className="py-2 border-bottom bg-transparent">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <small className="text-muted">
              {companyId && !loading && (
                <>
                  Showing <span className="fw-semibold text-dark">{data.length}</span> of{' '}
                  <span className="fw-semibold text-dark">{totalRecords}</span> currencies
                </>
              )}
            </small>

            <div style={{ maxWidth: 320, width: '100%' }}>
              <InputGroup>
                <InputGroup.Text className="bg-light border-end-0">
                  <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                </InputGroup.Text>
                <Form.Control
                  className="border-start-0 bg-light"
                  placeholder="Search by code, name, symbol..."
                  value={searchTerm}
                  onChange={(e) => onSearchChange(e.target.value)}
                  disabled={!companyId}
                />
                {searchTerm && (
                  <Button
                    variant="outline-secondary"
                    onClick={onClearSearch}
                    disabled={!companyId}
                  >
                    <IconifyIcon icon="solar:close-circle-broken" />
                  </Button>
                )}
              </InputGroup>
            </div>
          </div>
        </CardHeader>

        <CardBody className="p-0">
          <TableView
            data={companyId ? data : []}
            columns={columns}
            actions={actions}
            can={can}
            loading={companyId && loading}
            bordered
            underlineColumn="serial"
            onRowClick={onRowClick}
            emptyText={
              !companyId
                ? 'Please select a company to view currencies.'
                : searchTerm
                  ? `No currencies match "${searchTerm}".`
                  : 'No currencies have been configured yet.'
            }
            emptyAction={
              can.create && !searchTerm && !loading && companyId
                ? {
                    label: 'Add First Currency',
                    icon: 'solar:plus-broken',
                    variant: 'primary',
                    onClick: onAddClick,
                  }
                : null
            }
          />
          {companyId && !loading && totalRecords > 0 && (
            <div className="p-3 border-top">
              <PaginationBar
                info={pagination}
                onPage={onPageChange}
                pageSize={pageSize}
                onPageSizeChange={onPageSizeChange}
              />
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
};

export default CurrencyTableSection;
