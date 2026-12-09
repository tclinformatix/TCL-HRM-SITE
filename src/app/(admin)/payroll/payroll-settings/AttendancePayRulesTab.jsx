'use client';

import React, { useMemo } from 'react';
import { Alert, Col } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  CrudListPage,
  IconifyIcon,
  UniversalSearchableDropdown,
  useCrudList,
  useModal,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';

import { ATTENDANCE_PAY_RULES_CONFIG } from './config/module.config';
import { attendancePayRuleApi } from './utils/attendancePayRuleApi';
import { useAttendancePayRuleTableConfig } from './hooks/useAttendancePayRuleTableConfig';
import { useScopePickers } from './hooks/useScopePickers';
import CreateAttendancePayRuleModal from './modals/CreateAttendancePayRuleModal';
import EditAttendancePayRuleModal from './modals/EditAttendancePayRuleModal';
import PreviewAttendancePayRuleModal from './modals/PreviewAttendancePayRuleModal';

const toOptions = (choiceMap = {}) =>
  Object.entries(choiceMap || {}).map(([value, label]) => ({ value, label }));

/**
 * Attendance Pay Rules Tab (nested under `payroll-settings`).
 */
export function AttendancePayRulesTab({
  isTab = false,
  companyId: parentCompanyId = '',
  parentCompanies = [],
}) {
  const crud = useCrudList(ATTENDANCE_PAY_RULES_CONFIG, attendancePayRuleApi, {
    extraFilterKeys: ['location_id', 'department_id'],
  });
  const effectiveCompany = parentCompanyId || crud.company;
  const effectiveCompanies = parentCompanies.length > 0 ? parentCompanies : crud.companies;
  const scopedCrud = useMemo(
    () =>
      isTab
        ? {
            ...crud,
            company: effectiveCompany,
            companies: [],
          }
        : crud,
    [isTab, crud, effectiveCompany]
  );
  const { columns } = useAttendancePayRuleTableConfig();
  const previewModal = useModal();

  const {
    data: utilsData,
    isError: utilsError,
    error: utilsLoadError,
    isFetching: utilsRefetching,
    refetch: refetchUtils,
  } = useQuery({
    queryKey: ['attendance-pay-rules-utils'],
    queryFn: () => attendancePayRuleApi.getUtils({ static: 'true' }),
    staleTime: 5 * 60 * 1000,
  });

  const statusOptions = useMemo(
    () => toOptions(utilsData?.status_choices),
    [utilsData?.status_choices]
  );
  const modeOptions = useMemo(
    () => toOptions(utilsData?.mode_choices),
    [utilsData?.mode_choices]
  );

  const {
    locationOptions,
    locationLoading,
    onLocationSearch,
    departmentOptions,
    departmentLoading,
    onDepartmentSearch,
  } = useScopePickers(effectiveCompany);

  const emptyText =
    crud.activeFilterCount > 0 || crud.searchText
      ? 'No attendance pay rules match these filters.'
      : 'No attendance pay rules for this company yet.';

  return (
    <CrudListPage
      config={ATTENDANCE_PAY_RULES_CONFIG}
      crud={scopedCrud}
      columns={columns}
      title={isTab ? false : ATTENDANCE_PAY_RULES_CONFIG.title}
      tableTitle="Attendance Pay Rules"
      titleIcon="solar:calendar-mark-broken"
      emptyText={emptyText}
      isNavigation={false}
      CreateModal={CreateAttendancePayRuleModal}
      EditModal={EditAttendancePayRuleModal}
      createModalProps={{
        companies: effectiveCompanies,
        companyId: effectiveCompany,
        statusOptions,
        modeOptions,
        locationOptions,
        locationLoading,
        onLocationSearch,
        departmentOptions,
        departmentLoading,
        onDepartmentSearch,
      }}
      editModalProps={{
        companies: effectiveCompanies,
        companyId: effectiveCompany,
        statusOptions,
        modeOptions,
        locationOptions,
        locationLoading,
        onLocationSearch,
        departmentOptions,
        departmentLoading,
        onDepartmentSearch,
      }}
      extraFilters={
        <>
          <Col xs={12} md={6} lg={3}>
            <UniversalSearchableDropdown
              label="Location"
              name="location_id"
              value={crud.filterValues?.location_id || ''}
              options={locationOptions}
              loading={locationLoading}
              serverSearch
              onSearchChange={onLocationSearch}
              onChange={(e) => crud.handleFilterChange('location_id', e.target.value)}
              placeholder="All Locations"
              showIcon={false}
              disabled={!effectiveCompany}
            />
          </Col>
          <Col xs={12} md={6} lg={3}>
            <UniversalSearchableDropdown
              label="Department"
              name="department_id"
              value={crud.filterValues?.department_id || ''}
              options={departmentOptions}
              loading={departmentLoading}
              serverSearch
              onSearchChange={onDepartmentSearch}
              onChange={(e) => crud.handleFilterChange('department_id', e.target.value)}
              placeholder="All Departments"
              showIcon={false}
              disabled={!effectiveCompany}
            />
          </Col>
        </>
      }
      preActions={
        effectiveCompany ? (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:eye-broken"
            onClick={previewModal.show}
          >
            Preview Deductions
          </AppButton>
        ) : null
      }
      beforeTable={
        <>
          {utilsError && !utilsData && (
            <Alert
              variant="danger"
              className="d-flex align-items-center justify-content-between gap-2 mb-2 fs-13"
            >
              <span>
                <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                {utilsLoadError?.message ||
                  'Failed to load attendance status and rule type choices.'}
              </span>
              <AppButton
                type="button"
                variant="outline-danger"
                size="sm"
                loading={utilsRefetching}
                onClick={() => refetchUtils()}
              >
                Retry
              </AppButton>
            </Alert>
          )}
          <InfoAlert alignStart>
            These rules decide what a day of each attendance status is worth. A rule is matched
            against the pay period&apos;s start date, so a closed period always recalculates with
            the rule it was originally paid under. Where several rules could apply, the narrowest
            wins: <strong>location + department</strong> beats <strong>department</strong>, which
            beats <strong>location</strong>, which beats <strong>company-wide</strong> — decided
            separately for each status.
          </InfoAlert>
        </>
      }
    >
      <PreviewAttendancePayRuleModal
        show={previewModal.open}
        onHide={previewModal.hide}
        companyId={effectiveCompany}
      />
    </CrudListPage>
  );
}

export default AttendancePayRulesTab;
