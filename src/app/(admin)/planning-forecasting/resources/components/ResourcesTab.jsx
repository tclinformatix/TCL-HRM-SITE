'use client';

import React, { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import {
  AppButton,
  IconifyIcon,
  ModelHistoryButton,
  SmartTableSection,
  UniversalSearchableDropdown,
  useModal,
  useWorkspaceScope,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import useFetchList from '@/hooks/useFetchList';
import useModuleFilters from '@/hooks/useModuleFilters';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';
import { useResourceTableConfig } from '../hooks/useResourceTableConfig';
import { resourceApi } from '../utils/resourceApi';
import ResourceModal from './modals/ResourceModal';

const PAGE_SIZE = 10;

const ResourcesTab = () => {
  const router = useRouter();
  const { companyId, can: activeCan } = useWorkspaceScope();

  const {
    initLoading,
    resource_type = {},
    resource_reference_source = {},
    status: statusMap = {},
    locations = [],
    employees = [],
    department = [],
    uom = [],
    calendar = [],
  } = useModuleUtils(
    resourceApi.utils,
    {
      resource_type: { default: {}, deps: [companyId] },
      resource_reference_source: { default: {}, deps: [companyId] },
      status: { default: {}, deps: [companyId] },
      locations: { default: [], deps: [companyId] },
      employees: { default: [], deps: [companyId] },
      department: { default: [], deps: [companyId] },
      uom: { default: [], deps: [companyId] },
      calendar: { default: [], deps: [companyId] },
    },
    {
      companyId,
      setSelectedCompany: () => {},
      urlKey: 'company_id',
    }
  );

  const resourceTypeOptions = useOpt(resource_type);
  const statusOptions = useOpt(statusMap);
  const referenceSourceOptions = useOpt(resource_reference_source);
  const employeeOptions = useOpt(
    employees,
    'employee_id',
    (e) => `${e.employee_full_name} (${e.employee_id})`
  );
  const uomOptions = useOpt(uom, 'id', 'name');
  const calendarOptions = useOpt(calendar, 'id', 'name');
  const locationOptions = useOpt(locations, 'id', 'location_name');
  const departmentsLoading = initLoading;
  const departmentOptions = useOpt(
    department,
    'employee_department_id',
    'employee_department_name'
  );

  const {
    dataList: resources,
    pagination,
    loading: tableLoading,
    fetchList: fetchResources,
  } = useFetchList(
    (compId, size, pageNum, activeFilters) =>
      resourceApi.list(compId, {
        page: pageNum,
        page_size: size,
        resource_type: activeFilters.resource_type || undefined,
        status: activeFilters.status || undefined,
        department: activeFilters.department || undefined,
        search: activeFilters.search || undefined,
      }),
    { errorMessage: 'Failed to fetch resources.' }
  );

  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: ['resource_type', 'status', 'department'],
    urlCompanyKey: 'company_id',
    defaultPageSize: PAGE_SIZE,
  });

  useEffect(() => {
    if (companyId && !initLoading) {
      fetchResources(companyId, pageNo, pageSize, activeFilters);
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchResources, initLoading]);

  const editModal = useModal();

  const recordActions = useRecordActions({
    modelName: 'Resource',
    basePath: '/planning-forecasting/resources',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: resourceApi.remove,
    historyApiFn: resourceApi.history,
    modelHistoryApiFn: resourceApi.modelHistory,
    onDeleteSuccess: () => {
      fetchResources(companyId, pageNo, pageSize, activeFilters);
    },
  });

  const { columns, actions, searchPlaceholder } = useResourceTableConfig({
    can: activeCan,
    onView: recordActions.handleView,
    onEdit: (row) => {
      recordActions.setSelectedRecord(row);
      editModal.show();
    },
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  });

  return (
    <>
      <FilterContainer activeFilterCount={activeFilterCount}>
        <Row className="g-2 align-items-stretch">
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={resourceTypeOptions}
              value={activeFilters.resource_type || ''}
              label="Type"
              onChange={(e) => handleFilterChange('resource_type', e.target.value)}
              placeholder={initLoading ? 'Loading Types...' : 'All Types'}
              showIcon={false}
              disabled={!companyId || initLoading}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={statusOptions}
              value={activeFilters.status || ''}
              label="Status"
              onChange={(e) => handleFilterChange('status', e.target.value)}
              placeholder={initLoading ? 'Loading Statuses...' : 'All Statuses'}
              showIcon={false}
              disabled={!companyId || initLoading}
            />
          </Col>
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={departmentOptions}
              value={activeFilters.department || ''}
              label="Department"
              onChange={(e) => handleFilterChange('department', e.target.value)}
              placeholder={departmentsLoading ? 'Loading Departments...' : 'All Departments'}
              showIcon={false}
              disabled={!companyId || departmentsLoading}
            />
          </Col>
        </Row>

        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            {activeCan.create && (
              <AppButton
                variant="primary"
                size="sm"
                onClick={() => {
                  recordActions.setSelectedRecord(null);
                  editModal.show();
                }}
                className="d-inline-flex align-items-center gap-1"
                style={{ height: 38, whiteSpace: 'nowrap' }}
                disabled={!companyId || initLoading}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                New Resource
              </AppButton>
            )}

            <AppButton
              variant="outline-secondary"
              size="sm"
              onClick={handleClearFilters}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1"
              disabled={!companyId || initLoading}
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </AppButton>

            {activeCan.auditViewModel && (
              <ModelHistoryButton
                show={activeCan.auditViewModel}
                onClick={recordActions.modelHistoryModal.show}
                disabled={initLoading}
              />
            )}
          </Col>
        </Row>
      </FilterContainer>

      <SmartTableSection
        title="Resource Pool List"
        data={resources}
        columns={columns}
        actions={actions}
        can={activeCan}
        searchPlaceholder={searchPlaceholder}
        pagination={pagination}
        tableLoading={tableLoading || initLoading}
        searchText={searchText}
        onSearchChange={setSearchText}
        pageSize={pageSize}
        onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={companyId}
        onRowClick={recordActions.handleView}
        emptyText="No Resources Found."
        selectCompanyText="Select A Company To Load Resources."
      />

      <ResourceModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          recordActions.setSelectedRecord(null);
        }}
        record={recordActions.selectedRecord}
        resourceTypeOptions={resourceTypeOptions}
        statusOptions={statusOptions}
        referenceSourceOptions={referenceSourceOptions}
        employeeOptions={employeeOptions}
        uomOptions={uomOptions}
        calendarOptions={calendarOptions}
        locationOptions={locationOptions}
        departmentOptions={departmentOptions}
        onSuccess={() => fetchResources(companyId, pageNo, pageSize, activeFilters)}
        router={router}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default ResourcesTab;
