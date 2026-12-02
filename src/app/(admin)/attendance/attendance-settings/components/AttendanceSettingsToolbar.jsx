'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import { AppButton, AppBadge, guideAnchor } from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import CompanyFilter from '@/components/ui/CompanyFilter';
import HistoryButton from '@/components/ui/HistoryButton';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

export default function AttendanceSettingsToolbar({
  companies = [],
  companyId = '',
  onCompanyChange,
  settings = null,
  can = {},
  loading = false,
  onCreate,
  onEdit,
  onReset,
  onRecordHistory,
  onModelHistory,
}) {
  const hasCompany = Boolean(companyId);

  return (
    <FilterContainer>
      <Row className="align-items-end g-2">
        <Col xs={12} md={4} lg={3} {...guideAnchor('attendance-settings.filter.company')}>
          <CompanyFilter
            options={companies}
            value={companyId}
            onChange={(e) => onCompanyChange(e?.target?.value ?? e)}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name}
          />
        </Col>
      </Row>

      <Row className="mt-2" data-filter-actions-row>
        <Col xs={12}>
          <div className="d-flex justify-content-end pb-1 align-items-center flex-wrap gap-2">
            {hasCompany && settings ? (
              <FilterActionButtons
                guideId="attendance-settings.filters"
                drawerLabel="Actions"
                createAction={
                  can.update ? (
                    <AppButton
                      pill
                      {...guideAnchor('attendance-settings.filters.edit')}
                      variant="primary"
                      icon="solar:pen-2-broken"
                      onClick={onEdit}
                      className="shadow-sm"
                      style={{ height: 34, fontSize: '12.5px', fontWeight: '600' }}
                    >
                      Edit Settings
                    </AppButton>
                  ) : null
                }
                showHistory={can.auditViewModel}
                onHistory={onModelHistory}
                className="d-inline-flex gap-2"
              >
                {can.delete && (
                  <AppButton
                    pill
                    {...guideAnchor('attendance-settings.filters.reset-settings')}
                    variant="danger"
                    icon="solar:restart-broken"
                    onClick={onReset}
                    className="shadow-sm"
                    style={{ height: 34, fontSize: '12.5px', fontWeight: '600' }}
                  >
                    Reset Settings
                  </AppButton>
                )}
                {can.auditView && (
                  <HistoryButton
                    pill
                    {...guideAnchor('attendance-settings.filters.record-history')}
                    onClick={onRecordHistory}
                    style={{ height: 34, fontSize: '12.5px', fontWeight: '600' }}
                  />
                )}
              </FilterActionButtons>
            ) : (
              hasCompany && !loading && (
                <>
                  <AppBadge
                    {...guideAnchor('attendance-settings.pending')}
                    variant="warning"
                    size="md"
                    pill
                    icon="solar:info-circle-bold-duotone"
                    gap="6px"
                    className="px-3 py-2"
                  >
                    Pending Configuration
                  </AppBadge>
                  <FilterActionButtons
                    guideId="attendance-settings.filters"
                    drawerLabel="Actions"
                    createAction={
                      can.create ? (
                        <AppButton
                          pill
                          {...guideAnchor('attendance-settings.filters.create')}
                          variant="primary"
                          icon="solar:add-circle-bold"
                          onClick={onCreate}
                          className="shadow-sm"
                          style={{ height: 34, fontSize: '12.5px', fontWeight: '600' }}
                        >
                          Create Settings
                        </AppButton>
                      ) : null
                    }
                    showHistory={can.auditViewModel}
                    onHistory={onModelHistory}
                    className="d-inline-flex gap-2"
                  />
                </>
              )
            )}
          </div>
        </Col>
      </Row>
    </FilterContainer>
  );
}
