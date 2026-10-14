'use client';

import React from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import CompanyFilter from '@/components/ui/CompanyFilter';
import AppButton from '@/components/ui/AppButton';
import HistoryButton from '@/components/ui/HistoryButton';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { guideAnchor } from '@/guidance/anchor';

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
          <div className="d-flex justify-content-end pb-1 align-items-center gap-2">
            {settings ? (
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
              !loading && (
                <>
                  <Badge
                    {...guideAnchor('attendance-settings.pending')}
                    bg="warning-subtle"
                    className="text-warning fs-12 px-3 py-2 fw-semibold rounded-pill d-flex align-items-center gap-1 border border-warning-subtle"
                  >
                    <IconifyIcon icon="solar:info-circle-bold-duotone" className="fs-16" />
                    Pending Configuration
                  </Badge>
                  <FilterActionButtons
                    guideId="attendance-settings.filters"
                    drawerLabel="Actions"
                    createAction={
                      can.create ? (
                        <AppButton
                          pill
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
