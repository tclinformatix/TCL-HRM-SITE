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

const AttendanceSettingsFilters = ({
    companies = [],
    company = '',
    onCompanyChange,
    settings = null,
    can = {},
    onEditSettings,
    onResetSettings,
    onRecordHistory,
    onModelHistory,
    fetchingSettings = false,
}) => {
    return (
        <FilterContainer>
            <Row className="align-items-end g-2">
                <Col xs={12} md={4} lg={3} {...guideAnchor('attendance-settings.filter.company')}>
                    <CompanyFilter
                        options={companies}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey={(c) => c.name || c.company_name}
                    />
                </Col>
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <div className="d-flex justify-content-end pb-1">
                        {settings ? (
                            <FilterActionButtons
                                guideId="attendance-settings.filters"
                                showHistory={can.auditViewModel}
                                onHistory={onModelHistory}
                                className="d-inline-flex gap-2"
                            >
                                {can.auditView && (
                                    <HistoryButton
                                        {...guideAnchor('attendance-settings.filters.record-history')}
                                        onClick={onRecordHistory}
                                        style={{ height: 38 }}
                                    />
                                )}
                                {can.delete && (
                                    <AppButton
                                        variant="danger"
                                        {...guideAnchor('attendance-settings.filters.reset-settings')}
                                        icon="ri:refresh-line"
                                        onClick={onResetSettings}
                                        className="shadow-sm"
                                        style={{ height: 38 }}
                                    >
                                        Reset Settings
                                    </AppButton>
                                )}
                                {can.update && (
                                    <AppButton
                                        variant="primary"
                                        {...guideAnchor('attendance-settings.filters.edit')}
                                        icon="ri:edit-line"
                                        onClick={onEditSettings}
                                        className="shadow-sm"
                                        style={{ height: 38 }}
                                    >
                                        Edit Settings
                                    </AppButton>
                                )}
                            </FilterActionButtons>
                        ) : (
                            !fetchingSettings && (
                                <div className="d-flex align-items-center">
                                    <Badge {...guideAnchor('attendance-settings.pending')} bg="warning-subtle" className="text-warning fs-12 px-3 py-2 fw-semibold rounded-pill d-flex align-items-center gap-1 border border-warning-subtle">
                                        <IconifyIcon icon="solar:info-circle-bold-duotone" className="fs-16" />
                                        Pending Configuration
                                    </Badge>
                                </div>
                            )
                        )}
                    </div>
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default AttendanceSettingsFilters;
