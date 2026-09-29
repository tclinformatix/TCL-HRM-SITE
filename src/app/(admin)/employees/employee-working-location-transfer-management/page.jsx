'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import SmartTableSection from '@/components/table/SmartTableSection';
import { showToast } from '@/utils/toast';

// Module-Specific API, Components, Modals, and Table Config
import { workingLocationTransferManagementApi } from './utils/workingLocationTransferManagementApi';
import WorkingLocationTransferManagementFilters from './components/WorkingLocationTransferManagementFilters';
import { useWorkingLocationTransferManagementTableConfig } from './hooks/useWorkingLocationTransferManagementTableConfig';
import CreateWorkingLocationTransferManagementModal from './modals/CreateWorkingLocationTransferManagementModal';

const FEATURE_NAME = 'employee-working-location-transfer-management';

export default function WorkingLocationTransferManagementPage() {
    const router = useRouter();

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'cancel',
        'submit',
        'audit-view',
        'audit-view-model',
    ]);

    // 2. Global Company Filter Context
    const {
        companies,
        companyId: company,
        loading: companyLoading,
        handleCompanyChange,
    } = useCompanyFilter(async () => {
        const res = await workingLocationTransferManagementApi.getUtils({ static: 'true' });
        return res?.companies || [];
    });

    // 3. Static Utilities (Statuses) & Dynamic Company Options (Employees & Locations)
    const [statusOptions, setStatusOptions] = useState([]);
    const [employeeOptions, setEmployeeOptions] = useState([]);
    const [locationOptions, setLocationOptions] = useState([]);
    const [staticLoading, setStaticLoading] = useState(true);

    useEffect(() => {
        let isCancelled = false;
        const loadStaticUtils = async () => {
            try {
                const res = await workingLocationTransferManagementApi.getUtils({ static: 'true' });
                const statuses = Object.entries(res?.status || {}).map(([val, lbl]) => ({
                    value: val,
                    label: lbl,
                }));
                if (!isCancelled) {
                    setStatusOptions(statuses);
                }
            } catch (err) {
                console.error('[WorkingLocationTransferManagementPage] Failed to fetch static utils:', err);
            } finally {
                if (!isCancelled) {
                    setStaticLoading(false);
                }
            }
        };

        loadStaticUtils();

        return () => {
            isCancelled = true;
        };
    }, []);

    // Fetch employees and locations for the selected company to populate filter dropdowns
    useEffect(() => {
        let isCancelled = false;
        const loadCompanyMetadata = async () => {
            if (!company) {
                setEmployeeOptions([]);
                setLocationOptions([]);
                return;
            }

            try {
                const [emps, locs] = await Promise.all([
                    workingLocationTransferManagementApi.getAllEmployees(company),
                    workingLocationTransferManagementApi.getAllLocations(company),
                ]);

                if (!isCancelled) {
                    const empOpts = emps.map((emp) => {
                        const fullName = [
                            emp.employee_first_name,
                            emp.employee_middle_name,
                            emp.employee_last_name,
                        ]
                            .filter(Boolean)
                            .join(' ');
                        return {
                            value: emp.employee_id,
                            label: `${fullName} (${emp.employee_id})`,
                        };
                    });

                    const locOpts = locs.map((loc) => ({
                        value: String(loc.id),
                        label: loc.location_code ? `${loc.name} (${loc.location_code})` : loc.name,
                    }));

                    setEmployeeOptions(empOpts);
                    setLocationOptions(locOpts);
                }
            } catch (err) {
                console.error('[WorkingLocationTransferManagementPage] Failed to fetch company metadata:', err);
                if (!isCancelled) {
                    setEmployeeOptions([]);
                    setLocationOptions([]);
                }
            }
        };

        loadCompanyMetadata();

        return () => {
            isCancelled = true;
        };
    }, [company]);

    // 4. Cascading Dropdown Filters & URL Synchronization
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            employee: {
                dependsOn: 'company',
                apiKey: 'static',
                queryParamKey: 'employee_id',
                label: 'Employee',
                options: employeeOptions,
                isStatic: true,
            },
            current_location: {
                dependsOn: 'company',
                apiKey: 'static',
                queryParamKey: 'current_location',
                label: 'Current Location',
                options: locationOptions,
                isStatic: true,
            },
            transferred_location: {
                dependsOn: 'company',
                apiKey: 'static',
                queryParamKey: 'transferred_location',
                label: 'Transferred Location',
                options: locationOptions,
                isStatic: true,
            },
            status: {
                apiKey: 'static',
                queryParamKey: 'status',
                label: 'Status',
                options: statusOptions,
                isStatic: true,
            },
        }),
        [company, employeeOptions, locationOptions, statusOptions]
    );

    const {
        appliedFilters,
        fields,
        handleFilterChange,
        handleClearFilters,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        patchUrl,
    } = useDependencyDropdowns(workingLocationTransferManagementApi.getUtils, dropdownConfig, {
        defaultPageSize: 20,
    });

    // 5. Paginated List Fetching
    const {
        dataList: transferList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList,
    } = useFetchList(workingLocationTransferManagementApi.get, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !companyLoading && !permissionsLoading && Boolean(company),
        errorMessage: 'Failed to fetch working location transfer records.',
    });

    // 6. Record Actions (View Navigation, Delete, History)
    const createModal = useModal();
    const [submitting, setSubmitting] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'Working Location Transfer',
        basePath: '/employees/employee-working-location-transfer-management',
        selectedCompany: company,
        recordLabel: (row) =>
            row?.employee_details?.employee_full_name
                ? `${row.employee_details.employee_full_name} (${row.employee_details.employee_id})`
                : 'Transfer Record',
        deleteApiFn: workingLocationTransferManagementApi.delete,
        historyApiFn: workingLocationTransferManagementApi.getHistory,
        modelHistoryApiFn: workingLocationTransferManagementApi.getModelHistory,
        onDeleteSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    });

    // 7. Table Configuration
    const { columns, actions } = useWorkingLocationTransferManagementTableConfig({
        can,
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
    });

    // 8. Create Handler
    const handleCreate = async (formData) => {
        setSubmitting(true);
        try {
            const res = await workingLocationTransferManagementApi.create(formData);
            showToast('Working location transfer created successfully.', 'success');
            createModal.hide();
            if (res && res.id) {
                router.push(`/employees/employee-working-location-transfer-management/${res.id}`);
            } else {
                fetchList(company, pageNo, pageSize, activeFilters);
            }
        } catch (err) {
            showToast(err.message || 'Failed to create working location transfer.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || companyLoading || staticLoading}
                subName="Employees"
                title="Employee Working Location Transfer Management"
            >
                <PageTitle title="Employee Working Location Transfer Management" />

                <Row>
                    <Col xl={12}>
                        <WorkingLocationTransferManagementFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            employeeOptions={employeeOptions}
                            locationOptions={locationOptions}
                            statusOptions={statusOptions}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={createModal.show}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                        />

                        <SmartTableSection
                            title="Working Location Transfer Records"
                            titleIcon="solar:routing-2-broken"
                            data={transferList}
                            columns={columns}
                            actions={actions}
                            can={can}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            searchPlaceholder="search by employee id, employee name..."
                            pageSize={pageSize}
                            onPageSizeChange={(size) =>
                                patchUrl({
                                    page_size: String(size),
                                    page: '1',
                                })
                            }
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            onRowClick={recordActions.handleView}
                            rowClassName="entity-list-row cursor-pointer"
                            company={company}
                            emptyText={
                                !company
                                    ? 'Please select a company to view location transfer records.'
                                    : 'No location transfer records found.'
                            }
                        />
                    </Col>
                </Row>

                {/* Create Request Modal */}
                <CreateWorkingLocationTransferManagementModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreate}
                    companies={companies}
                    preselectedCompany={company}
                    submitting={submitting}
                />

                {/* Shared Action Modals (Delete confirmation & Audit history) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
